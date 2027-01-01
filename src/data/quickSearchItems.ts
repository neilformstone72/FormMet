import { ToolMakingToolId, WorkspaceTab } from '../types/engineering';
import { TOOL_MAKING_CATALOG } from '../utils/toolMakingMath';

export interface QuickSearchTarget {
  id: string;
  title: string;
  category: string;
  keywords: string;
  tab: WorkspaceTab;
  refToolId?: string;
  fabToolId?: 'wishbone-jig' | 'square-to-round' | 'chassis-gusset' | 'sheet-nesting';
  toolMakingToolId?: ToolMakingToolId;
  action?:
    | 'open-car-profile'
    | 'open-car-overview'
    | 'open-export-hub'
    | 'export-cage-cut-sheet'
    | 'toggle-units'
    | 'open-projects'
    | 'open-samples'
    | 'save-as-file'
    | 'open-local-file'
    | 'export-one-click-build-pack';
}

const STATIC_QUICK_SEARCH_ITEMS: QuickSearchTarget[] = [
  // Quick Actions
  { id: 'act-car-overview', title: 'Live Car Setup Overview (Gearing · Brakes · Suspension)', category: 'Quick Action', keywords: 'live car overview summary escort mk2 fast road track gearing brake bias spring rate ride frequency synced', tab: 'engineering-ref', action: 'open-car-overview' },
  { id: 'act-car', title: 'Active Car Profile & Workshop Garage', category: 'Quick Action', keywords: 'car profile vehicle garage sync weight wheelbase pcd escort bmw mx5', tab: 'engineering-ref', action: 'open-car-profile' },
  { id: 'act-cage-cut-pdf', title: 'Export Shop Cut, Cope & Bend Sheet (A4 Landscape PDF)', category: 'Quick Action', keywords: 'shop cut sheet bend pdf rollcage cope lra fabrication drawing printout', tab: 'cage', action: 'export-cage-cut-sheet' },
  { id: 'act-export-hub', title: 'Print & CAD Export Hub (PDF · DXF · STEP · CSV)', category: 'Quick Action', keywords: 'export print hub dxf step pdf 1:1 template cut sheet cad', tab: 'sheet', action: 'open-export-hub' },
  { id: 'act-toggle-units', title: 'Switch Measurement Units (Metric mm ↔ Imperial in)', category: 'Quick Action', keywords: 'units metric imperial mm inches toggle switch convert', tab: 'sheet', action: 'toggle-units' },
  { id: 'act-build-pack', title: 'One-Click Car Build Pack Export (Dossier + CAD Bundle)', category: 'Quick Action', keywords: 'one click car build pack export dossier pdf json cadquery openscad bundle scrutineering', tab: 'engineering-ref', action: 'export-one-click-build-pack' },
  { id: 'act-proj', title: 'Saved Models & Projects Library', category: 'Projects', keywords: 'save load open json project copy duplicate checklist quote', tab: 'sheet', action: 'open-projects' },
  { id: 'act-save-as', title: 'Save Project File As… (.formmet.json)', category: 'Projects', keywords: 'save as local file dialog export json disk', tab: 'sheet', action: 'save-as-file' },
  { id: 'act-open-file', title: 'Open Local Project File… (.formmet.json)', category: 'Projects', keywords: 'open load import file dialog json disk', tab: 'sheet', action: 'open-local-file' },
  { id: 'act-samples', title: 'Build Guides & Motorsport Samples', category: 'Guides', keywords: 'escort gr4 samples tutorial build guide template', tab: 'cage', action: 'open-samples' },

  // Primary Workspaces
  { id: 'tab-sheet', title: 'Sheet Metal Bending & Press Brake', category: 'Workspace', keywords: 'sheet metal bend k-factor bend allowance deduction v-die tonnage flat pattern', tab: 'sheet' },
  { id: 'tab-rolling', title: 'Metal Plate & Cone Rolling', category: 'Workspace', keywords: 'plate rolling cylinder cone slip roll springback', tab: 'rolling' },
  { id: 'tab-shrink', title: 'Shrink & Stretch Flange Forming', category: 'Workspace', keywords: 'shrinker stretcher curved flange wheel arch body panel', tab: 'shrink-stretch' },
  { id: 'tab-panel', title: 'Panel Forming (Beads, Dimples & Joggles)', category: 'Workspace', keywords: 'bead roller dimple die joggle plug weld floor pan', tab: 'panel-forming' },
  { id: 'tab-coachbuilding', title: 'Coachbuilding, Edge Forming & Punching Dies (English Wheel, Hems, Seams & Shear-Grind Dies)', category: 'Workspace', keywords: 'english wheel planishing hammer compound curve synclastic dome anticlastic saddle gaussian curvature anvil radius station buck closed hem open hem teardrop hem dutch fold wired edge pittsburgh lock grooved seam standing seam double corner seam smacna punching blanking piercing arbor press hydraulic press shear grind concave crescent rooftop paper punch die clearance stripping force euler buckling silver steel o1 tool steel heat treat', tab: 'coachbuilding' },
  { id: 'tab-festive-fab', title: 'Festive Metalcraft (3D Folded Stars, Slotted Trees & Punched Baubles)', category: 'Workspace', keywords: 'christmas festive star 3d folded sheet metal moravian barn star dihedral angle flat pattern dxf 1:1 template interlocking slotted tree nordic pine kerf compensation punched dimpled bauble copper brass tinplate snowflake starburst arbor press ornament', tab: 'festive-fab' },
  { id: 'tab-hydroforming', title: 'DIY Hydroforming & Pillow-Forming (Exhaust Cones, Domes, Stars & Cavity Dies)', category: 'Workspace', keywords: 'hydroforming hydroform pillow forming exhaust expansion chamber 2 stroke cone pull in pi/2 pressure washer grease gun hydrostatic test pump porta power hill bulge apex thinning blister dome star pillow cavity die corner radius clamping force water inflate', tab: 'hydroforming' },
  { id: 'tab-brackets', title: 'Brackets & Gussets Designer', category: 'Workspace', keywords: 'bracket clevis tab mount coilover shock bracket laser dxf', tab: 'brackets' },
  { id: 'tab-fab-tools', title: 'Jigs, Shrouds & Dimple-Die Gussets Suite', category: 'Workspace', keywords: 'wishbone a-arm 4-link jig square to round radiator shroud dimple die chassis gusset dxf 1:1 pdf', tab: 'fab-tools' },
  { id: 'tab-tube', title: 'Tube Bending (Rotary Draw & Pie Cuts)', category: 'Workspace', keywords: 'tube bender clr mandrel springback rotary draw', tab: 'tube' },
  { id: 'tab-joint', title: 'Tube Joint Profiling & Fishmouth Notching', category: 'Workspace', keywords: 'tube notch fishmouth saddle wrap template miter coping', tab: 'joint' },
  { id: 'tab-cage', title: '3D Rollcage & Spaceframe Assembly', category: 'Workspace', keywords: 'rollcage fia cds t45 chromoly main hoop door bars workbook 3d', tab: 'cage' },
  { id: 'feat-rs200-spaceframe', title: 'RS200-Inspired Mid-Engine Spaceframe (Path 1 · Group B)', category: 'Spaceframe Chassis', keywords: 'rs200 group b mid engine spaceframe path 1 transverse fwd rwd iva 2530mm wheelbase double wishbone clamshell', tab: 'cage' },
  { id: 'tab-susp', title: 'Suspension Geometry & 4-Link / Anti-Squat', category: 'Workspace', keywords: 'suspension 4-link watts panhard bump steer camber anti-squat roll center', tab: 'suspension' },
  { id: 'tab-brakes', title: 'Brake System & Pedal Box Sizer (Bias · Hydraulics · Rotor Heat)', category: 'Workspace', keywords: 'brake system pedal box balance bar dual master cylinder bore matrix hydraulic line pressure limpert ideal bias parabola caliper piston rotor thermal fade stopping', tab: 'brakes' },
  { id: 'tab-transmission', title: 'Transmission & Final Drive Gear Ratio Calculator', category: 'Workspace', keywords: 'transmission gearbox final drive diff ratio speed shift rpm sawtooth tractive force curve', tab: 'transmission' },
  { id: 'tab-performance', title: 'Vehicle Performance & Lap-Time Simulator (0-60 · Vmax · Cornering G · Circuits)', category: 'Workspace', keywords: 'performance simulator estimator 0-60 0-100 quarter mile top speed vmax cornering g lateral acceleration braking downforce drag lap time brands hatch indy silverstone national cadwell park hillclimb sprint compare a vs b g-g', tab: 'performance' },
  { id: 'tab-wiring', title: 'Motorsport Wiring & Fuse / AWG Sizer', category: 'Workspace', keywords: 'wiring awg cable voltage drop fuse relay loom harness', tab: 'wiring' },
  { id: 'tab-tool', title: 'Tool Making, Shop Machines & Press Dies', category: 'Workspace', keywords: 'tool making broach keyway press die fixture heat treat rotisserie hacksaw frame', tab: 'tool-making' },
  { id: 'tab-clever', title: 'Clever Techniques & Garage Workarounds (23 Methods + 6 Calcs)', category: 'Workspace', keywords: 'clever techniques hacks workarounds kerf bend bump forming paper wrap indexing thermal shrink fit freezer oven caster sweep string box diagonal squaring shotbag tucking fork copper backing', tab: 'clever-techniques' },
  { id: 'tab-weld', title: 'Welding Parameters (TIG / MIG / Filler)', category: 'Workspace', keywords: 'welding tig mig amps argon filler rod purge', tab: 'welding' },
  { id: 'tab-drill', title: 'Drilling Speeds, Feeds, Sharpening Jig, Chain Drilling & Thread Repair', category: 'Workspace', keywords: 'drilling rpm feed rate tap drill clearance hole sharpen sharpening jig 4-facet four facet 118 135 point angle lip relief chisel edge bench grinder v-block zero rake brass dubbing web thinning 1:1 point gauge dxf chain drilling drill and file straight cut rectangular cutout window circular hole oblong slot gauge exhaust web bridge scallop punch template odd even pass thread repair helicoil recoil sti din 8140 time-sert timesert stripped hole broken bolt stud extractor left hand drill', tab: 'drilling' },
  { id: 'tab-lathe-turning', title: 'Lathe Turning, Facing & Taper / Tailstock Setover', category: 'Workspace', keywords: 'lathe turning facing brake disc bell wheel spacer spigot ring rpm feed speed harrison m300 colchester bantam warco chamfer bevel roughness ra thermal float taper turning tailstock setover compound slide angle morse mt1 mt2 mt3 mt4 ball joint tie rod 1:10 1.5 inch per foot ford motorsport sine bar dial indicator', tab: 'lathe-turning' },
  { id: 'tab-shop-geometry', title: 'Shop Geometry & Layout Toolkit (Circle, Trilateration, Ellipse, PCD, Bend & Compound Mitre)', category: 'Workspace', keywords: 'geometry layout circle center 3 point circumcircle chord sagitta thales framing square trilateration 2 pin clone bolt pattern flange diagonal rule equal spacing bays string ellipse foci angled tube bulkhead cutout divider pcd odd stud 5x114.3 5x120 bisector reverse engineer tube bend clr apex gap straightedge compound mitre miter bevel tilt splayed frame hopper gusset rhs box section 3d brace wrap setback dxf', tab: 'shop-geometry' },
  { id: 'tab-mat', title: 'Material Database, Tooling Profiles & Stock Weight / Offcut Estimator', category: 'Workspace', keywords: 'materials steel 4130 t45 5052 6061 7075 stainless brass copper titanium yield stock weight calculator bar tube rhs box hex flat plate sheet offcut yield kerf kg per meter lb per foot', tab: 'materials' },
  { id: 'tab-torque', title: 'Fastener Torque Specifications', category: 'Workspace', keywords: 'torque bolt grade 8.8 10.9 12.9 an bolt clamp load', tab: 'torque' },
  { id: 'tab-eng-ref', title: 'Engineering References & Calculators Hub (55+ Tools)', category: 'Workspace', keywords: 'engineering references calculators handbook hub directory index all tools', tab: 'engineering-ref' },
  { id: 'tab-coffee-arcade', title: 'Coffee-Break Tool Arcade (Bench Invaders & 10 mm Maze)', category: 'Workshop Break', keywords: 'game arcade coffee break space invaders pacman pac-man spanner 10mm socket wrench drill mini game', tab: 'coffee-arcade' },
  // Direct Complementary Feature Shortcuts
  { id: 'feat-chain-circular-oblong', title: 'Circular & Oblong Chain-Drilling Cutout Advisor', category: 'Drilling & Cutouts', keywords: 'chain drilling circular hole gauge vent exhaust pass through oblong slot stadium inscribed chord drill and file', tab: 'drilling' },
  { id: 'feat-thread-repair', title: 'Thread Repair (Heli-Coil STI, TIME-SERT & Broken Bolt Extraction)', category: 'Drilling & Threads', keywords: 'helicoil recoil sti tap drill din 8140 time-sert timesert stripped thread repair broken bolt snapped stud extractor pilot left hand drill', tab: 'drilling' },
  { id: 'feat-taper-turning', title: 'Lathe Taper Turning & Tailstock Setover Calculator', category: 'Lathe Turning', keywords: 'taper turning tailstock setover offset compound slide angle morse taper mt1 mt2 mt3 mt4 steering ball joint tie rod 1:10 1.5 in/ft ford', tab: 'lathe-turning' },
  { id: 'feat-compound-mitre', title: 'Compound Mitre & 3D RHS Box-Section Frame Cut Calculator', category: 'Shop Geometry', keywords: 'compound mitre miter bevel tilt splayed frame hopper gusset rhs shs box section 3d chassis brace 4 face wrap setback', tab: 'shop-geometry' },
  { id: 'feat-stock-weight', title: 'Quick Stock Weight & Bar / Plate Offcut Estimator', category: 'Materials & Stock', keywords: 'stock weight kg/m lb/ft blank mass offcut yield bar tube rhs hex flat sheet mild steel 4130 t45 304 stainless 6061 5052 brass', tab: 'materials' },
  { id: 'feat-bolt-grip', title: 'Bolt Grip-Length, Shear-Plane & Thread Engagement Sizer', category: 'Fasteners & Torque', keywords: 'bolt grip length unthreaded shank shear plane iso 4014 din 931 an bolt nyloc thread stripping engagement blind hole 1.5d 2d', tab: 'torque' },
  { id: 'feat-check-gauges', title: '1:1 Printable Shop Check Gauges (Fillet Radii, Tube OD, Sheet Comb)', category: 'Shop Geometry', keywords: '1:1 printable check gauge fillet radius comb tube od snap jaw rollcage sheet thickness swg msg go no go dxf kerf', tab: 'shop-geometry' },
  { id: 'feat-brake-fingers', title: 'Box & Pan Brake Finger-Combination Solver & Return-Lip Check', category: 'Sheet Metal', keywords: 'box pan brake finger solver subset combination 4 sided tray return lip collision clearance nose wedge', tab: 'sheet' },
  { id: 'feat-weld-strength', title: 'Fillet & Lap Weld Throat Strength & Distortion Pre-Set Estimator', category: 'Welding', keywords: 'fillet weld throat strength eurocode 3 en 1993 aws aisc clevis bending shear crater distortion pre-set shim er70s er80s 4043 5356', tab: 'welding' },
  { id: 'feat-chain-indexing', title: 'Dividing Head Indexing & Roller-Chain Center-Distance Solver', category: 'Machining & Drives', keywords: 'dividing head rotary table brown sharpe vertex 40:1 90:1 plate holes differential indexing roller chain #35 #40 #420 #520 08b sprocket center distance', tab: 'drilling' },
  { id: 'feat-heat-treat-flame', title: 'Heat-Treatment, Quench & Oxide Temper + Flame-Straightening Wedge Guide', category: 'Materials & Heat', keywords: 'heat treat o1 silver steel 4140 1095 d2 aluminium annealing soot burn oxide temper colour hrc quench oil water flame straightening heat wedge', tab: 'materials' },

  // Engineering & Motorsport References (Refs 01–55)
  { id: 'ref-01', title: 'Ref 01 · ISO / ANSI Limits & Fits', category: 'Handbook', keywords: 'h7 g6 interference shrink fit bearing press tolerance', tab: 'engineering-ref', refToolId: 'limits-fits' },
  { id: 'ref-02', title: 'Ref 02 · Threads, Tap Drills & 3-Wire', category: 'Handbook', keywords: 'm6 m8 m10 m12 unc unf bspp npt acme tap drill 3-wire pitch diameter', tab: 'engineering-ref', refToolId: 'threads-3wire' },
  { id: 'ref-03', title: 'Ref 03 · Bolt Circle (PCD), Sine Bar & Tapers', category: 'Handbook', keywords: 'pcd 4x108 5x120 dro coordinates chord morse taper sine bar', tab: 'engineering-ref', refToolId: 'pcd-tapers' },
  { id: 'ref-04', title: 'Ref 04 · Milling & Turning Feeds & Power', category: 'Handbook', keywords: 'milling turning sfm chip load mrr spindle kw', tab: 'engineering-ref', refToolId: 'milling-turning' },
  { id: 'ref-05', title: 'Ref 05 · Gearbox Ratios & Speed-in-Gear', category: 'Motorsport', keywords: 'gearbox type 9 sccr diff final drive speed rpm shift drop', tab: 'engineering-ref', refToolId: 'gearbox-ratios' },
  { id: 'ref-06', title: 'Ref 06 · Brake Bias & Dual Master Cylinders', category: 'Motorsport', keywords: 'brake bias pedal box balance bar master cylinder lockup line pressure', tab: 'engineering-ref', refToolId: 'brake-bias' },
  { id: 'ref-07', title: 'Ref 07 · Ride Frequency, ARB & Corner Weights', category: 'Motorsport', keywords: 'ride frequency hz spring rate arb anti-roll bar corner weights cross weight', tab: 'engineering-ref', refToolId: 'ride-arb-corners' },
  { id: 'ref-08', title: 'Ref 08 · Ackermann & Rose Joint Reference', category: 'Motorsport', keywords: 'ackermann steering rack turns rose joint heim rod end misalignment', tab: 'engineering-ref', refToolId: 'steering-rosejoints' },
  { id: 'ref-09', title: 'Ref 09 · Workshop CG Height & Weight Transfer', category: 'Motorsport', keywords: 'cg height center of gravity staniforth scales weight transfer', tab: 'engineering-ref', refToolId: 'cg-weight-balance' },
  { id: 'ref-10', title: 'Ref 10 · Chassis Tube Stiffness-to-Weight', category: 'Motorsport', keywords: 'tube stiffness ei gj cds t45 4130 rhs comparison', tab: 'engineering-ref', refToolId: 'tube-stiffness' },
  { id: 'ref-11', title: 'Ref 11 · AN Fittings, Fuel & Header Sizing', category: 'Motorsport', keywords: 'an-6 an-8 an-10 an-12 an-16 jic injector fuel pump exhaust header', tab: 'engineering-ref', refToolId: 'an-fuel-exhaust' },
  { id: 'ref-12', title: 'Ref 12 · FIA Harness Angles & Cage Spec', category: 'Motorsport', keywords: 'fia harness shoulder belt cage bolt shear compliance', tab: 'engineering-ref', refToolId: 'fia-harness-cage' },
  { id: 'ref-13', title: 'Ref 13 · Sheet Metal Cones & Megaphones', category: 'Fabrication', keywords: 'cone frustum megaphone diffuser flat pattern wrapper dxf', tab: 'engineering-ref', refToolId: 'cone-transition' },
  { id: 'ref-14', title: 'Ref 14 · Halfshafts, Whirling & Splines', category: 'Drivetrain', keywords: 'halfshaft propshaft critical whirling speed spline atlas ford', tab: 'engineering-ref', refToolId: 'shafts-splines' },
  { id: 'ref-15', title: 'Ref 15 · Wheel Offset (ET) & Scrub Radius', category: 'Suspension', keywords: 'wheel offset et backspacing poke scrub radius kpi spacer', tab: 'engineering-ref', refToolId: 'wheel-offset-scrub' },
  { id: 'ref-16', title: 'Ref 16 · Downforce, Drag & CoP Balance', category: 'Aero', keywords: 'aero downforce splitter rear wing drag cop center of pressure', tab: 'engineering-ref', refToolId: 'aero-balance' },
  { id: 'ref-17', title: 'Ref 17 · Exhaust Pie-Cuts & 4-into-1 / 4-2-1 Merge Collector', category: 'Fabrication', keywords: 'exhaust pie cut merge collector 4-into-1 4-2-1 header length firing order miter wrap', tab: 'engineering-ref', refToolId: 'pie-cuts-merges' },
  { id: 'ref-17c', title: 'Ref 17C · Equal-Length Header Runner Builder', category: 'Fabrication', keywords: 'equal length header primary runner manifold builder 4-1 4-2-1 s54 bdg k20 ls v8 tolerance', tab: 'engineering-ref', refToolId: 'pie-cuts-merges' },
  { id: 'ref-18', title: 'Ref 18 · Corner Notches & Folded Pan Blanks', category: 'Fabrication', keywords: 'corner notch folded box tray pan blank miter relief dxf', tab: 'engineering-ref', refToolId: 'corner-notches' },
  { id: 'ref-19', title: 'Ref 19 · Brake Rotor Thermal Load & Stopping Distance', category: 'Brakes', keywords: 'brake thermal temperature kinetic energy kj stopping distance fade', tab: 'engineering-ref', refToolId: 'brake-thermal' },
  { id: 'ref-20', title: 'Ref 20 · Damper Valving & Shock Dyno Curves', category: 'Suspension', keywords: 'damper shock dyno digressive bump rebound shim valving', tab: 'engineering-ref', refToolId: 'damper-dyno' },
  { id: 'ref-21', title: 'Ref 21 · Fuel Surge Tanks & Swirl Pots', category: 'Fluid Systems', keywords: 'fuel surge tank swirl pot cavitation buffer', tab: 'engineering-ref', refToolId: 'surge-tanks' },
  { id: 'ref-22', title: 'Ref 22 · Brake Disc Bells, Fitment Gauge & Packaging', category: 'Custom Brakes', keywords: 'brake bell hat ap racing brembo alcon wilwood wheel clearance fitment gauge 1:1', tab: 'engineering-ref', refToolId: 'brake-bells-brackets' },
  { id: 'ref-23', title: 'Ref 23 · Floating Rotor Bobbin Drive & Thermal Float', category: 'Custom Brakes', keywords: 'floating bobbin rotor expansion slot anti-rattle clip', tab: 'engineering-ref', refToolId: 'floating-bobbins' },
  { id: 'ref-24', title: 'Ref 24 · Radial Caliper Offset Adapter Plates', category: 'Custom Brakes', keywords: 'radial caliper adapter bracket 152mm 180mm upright knuckle cnc', tab: 'engineering-ref', refToolId: 'radial-caliper-adapters' },
  { id: 'ref-25', title: 'Ref 25 · Dry-Sump Oil Tank & FIA Catch Can Designer', category: 'Oiling & Fluid', keywords: 'dry sump oil tank catch can fia 2l 3l swirl baffle deaeration', tab: 'engineering-ref', refToolId: 'dry-sump-oil-tank' },
  { id: 'ref-26', title: 'Ref 26 · 1D Tube Stock Cut-List & LRA Bender Sheet', category: 'Workshop Fab', keywords: 'lra length rotation angle stock cut list optimizer nesting 6m stick tube waste', tab: 'engineering-ref', refToolId: 'stock-cut-optimizer' },
  { id: 'ref-27', title: 'Wishbone / A-Arm & 4-Link Jig Designer', category: 'Jigs & Shrouds', keywords: 'wishbone a-arm control arm 4-link panhard jig board weld bung locknut rose joint cut length 1:1 dxf pdf', tab: 'fab-tools', fabToolId: 'wishbone-jig' },
  { id: 'ref-28', title: 'Square-to-Round Transition Flat Pattern', category: 'Jigs & Shrouds', keywords: 'square to round rectangle transition shroud duct intercooler radiator plenum triangulation flat pattern dxf 1:1 pdf', tab: 'fab-tools', fabToolId: 'square-to-round' },
  { id: 'ref-29', title: 'Chassis Gusset & Dimple-Die Designer', category: 'Jigs & Shrouds', keywords: 'gusset dimple die hole spacing edge distance cage corner 90 stiffening flange dxf', tab: 'fab-tools', fabToolId: 'chassis-gusset' },
  { id: 'ref-31', title: 'Multi-Part 2D Sheet Nesting & Combined CNC DXF', category: 'Jigs & Shrouds', keywords: 'sheet nesting laser plasma waterjet combined dxf kerf utilization pack gussets brackets', tab: 'fab-tools', fabToolId: 'sheet-nesting' },
  { id: 'ref-30', title: 'Ref 30 · Material Order & Job Quote Estimator', category: 'Shop Admin', keywords: 'quote estimate cost bom material order labour hours invoice pricing charity sponsorship csv', tab: 'engineering-ref', refToolId: 'job-quote-estimator' },
  { id: 'ref-32', title: 'Ref 32 · Trackside Corner-Weight & Setup Sheet', category: 'Trackside', keywords: 'corner weight scales cross weight wedge spring perch turns alignment camber toe setup sheet pdf', tab: 'engineering-ref', refToolId: 'trackside-setup' },
  { id: 'ref-33', title: 'Ref 33 · Bump Steer & Tie-Rod Shim Calculator', category: 'Suspension', keywords: 'bump steer tie rod shim spacer steering rack height toe curve wheel travel', tab: 'engineering-ref', refToolId: 'bump-steer-shim' },
  { id: 'ref-34', title: 'Ref 34 · Torque Witness & Scrutineering Pack', category: 'Safety & Tech', keywords: 'torque witness paint pen scrutineering fia msuk harness extinguisher kill switch tow eye sign off pdf', tab: 'engineering-ref', refToolId: 'scrutineering-pack' },
  { id: 'ref-35', title: 'Ref 35 · Universal Propshaft & Driveline Swap', category: 'Engine Swap', keywords: 'propshaft driveshaft swap pinion angle shim u-joint spicer 1310 1350 critical whirling rpm', tab: 'engineering-ref', refToolId: 'propshaft-driveline-swap' },
  { id: 'ref-36', title: 'Ref 36 · Radiator, Intercooler & Oil Cooler Sizing', category: 'Cooling', keywords: 'radiator intercooler oil cooler fan cfm heat rejection kw boost charge air temp', tab: 'engineering-ref', refToolId: 'cooling-intercooler-sizing' },
  { id: 'ref-37', title: 'Ref 37 · Intake Plenum, Velocity Stack & Runners', category: 'Induction', keywords: 'intake plenum velocity stack bellmouth runner length harmonic itb throttle body', tab: 'engineering-ref', refToolId: 'intake-plenum-runner' },
  { id: 'ref-38', title: 'Ref 38 · Pedal Box & Hydraulic Clutch Sizing', category: 'Controls', keywords: 'pedal box hydraulic clutch master cylinder bore csc slave stroke pedal stop force', tab: 'engineering-ref', refToolId: 'pedal-box-clutch' },
  { id: 'ref-39', title: 'Ref 39 · Bonnet / Fender Louvre Layout & Punch Guide', category: 'Coachbuilding', keywords: 'louvre louver bonnet hood fender punch layout template stagger vent area dxf', tab: 'engineering-ref', refToolId: 'louvre-layout-guide' },
  { id: 'ref-40', title: 'Ref 40 · Custom Alloy Fuel Tank / Boot Cell Designer', category: 'Alloy Fab', keywords: 'alloy fuel tank boot cell baffles slosh sump trap door tig weld cut list dxf', tab: 'engineering-ref', refToolId: 'custom-fuel-tank' },
  { id: 'ref-41', title: 'Ref 41 · Wheel-Tub & Arch Clearance Sweeper', category: 'Clearance', keywords: 'wheel tub mini tub arch clearance flare steering lock bump camber tire sweep', tab: 'engineering-ref', refToolId: 'wheel-tub-arch-sweeper' },
  { id: 'ref-42', title: 'Ref 42 · Brake & Fuel Hardline Flare Reference', category: 'Plumbing', keywords: 'brake hardline cunifer bundy sae 45 double flare din bubble an jic 37 nut thread', tab: 'engineering-ref', refToolId: 'hardline-flare-fittings' },
  { id: 'ref-43', title: 'Ref 43 · Plasma / Oxy-Fuel Cutting & Kerf Guide', category: 'Thermal Cut', keywords: 'plasma cutter oxy acetylene propane kerf cad offset pierce delay travel speed amps', tab: 'engineering-ref', refToolId: 'plasma-oxy-cutting' },
  { id: 'ref-44', title: 'Ref 44 · Compression Ratio, Quench & Dynamic CR', category: 'Engine Building', keywords: 'compression ratio static dynamic cr quench squish head gasket deck clearance piston dome dish chamber ivc', tab: 'engineering-ref', refToolId: 'compression-quench' },
  { id: 'ref-45', title: 'Ref 45 · Fuel Injector & Pump Sizing (Petrol/E85)', category: 'Engine Building', keywords: 'fuel injector cc lb hr duty cycle pump lph e85 methanol petrol boost bsfc fpr rail pressure', tab: 'engineering-ref', refToolId: 'injector-fuel-pump' },
  { id: 'ref-46', title: 'Ref 46 · Pulley Ratio, Accessory RPM & Belt Length', category: 'Engine Building', keywords: 'pulley ratio serpentine belt length 6pk 8pk v-belt gilmer alternator water pump supercharger rpm', tab: 'engineering-ref', refToolId: 'pulley-belt-drive' },
  { id: 'ref-47', title: 'Ref 47 · Cam Degreeing & Valve-Lash Shim Helper', category: 'Engine Building', keywords: 'camshaft degree ivo ivc evo evc lsa icl overlap valve lash shim bucket dohc feeler gauge', tab: 'engineering-ref', refToolId: 'cam-valve-shim' },
  { id: 'ref-48', title: 'Ref 48 · Bellhousing Adapter Plate & Flywheel Spacer', category: 'Engine Swap', keywords: 'bellhousing adapter plate flywheel spacer spigot pilot bearing swap k20 ls zf cd009 t56 dxf', tab: 'engineering-ref', refToolId: 'bellhousing-adapter' },
  { id: 'ref-49', title: 'Ref 49 · Coilover / Shock Mount & Bump-Stop Travel', category: 'Suspension', keywords: 'coilover shock mount eye to eye bump stop droop travel motion ratio coil bind spring tab', tab: 'engineering-ref', refToolId: 'coilover-shock-mount' },
  { id: 'ref-50', title: 'Ref 50 · Exhaust Helmholtz Anti-Drone J-Pipe & Silencer', category: 'Exhaust', keywords: 'exhaust drone helmholtz j-pipe quarter wave resonator silencer muffler basalt wool packing db', tab: 'engineering-ref', refToolId: 'exhaust-helmholtz-silencer' },
  { id: 'ref-51', title: 'Ref 51 · Steering Column U-Joint Phasing & Routing', category: 'Steering', keywords: 'steering column u-joint borgeson dd shaft phasing working angle heim bearing header clearance', tab: 'engineering-ref', refToolId: 'steering-column-ujoint' },
  { id: 'ref-52', title: 'Ref 52 · Door / Bonnet Hinge Swing-Arc Clearance', category: 'Coachbuilding', keywords: 'door hinge bonnet boot swan neck gooseneck suicide door swing arc fender clearance shut gap', tab: 'engineering-ref', refToolId: 'hinge-swing-clearance' },
  { id: 'ref-53', title: 'Ref 53 · Shop Alignment, String-Box & Caster Sweep', category: 'Suspension', keywords: 'alignment string box toe mm degrees caster sweep 20 ackermann camber shim tie rod turns', tab: 'engineering-ref', refToolId: 'shop-alignment-stringbox' },
  { id: 'ref-54', title: 'Ref 54 · Turbocharger Sizing, Charge-Pipe & Oil Plumbing', category: 'Forced Induction', keywords: 'turbo turbocharger supercharger boost bar kpa psi pressure ratio airflow kg s lb min charge pipe velocity wastegate oil restrictor drain garrett efr', tab: 'engineering-ref', refToolId: 'turbo-forced-induction' },
  { id: 'ref-55', title: 'Ref 55 · UK IVA / MOT, Coatings & Metal-Finishing Guide', category: 'Compliance & Finish', keywords: 'uk iva mot road legal exterior projection radius powder coat anodizing type iii zinc cerakote epoxy primer metal finishing pwht 4130 t45', tab: 'engineering-ref', refToolId: 'iva-coatings-guide' },
  { id: 'ref-56', title: 'Ref 56 · Escort Mk1/Mk2 Complete Reference Library (Books, Brochures & Scans)', category: 'Books, Manuals & Scans', keywords: 'escort mk1 mk2 boreham rally preparation manual 151 pages section 44-9 frame dimensions jig datum magnum brochure 56 pages haynes sierra series x x-pack zakspeed spezial 905 3100 back panel boot floor inner wing rally design', tab: 'engineering-ref', refToolId: 'escort-mk2-docs' },
  { id: 'ref-57', title: 'Ref 57 · Haynes Ford Sierra Manual — SOHC Pinto & Gearbox Docs', category: 'Engine & Gearbox Docs', keywords: 'haynes ford sierra pinto sohc 1.3 1.6 1.8 2.0 torque clearance valve lash weber 32/36 dgav unleaded head type 9 type n mt75 gearbox oil rs2000 mexico', tab: 'engineering-ref', refToolId: 'sierra-pinto-docs' },
  { id: 'wiring-loom-pdm', title: 'Whole-Car Wiring Loom, PDM Budget & FIA Kill-Switch', category: 'Vehicle Systems', keywords: 'whole car wiring loom pdm fusebox alternator budget battery cca starter cable drop dr25 heatshrink deutsch dt fia 6 pole kill switch', tab: 'wiring' },
  { id: 'wiring-cold-crank-pinout', title: 'Cold-Crank Thermal, Alternator Cable & OEM / Superseal / Deutsch Pinout Sheet', category: 'Vehicle Systems', keywords: 'cold crank battery starter cable adiabatic thermal alternator amp superseal 1.5 oem sensor bosch ev6 jpt lsu 4.9 deutsch pinout harness board', tab: 'wiring' },
  { id: 'susp-front-kinematics', title: 'Double-Wishbone (SLA) & MacPherson Front Suspension Kinematics', category: 'Suspension', keywords: 'double wishbone sla macpherson strut front kinematics camber gain roll centre instant centre scrub radius kpi anti dive brake pitch', tab: 'suspension' },
];

const TOOL_MAKING_SEARCH_ITEMS: QuickSearchTarget[] = TOOL_MAKING_CATALOG.map(
  (tool, idx) => ({
    id: `tm-${tool.id}`,
    title: `Tool ${String(idx + 1).padStart(2, '0')} · ${tool.name}`,
    category: `Tool Making · ${tool.category}`,
    keywords: `${tool.id.replace(/-/g, ' ')} ${tool.name} ${tool.shortName} ${tool.category} ${tool.summary} ${
      tool.id === 'emergency-spanner-maker'
        ? 'wrench open end box ring 6 point hex af across flats 0.1mm 1:1 template flat plate dxf'
        : tool.id === 'everyday-bench-jigs'
          ? '90 45 corner tack welding jig hacksaw grinder saddle length stop half kerf vice soft jaws pipe v-insert copper weld backer chill outrigger roller stand'
          : tool.id === 'floor-tool-post'
            ? 'tool post pedestal concrete floor bolt anchor m16 baseplate gusset quick change swap plate bench vice metal shear slip roller rotary tube bender dxf'
            : tool.id === 'drop-on-cnc-plasma'
              ? 'cnc plasma table 600x600 drop on welding fixture table gys cutter 45 ct 039988 r-tech p50cnc blowback non hf straight machine torch water tray slat comb dxf'
              : ''
    } tool making shop machine`,
    tab: 'tool-making' as WorkspaceTab,
    toolMakingToolId: tool.id,
  })
);

export const QUICK_SEARCH_ITEMS: QuickSearchTarget[] = [
  ...STATIC_QUICK_SEARCH_ITEMS,
  ...TOOL_MAKING_SEARCH_ITEMS,
];
