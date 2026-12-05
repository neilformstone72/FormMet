export type UnitSystem = 'mm' | 'in';

export type WorkspaceTab =
  | 'sheet'
  | 'rolling'
  | 'shrink-stretch'
  | 'panel-forming'
  | 'brackets'
  | 'tube'
  | 'joint'
  | 'cage'
  | 'materials'
  | 'torque';

export interface MaterialSpec {
  id: string;
  name: string;
  category: 'Carbon Steel' | 'Stainless Steel' | 'Aluminum' | 'Alloy Steel' | 'Copper & Brass';
  grade: string;
  utsMPa: number; // Ultimate Tensile Strength (MPa)
  yieldMPa: number; // Yield Strength (MPa)
  elasticModulusGPa: number; // Young's Modulus E (GPa)
  defaultKFactorAir: number;
  defaultKFactorBottom: number;
  defaultKFactorCoin: number;
  minBendRadiusMultiplier: number; // Multiple of thickness T (e.g., 1.0T, 2.0T)
  springbackFactor: number; // Empirical multiplier
  densityKgM3: number;
}

export type BendProcess = 'air' | 'bottom' | 'coin' | 'folder';

export type DimensionReference = 'outside' | 'inside';

export interface SheetFlangeSegment {
  id: string;
  length: number; // Flange dimension in current unit
  bendAngle: number; // Bend angle from flat (degrees), e.g., 90
  direction: 'up' | 'down';
  insideRadius?: number; // Optional per-bend override
}

export interface SheetToolingProfile {
  id: string;
  name: string;
  process: BendProcess;
  vDieOpeningMm: number;
  insideRadiusMm: number;
  kFactorMode: 'auto' | 'manual';
  manualKFactor: number;
  springbackScale: number;
  materialId?: string;
  notes?: string;
}

export interface SheetBendInput {
  materialId: string;
  customUtsMPa: number;
  customYieldMPa: number;
  customModulusGPa: number;
  thickness: number; // T
  insideRadius: number; // R_i
  bendWidth: number; // Width along bend line (for tonnage & mass)
  process: BendProcess;
  kFactorMode: 'auto' | 'manual';
  manualKFactor: number;
  vDieOpening: number; // V-die width V
  autoVDie: boolean;
  dimensionRef: DimensionReference;
  flanges: SheetFlangeSegment[];
  toolingProfileId?: string;
  springbackScale?: number;
}

export interface ComputedBendDetail {
  index: number;
  bendAngleDeg: number;
  includedAngleDeg: number;
  direction: 'up' | 'down';
  insideRadius: number;
  neutralRadius: number;
  kFactor: number;
  bendAllowance: number;
  outsideSetback: number;
  insideSetback: number;
  bendDeduction: number;
  stretchDelta: number;
  springbackDeg: number;
  overbendTargetDeg: number;
  bendLineStart: number; // Distance along flat pattern from left edge
  bendLineCenter: number;
  bendLineEnd: number;
  minFlangeWarning: boolean;
  crackRiskWarning: boolean;
}

export interface SheetBendResult {
  totalFlatLength: number;
  totalFormedEnvelopeWidth: number;
  totalFormedEnvelopeHeight: number;
  effectiveKFactor: number;
  recommendedVDie: number;
  usedVDie: number;
  tonnagePerMeterKN: number;
  totalTonnageKN: number;
  totalTonnageUS: number;
  minFlangeLength: number;
  partMassKg: number;
  bends: ComputedBendDetail[];
  flatSegments: Array<{
    type: 'flange' | 'bend';
    label: string;
    length: number;
    xStart: number;
    xEnd: number;
    bendIndex?: number;
  }>;
  formedPolyline: Array<{ x: number; y: number }>;
  formedInnerProfile: Array<{ x: number; y: number }>;
  formedOuterProfile: Array<{ x: number; y: number }>;
  formedNeutralProfile: Array<{ x: number; y: number }>;
  warnings: string[];
}

export type TubeSectionShape = 'round' | 'square' | 'rectangular';

export type TubeFabMethod = 'rotary-draw' | 'preformed-weld';

export type PreformedStockPresetId =
  | 'elbow-90-lr'
  | 'elbow-90-sr'
  | 'elbow-45-lr'
  | 'return-180-lr'
  | 'jbend-90-2d'
  | 'ubend-180-2d'
  | 'donut-360-15d'
  | 'donut-360-10d'
  | 'custom';

export interface PreformedBendConfig {
  presetId: PreformedStockPresetId;
  stockAngleDeg: number; // Commercial bend sweep (45, 90, 180, 360)
  stockClr: number; // Commercial stock CLR in current unit
  stockLegLength: number; // Built-in straight leg on commercial bend (0 for elbows/donuts)
  sawKerf: number; // Saw blade kerf per cut
  weldGap: number; // Butt-weld root gap subtracted per welded end
}

export interface TubeBendSegment {
  id: string;
  straightBefore: number;
  bendAngle: number; // degrees
  rotationDeg: number; // plane rotation relative to previous bend
  clrOverride?: number;
}

export interface TubeToolingProfile {
  id: string;
  name: string;
  clrMm: number; // Die Centerline Radius in mm
  minClampStraightMm: number; // Minimum clamp-block straight grip in mm
  dieStartOffsetMm: number; // Offset from SOB mark to physical die index pin in mm
  mandrelType: 'none' | 'plug' | 'ball';
  springbackScale: number; // Calibrated slope multiplier (1.0 = theoretical default)
  baseOffsetDeg?: number; // Constant pre-load / die-slack springback offset in degrees
  materialId?: string; // Alloy associated with this calibrated springback curve
  testBends?: Array<{ targetDeg: number; pulledDeg: number }>;
  notes?: string;
}

export interface FixedStockFitConfig {
  enabled: boolean;
  stockLength: number; // Available pre-cut tube / scrap length in current unit
  mode: 'center' | 'anchor-left';
  leftLegTarget: number; // Used when mode === 'anchor-left'
}

export interface FixedStockBendMark {
  index: number;
  bendAngleDeg: number;
  rotationDeg: number;
  sobFromLeft: number;
  eobFromLeft: number;
  sobFromRight: number;
  eobFromRight: number;
  dieMarkFromLeft: number;
}

export interface FixedStockFitResult {
  stockLength: number;
  coreSpan: number; // SOB_1 to EOB_last
  leftLeg: number;
  rightLeg: number;
  fitsStock: boolean;
  shortfall: number; // >0 if stockLength < coreSpan
  leftClampOk: boolean;
  rightClampOk: boolean;
  marks: FixedStockBendMark[];
}

export interface TubeBendInput {
  materialId: string;
  shape: TubeSectionShape;
  outerDiameter: number; // OD for round, or Height in bend plane for square/rect
  widthPerp: number; // Width perpendicular to bend plane (for rectangular)
  wallThickness: number;
  centerlineRadius: number; // CLR
  mandrelType: 'none' | 'plug' | 'ball';
  bends: TubeBendSegment[];
  trailingStraight: number;
  fabMethod?: TubeFabMethod;
  preformed?: PreformedBendConfig;
  toolingProfileId?: string;
  minClampStraight?: number; // Minimum clamp grip in current unit
  dieStartOffset?: number; // Die index pin offset from SOB in current unit
  springbackScale?: number; // Calibrated springback slope multiplier (default 1.0)
  baseSpringbackOffsetDeg?: number; // Constant die/clamp slack offset in degrees
  fixedStock?: FixedStockFitConfig;
}

export interface ComputedTubeBend {
  index: number;
  bendAngleDeg: number;
  rotationDeg: number;
  clr: number;
  arcLength: number;
  tangentLength: number;
  bendGain: number;
  sobPosition: number; // Start of Bend mark from tube end
  eobPosition: number; // End of Bend mark from tube end
  dieMarkPosition: number; // Physical die index mark (sobPosition + dieStartOffset)
  springbackDeg: number;
  overbendAngleDeg: number;
}

export interface TubeVec3 {
  x: number;
  y: number;
  z: number;
}

export interface TubeSweepStation {
  pos: TubeVec3;
  tangent: TubeVec3;
  secU: TubeVec3;
  secV: TubeVec3;
  isBend: boolean;
  bendIndex?: number;
  arcDist: number;
}

export interface PreformedBendCut {
  bendIndex: number;
  subIndex: number; // >1 only when bendAngle > stockAngleDeg and spliced
  bendAngleDeg: number;
  rotationDeg: number;
  clr: number;
  centerlineArc: number;
  extradosArc: number;
  intradosArc: number;
  chordLength: number;
  extradosChord: number;
  stockUnitIndex: number; // 1-based commercial stock piece index
  stockStartDeg: number;
  stockEndDeg: number;
  extradosStartMark: number;
  extradosEndMark: number;
  intradosStartMark: number;
  intradosEndMark: number;
  cutsRequired: number;
}

export interface PreformedStraightCut {
  id: string;
  label: string;
  designLength: number;
  cutLength: number;
  weldEnds: number;
  sourceNote: string;
}

export interface PreformedStockUnit {
  unitIndex: number;
  stockAngleDeg: number;
  usedAngleDeg: number;
  kerfAngleDeg: number;
  remainingAngleDeg: number;
  cuts: Array<{ bendIndex: number; subIndex: number; angleDeg: number }>;
}

export interface PreformedWeldPlan {
  stockLabel: string;
  stockAngleDeg: number;
  stockClr: number;
  stockLegLength: number;
  sawKerf: number;
  weldGap: number;
  stockUnitsNeeded: number;
  stockUnits: PreformedStockUnit[];
  bendCuts: PreformedBendCut[];
  straightCuts: PreformedStraightCut[];
  totalStraightCutLength: number;
  totalBendArcLength: number;
  totalWeldJoints: number;
  totalSawCuts: number;
  wastePct: number;
  weldSeamStations: TubeSweepStation[];
}

export interface TubeBendResult {
  fabMethod: TubeFabMethod;
  totalCutLength: number;
  totalArcLength: number;
  totalGain: number;
  dOverTRatio: number;
  clrOverDRatio: number;
  outerWallThinningPct: number;
  minOuterWallThickness: number;
  innerWallThickeningPct: number;
  maxInnerWallThickness: number;
  outerFiberElongationPct: number;
  neutralAxisShift: number;
  estimatedOvalizationPct: number;
  mandrelRecommendation: string;
  wrinkleRisk: 'low' | 'moderate' | 'high';
  bends: ComputedTubeBend[];
  centerline3D: Array<{ x: number; y: number; z: number }>;
  sweepStations: TubeSweepStation[];
  preformedPlan?: PreformedWeldPlan;
  fixedStockResult?: FixedStockFitResult;
  warnings: string[];
}

export type JointProfileShape = 'round' | 'oval' | 'square' | 'rectangular' | 'flat';

export interface ProfileGeometry {
  shape: JointProfileShape;
  height: number; // Major diameter / vertical height
  width: number; // Minor diameter / horizontal width
  wallThickness: number;
  cornerRadius: number; // Used for square / rectangular
  clockingDeg: number; // Rotation around tube axis
}

export type CutMode = 'saddle' | 'miter' | 'weld-prep';

export interface JointEndSpec {
  main: ProfileGeometry;
  intersectionAngleDeg: number; // 15 to 90 (90 = T-joint)
  lateralOffset: number; // Offset e perpendicular to joint plane
  rootGap: number; // Weld root gap
  cutMode: CutMode;
  weldBevelDeg: number; // Additional V-groove weld bevel (e.g. 30 or 37.5 deg)
  rootLand: number; // Unbeveled root face land thickness
}

export interface JointProfileInput {
  branch: ProfileGeometry;
  main: ProfileGeometry;
  intersectionAngleDeg: number; // 15 to 90 (90 = T-joint)
  lateralOffset: number; // Offset e perpendicular to joint plane
  rootGap: number; // Weld root gap
  cutMode: CutMode;
  weldBevelDeg: number; // Additional V-groove weld bevel (e.g. 30 or 37.5 deg)
  rootLand: number; // Unbeveled root face land thickness
  branchLength: number; // Display length of branch stub
  mainLength: number; // Display length of main header
  dualEndEnabled?: boolean;
  endB?: JointEndSpec;
  endBRotationDeg?: number; // Clocking of End B relative to End A around brace axis
  overallLength?: number; // Brace length (tip-to-tip or center-to-center)
  lengthRef?: 'tip-to-tip' | 'center-to-center';
}

export interface JointSamplePoint {
  index: number;
  angleDeg: number; // Parametric angle 0..360
  perimeterPos: number; // Arc length s along outer perimeter
  uOuter: number;
  vOuter: number;
  uInner: number;
  vInner: number;
  zOuter: number; // Axial cut offset on outer wall (with root gap applied)
  zInner: number; // Axial cut offset on inner wall
  zPrepOuter: number; // Weld-prep outer edge if weld-prep mode enabled
  bevelAngleDeg: number; // Physical wall bevel angle atan2(zOuter - zInner, t)
  dihedralDeg: number; // Local surface dihedral angle
  hitMain: boolean;
  point3DOuter: { x: number; y: number; z: number };
  point3DInner: { x: number; y: number; z: number };
}

export interface JointEndComputed {
  samples: JointSamplePoint[];
  minZOuter: number;
  maxZOuter: number;
  cutDepthSpan: number;
  maxBevelDeg: number;
  minBevelDeg: number;
  avgAbsBevelDeg: number;
  overhangCount: number;
  overhangPct: number;
  innerInterferenceRisk: boolean;
}

export interface JointProfileResult {
  branchPerimeter: number;
  branchInnerPerimeter: number;
  samples: JointSamplePoint[];
  minZOuter: number;
  maxZOuter: number;
  cutDepthSpan: number; // maxZ - minZ (overall saddle height)
  maxBevelDeg: number;
  minBevelDeg: number;
  avgAbsBevelDeg: number;
  overhangCount: number;
  overhangPct: number;
  innerInterferenceRisk: boolean;
  dualEndEnabled: boolean;
  endBResult?: JointEndComputed;
  tipToTipLength?: number;
  centerToCenterLength?: number;
  valleyToValleyLength?: number;
  copeOverlapWarning?: boolean;
  warnings: string[];
}

export type CageTemplateId =
  | 'scca-6pt'
  | 'fia-6pt'
  | 'street-4pt'
  | 'offroad-buggy'
  | 'peugeot-205-pts'
  | 'spec-miata'
  | 'haynes-roadster'
  | 'escort-gr4'
  | 'locost-chassis';

export type CageRuleStandard = 'scca' | 'fia-appj' | 'nhra' | 'ultra4' | 'custom';

export type EscortRearLinkageType = '5-link-panhard' | '6-link-watts';
export type EscortFrontLocateType = 'compression-strut' | 'double-width-arb';
export type EscortEnginePreset = 'none' | 'gm-ls-60-t5';

export type CageMemberRole =
  | 'hoop'
  | 'pillar'
  | 'rear-strut'
  | 'door-bar'
  | 'brace'
  | 'harness'
  | 'chassis-rail'
  | 'suspension'
  | 'gusset';

export interface CageNode {
  id: string;
  label: string;
  x: number; // Fore/Aft (+X = Front, -X = Rear) in current unit
  y: number; // Left/Right (+Y = Left/Driver, -Y = Right/Passenger) in current unit
  z: number; // Vertical height above floor datum (+Z = Up) in current unit
  note?: string;
}

export interface CageTubeGroupSpec {
  outerDiameter: number;
  wallThickness: number;
  materialId: string;
  toolingProfileId?: string;
}

export interface CageMemberSpec {
  id: string;
  code: string; // e.g. M1, M2, B1
  name: string;
  role: CageMemberRole;
  shape?: 'round' | 'square'; // Round tube vs Square RHS (defaults to round)
  kind: 'straight' | 'bent';
  nodeIds: string[]; // 2 nodes for straight, 3+ nodes for bent continuous tube
  outerDiameter: number;
  wallThickness: number;
  materialId: string;
  clr: number; // Centerline radius for bent tubes in current unit
  toolingProfileId?: string;
  stepOrder: number; // 1-based step-by-step assembly workbook order
  stepTitle?: string;
  tackInstruction?: string;
  copeStart: boolean;
  copeEnd: boolean;
}

export interface CageDimensions {
  width: number; // Floor width outside-to-outside
  roofWidth: number; // Roof taper width
  height: number; // Main hoop height above floor datum
  cabinLength: number; // Main hoop X to A-pillar foot X
  frontLength: number; // Dash / front cowl extension
  rearLength: number; // Main hoop to rear shock/strut mount X
  windshieldRakeDeg: number; // A-pillar inclination
  harnessHeight: number; // Harness bar height Z
}

export type LocostEnginePreset = 'ford-zetec-t9' | 'mazda-miata' | 'bike-hayabusa';
export type LocostAxleType = 'live-axle' | 'irs-diff';
export type LocostHoodStyle = 'open' | 'alloy-louvered' | 'painted';
export type LocostScreenStyle = 'full-windscreen' | 'aero-screen';

export interface LocostKitSpec {
  enginePreset: LocostEnginePreset;
  rearAxleType: LocostAxleType;
  frontTrack: number; // Current unit (center-to-center of front tires)
  rearTrack: number; // Current unit (center-to-center of rear tires)
  rideHeight: number; // Chassis floor ground clearance in current unit
  wheelDiameterIn: number; // 13, 14, or 15 in
  tireWidthMm: number; // 185, 205, or 225 mm
  bodyColor: string; // Hex color for nosecone, wings, and optional painted hood
  hoodStyle: LocostHoodStyle;
  screenStyle: LocostScreenStyle;
  showSuspension: boolean;
  showDrivetrain: boolean;
  showAlloySkins: boolean;
  showBodywork: boolean;
  showWheels: boolean;
}

export interface LocostSheetPanelSpec {
  id: string;
  name: string;
  materialId: string;
  thicknessMm: number;
  flatLengthMm: number;
  widthMm: number;
  bendsCount: number;
  flangesMm: number[];
  bendAngles: number[];
  weightKg: number;
  notes: string;
}

export interface LocostKitSummary {
  chassisWeightKg: number;
  suspensionWeightKg: number;
  drivetrainWeightKg: number;
  alloyPanelsWeightKg: number;
  cosmeticWeightKg: number;
  totalCurbWeightKg: number;
  frontWeightPct: number;
  wheelbase: number; // in current unit
  sheetPanels: LocostSheetPanelSpec[];
}

export interface CageAssemblyInput {
  templateId: CageTemplateId;
  projectName: string;
  ruleStandard: CageRuleStandard;
  primarySpec: CageTubeGroupSpec;
  secondarySpec: CageTubeGroupSpec;
  stockStickLength: number; // e.g. 6096mm (20ft) or 6000mm
  sawKerf: number;
  weldGap: number;
  dimensions: CageDimensions;
  nodes: CageNode[];
  members: CageMemberSpec[];
  kitSpec?: LocostKitSpec;
  escortRearLinkage?: EscortRearLinkageType;
  escortFrontLocate?: EscortFrontLocateType;
  escortEnginePreset?: EscortEnginePreset;
}

export interface CageEndCopeSummary {
  nodeId: string;
  nodeLabel: string;
  targetMemberCode: string;
  targetMemberName: string;
  targetOD: number;
  intersectionAngleDeg: number;
  dihedralClockDeg: number;
  cutDepthSpan: number;
  maxBevelDeg: number;
  tipExtensionOffset: number; // Additional length beyond centerline node (or setback if negative)
  jointInput: JointProfileInput;
}

export interface CagePlateMiterSummary {
  nodeId: string;
  nodeLabel: string;
  miterAngleDeg: number; // Inclination angle from vertical / square cut (0 = perpendicular to plate)
  cutAllowance: number; // +R * tan(miterAngleDeg) added to centerline length for flush plate toe
  plateSizeMm: number; // Recommended mounting plate footprint covering miter ellipse
  jointInput?: JointProfileInput; // Flat plate miter profile for Joint Profiling template export
}

export type WeldJointSeverity = 'optimal' | 'caution' | 'alert';

export interface WeldJointAuditPoint {
  id: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  end: 'start' | 'end';
  nodeId: string;
  nodeLabel: string;
  jointType: 'tube-cope' | 'plate-miter' | 'butt-unjoined';
  hostMemberCode?: string;
  position: { x: number; y: number; z: number };
  geometricGapMm: number;
  effectiveGapMm: number;
  intersectionAngleDeg?: number;
  severity: WeldJointSeverity;
  reason: string;
  suggestedFix: string;
}

export interface ComputedCageMember {
  spec: CageMemberSpec;
  centerlineLength: number;
  cutLength: number; // Physical saw-cut / pre-bend stock length
  weightKg: number;
  bends: ComputedTubeBend[];
  tubeInput?: TubeBendInput;
  tubeResult?: TubeBendResult;
  startCope?: CageEndCopeSummary;
  endCope?: CageEndCopeSummary;
  startPlateMiter?: CagePlateMiterSummary;
  endPlateMiter?: CagePlateMiterSummary;
  endBRotationDeg: number; // Relative clocking twist between Start cope and End cope
  dualJointInput?: JointProfileInput;
  points3D: Array<{ x: number; y: number; z: number }>;
  midpoint: { x: number; y: number; z: number };
  assignedStickId?: string;
  toolingName?: string;
}

export interface StockStickCut {
  memberId: string;
  memberCode: string;
  memberName: string;
  cutLength: number;
  startPos: number;
  endPos: number;
}

export interface StockStickPlan {
  stickId: string;
  stickIndex: number;
  specKey: string;
  outerDiameter: number;
  wallThickness: number;
  materialName: string;
  stockLength: number;
  usedLength: number;
  kerfLoss: number;
  remainingDrop: number;
  wastePct: number;
  cuts: StockStickCut[];
}

export interface CageWorkbookStep {
  stepNumber: number;
  title: string;
  stageSummary: string;
  tackNote: string;
  weldNote: string;
  members: ComputedCageMember[];
  weldNodes: string[];
  stepWeightKg: number;
  cumulativeWeightKg: number;
}

export interface CageRuleCheck {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface CageAssemblyResult {
  members: ComputedCageMember[];
  sticks: StockStickPlan[];
  steps: CageWorkbookStep[];
  ruleChecks: CageRuleCheck[];
  weldJoints: WeldJointAuditPoint[];
  weldGapAlertCount: number;
  weldCautionCount: number;
  maxJointGapMm: number;
  totalTubeLength: number;
  totalCutStockLength: number;
  totalWeightKg: number;
  centerOfGravity: { x: number; y: number; z: number };
  totalBends: number;
  totalCopedEnds: number;
  totalWeldNodes: number;
  totalSticksNeeded: number;
  overallWastePct: number;
  warnings: string[];
  kitSummary?: LocostKitSummary;
  fabricatedPanels?: LocostSheetPanelSpec[];
}

export type RollingProfileType = 'cylinder' | 'arc-segment' | 'cone';
export type RollingDiameterRef = 'od' | 'id' | 'mean';
export type RollMachineType = 'double-pinch' | 'initial-pinch' | 'pyramid';

export interface PlateRollInput {
  materialId: string;
  customUtsMPa: number;
  customYieldMPa: number;
  customModulusGPa: number;
  profileType: RollingProfileType;
  diameterRef: RollingDiameterRef;
  targetDiameter: number; // Primary diameter (or Major End for cone)
  smallEndDiameter: number; // Minor End diameter (cone only)
  thickness: number; // Flat sheet/plate thickness T
  length: number; // Tube/shell length (or axial height for cone)
  sweepAngleDeg: number; // 360 for closed tube, 30..355 for partial arc/half-shell
  weldRootGap: number; // Seam weld gap subtracted from arc circumference
  machineType: RollMachineType;
  topRollDiameter: number; // Physical upper forming roll OD
  lowerRollCenterDist: number; // Center-to-center span between lower support/pinch rolls
  includePrebendTrim: boolean; // Add sacrificial unrolled flat-end trim tabs to cut blank
  kFactorMode: 'auto' | 'manual';
  manualKFactor: number;
}

export interface ConeFlatLayout {
  slantHeight: number;
  neutralR1: number; // Inner arc radius at small end (neutral surface)
  neutralR2: number; // Outer arc radius at large end (neutral surface)
  outerR1: number;
  outerR2: number;
  sectorAngleDeg: number;
  chordWidth: number;
  arcDropHeight: number;
  flatPts: Array<{ x: number; y: number }>; // Closed fan polygon in centered 2D coords
  trimPts?: Array<{ x: number; y: number }>; // Expanded blank if prebend trim enabled
}

export interface PlateRollResult {
  effectiveKFactor: number;
  majorOD: number;
  majorID: number;
  majorMeanD: number;
  majorNeutralD: number;
  minorOD: number;
  minorID: number;
  minorMeanD: number;
  minorNeutralD: number;
  targetNeutralArcLength: number; // Exact rolled arc/circumference at neutral axis (minus weld gap)
  flatSpotPerEdge: number; // Unrolled flat lead/tail length per edge on chosen roller
  cutWidthWithTrim: number; // Blank circumferential width including optional trim tabs
  blankWidth: number; // Rectangular bounding blank X
  blankHeight: number; // Rectangular bounding blank Y
  minRollableId: number;
  minRollableWarning: boolean;
  dOverTRatio: number;
  outerFiberStrainPct: number;
  crackRiskWarning: boolean;
  springbackRatio: number; // Rf / Ri (<1 means roll tighter to compensate spring-open)
  overRollTargetID: number; // Target ID under roll pressure before release
  overRollTargetOD: number; // Target OD under roll pressure before release
  springbackAngleDeg: number; // Degrees of arc opening on release
  requiredBendingForceKN: number;
  requiredBendingForceUS: number;
  requiredTorqueNm: number;
  partMassKg: number;
  coneLayout?: ConeFlatLayout;
  crossSectionOuter: Array<{ x: number; y: number }>;
  crossSectionInner: Array<{ x: number; y: number }>;
  crossSectionNeutral: Array<{ x: number; y: number }>;
  warnings: string[];
}

export type ShrinkStretchMode = 'shrink' | 'stretch' | 's-curve';
export type ShrinkStretchSectionType = 'l-angle' | 'u-channel';
export type ShrinkStretchMachineClass = 'benchtop' | 'heavy-cast' | 'pneumatic';
export type ShrinkStretchPassStrategy = 'gradual' | 'standard' | 'aggressive';

export interface ShrinkStretchInput {
  materialId: string;
  customUtsMPa: number;
  customYieldMPa: number;
  customModulusGPa: number;
  mode: ShrinkStretchMode;
  sectionType: ShrinkStretchSectionType;
  thickness: number; // Sheet thickness T
  flangeWidth: number; // Horizontal formed flange width W_f gripped by jaws
  webHeight: number; // Standing vertical web leg height H_w (outside-to-outside)
  insideRadius: number; // Brake bend inside radius R_i before shrinking/stretching
  kFactorMode: 'auto' | 'manual';
  manualKFactor: number;
  targetHeelRadius: number; // Primary sweep radius at the heel/bend line
  sweepAngleDeg: number; // Primary arc sweep angle (10..360 deg)
  // Secondary reverse curve parameters (used when mode === 's-curve')
  secondaryHeelRadius: number;
  secondarySweepAngleDeg: number;
  trimAllowancePerEnd: number; // Optional lead-in / trim grip allowance per end
  machineClass: ShrinkStretchMachineClass;
  jawBiteWidth: number; // Physical width of serrated jaw contact (along strip length)
  jawBiteDepth: number; // Radial depth of jaw engagement from outer flange edge
  jawThroatDepth: number; // Throat depth of shrinker/stretcher frame
  passStrategy: ShrinkStretchPassStrategy;
}

export interface ShrinkStretchStationZone {
  label: string;
  action: 'shrink' | 'stretch';
  heelRadius: number;
  edgeRadius: number;
  sweepAngleDeg: number;
  heelArcLength: number;
  edgeArcLength: number;
  edgeDeltaLength: number; // Positive for stretch, negative for shrink
  edgeStrainPct: number;
  overCurveHeelRadius: number;
  recommendedPasses: number;
  estimatedHits: number;
  hitPitch: number;
  centerX: number;
  centerY: number;
  startAngleRad: number;
  endAngleRad: number;
}

export interface ShrinkStretchResult {
  effectiveKFactor: number;
  bendAllowance: number;
  outsideSetback: number;
  // Pre-forming flat strip dimensions (cut & bend before shrink/stretch)
  flatStripWidth: number;
  flatStripNetLength: number;
  flatStripCutLength: number;
  bendLineOffsets: number[]; // Y offsets across flatStripWidth where brake bends occur
  // Aggregate forming metrics
  primaryZone: ShrinkStretchStationZone;
  secondaryZone?: ShrinkStretchStationZone;
  totalEdgeDeltaLength: number; // Sum of absolute |ΔL| worked by jaws
  maxAbsEdgeStrainPct: number;
  recommendedPasses: number;
  totalEstimatedHits: number;
  hitPitch: number;
  hitMarkPositions: Array<{ x: number; action: 'shrink' | 'stretch' }>;
  // Curve verification geometry (2D plan view of formed flange & heel)
  formedHeelPts: Array<{ x: number; y: number }>;
  formedEdgePts: Array<{ x: number; y: number }>;
  formedOuterFlangePts?: Array<{ x: number; y: number }>; // Second flange edge for U-channel
  formedChordLength: number;
  formedSagitta: number;
  formedBoundingWidth: number;
  formedBoundingHeight: number;
  // Machine load & capacity checks
  estimatedJawForceKN: number;
  estimatedJawForceUS: number;
  maxRatedThickness: number;
  capacityExceeded: boolean;
  throatClearanceWarning: boolean;
  strainRiskWarning: boolean;
  partMassKg: number;
  warnings: string[];
}

export type PanelFormingMode = 'bead-roll' | 'dimple-die' | 'joggle-lap';
export type BeadProfileType = 'half-round' | 'step-flange' | 'flat-rib';
export type DimpleLayoutType = 'single' | 'linear-row' | 'staggered-grid';

export interface PanelFormingInput {
  materialId: string;
  customUtsMPa: number;
  customYieldMPa: number;
  customModulusGPa: number;
  mode: PanelFormingMode;
  panelWidth: number; // Target finished width across beads/joggle
  panelLength: number; // Panel length
  thickness: number; // Sheet thickness T
  // Bead Rolling parameters
  beadProfile: BeadProfileType;
  beadCount: number;
  beadWidth: number;
  beadDepth: number;
  beadPitch: number;
  beadEdgeMargin: number;
  beadEndSetback: number;
  beadDrawInRatio: number; // 0.4..0.95 fraction drawn inward vs local stretch
  // Dimple Die parameters
  dimpleLayout: DimpleLayoutType;
  dimpleRows: number;
  dimpleCols: number;
  dimpleHoleDia: number;
  dimpleFlareAngleDeg: number; // 37..45 deg typical
  dimpleDepth: number;
  dimplePitchX: number;
  dimplePitchY: number;
  // Joggle / Step-Flange & Plug-Weld parameters
  joggleDepth: number;
  joggleRampLength: number;
  joggleLapWidth: number;
  joggleInsideRadius: number;
  plugHolePitch: number;
  includePlugHoles: boolean;
}

export interface PanelBeadLine {
  index: number;
  centerX: number;
  startY: number;
  endY: number;
  arcLength: number;
  pullInPerBead: number;
}

export interface PanelDimpleHole {
  id: string;
  x: number;
  y: number;
  pilotDia: number;
  bellDia: number;
  clearDia: number;
}

export interface PanelPlugHole {
  id: string;
  x: number;
  y: number;
  dia: number;
}

export interface PanelFormingResult {
  cutWidth: number;
  cutLength: number;
  finishedWidth: number;
  finishedLength: number;
  widthAllowance: number;
  // Bead Rolling outputs
  beadPullPerBead: number;
  totalBeadPull: number;
  stiffnessMultiplier: number;
  equivalentFlatThickness: number;
  recommendedBeadPasses: number;
  beads: PanelBeadLine[];
  // Dimple Die outputs
  dimpleBellDia: number;
  dimpleClearDia: number;
  dimpleHoopStrainPct: number;
  dimpleMaxSafeStrainPct: number;
  dimplePressForceKN: number;
  dimplePressTons: number;
  dimples: PanelDimpleHole[];
  minEdgeClearance: number;
  minWebClearance: number;
  // Joggle & Plug-Weld outputs
  joggleExtraStrip: number;
  joggleFormForceKN: number;
  joggleStepAngleDeg: number;
  plugHoleDia: number;
  plugHoles: PanelPlugHole[];
  // Cross-section curve points (bottom & top sheet surfaces)
  crossSectionBottomPts: Array<{ x: number; y: number }>;
  crossSectionTopPts: Array<{ x: number; y: number }>;
  // Engineering warnings & mass
  edgeMarginWarning: boolean;
  strainCrackWarning: boolean;
  distortionWarning: boolean;
  partMassKg: number;
  weightSavedPct: number;
  warnings: string[];
}

export type BracketType =
  | 'tube-tab'
  | 'l-bracket'
  | 'clevis-u'
  | 'corner-gusset'
  | 'tube-saddle-gusset';

export type BracketFastenerPreset =
  | 'custom'
  | 'm6'
  | 'm8'
  | 'm10'
  | 'm12'
  | '3/8'
  | '7/16'
  | '1/2';

export interface BracketDesignInput {
  materialId: string;
  customUtsMPa: number;
  customYieldMPa: number;
  customModulusGPa: number;
  bracketType: BracketType;
  thickness: number;
  quantity: number;
  insideBendRadius: number;
  kFactorMode: 'auto' | 'manual';
  manualKFactor: number;
  width: number; // Base width or Gusset Leg A
  height: number; // Upright height or Gusset Leg B
  clevisInsideGap: number; // Inside spacing between ears for clevis-u
  baseLegLength: number; // Horizontal mounting foot length for l-bracket
  matingTubeOD: number; // Tube A OD for saddle cutouts
  secondaryTubeOD: number; // Tube B OD for tube-saddle-gusset
  jointAngleDeg: number; // Frame corner / tube-to-tube angle (45..135 deg)
  includeTubeSaddle: boolean; // Concave base on tube-tab
  weldReliefNotch: number; // Corner root weld relief clip size
  scallopDepth: number; // Concave scallop depth on corner-gusset hypotenuse
  includeFlangeLip: boolean; // Folded 90 deg stiffener lip on gusset hypotenuse
  flangeLipWidth: number;
  fastenerPreset: BracketFastenerPreset;
  boltHoleDia: number;
  holeCount: number; // 1 or 2
  holeCenterHeight: number;
  holeSpacing: number;
  cornerRadius: number;
  includeLighteningHole: boolean;
  lighteningHoleDia: number;
  lighteningDimpleFlare: boolean;
}

export interface BracketHole {
  id: string;
  x: number;
  y: number;
  dia: number;
  kind: 'bolt' | 'lightening';
}

export interface BracketBendLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  angleDeg: number;
  label: string;
}

export interface BracketDesignResult {
  effectiveKFactor: number;
  bendAllowance: number;
  bendDeduction: number;
  flatBlankWidth: number;
  flatBlankHeight: number;
  flatOutlinePts: Array<{ x: number; y: number }>;
  flatHoles: BracketHole[];
  bendLines: BracketBendLine[];
  formedOutlinePts: Array<{ x: number; y: number }>;
  formedHoles: BracketHole[];
  minBoltEdgeMargin: number;
  recommendedEdgeMargin: number;
  edgeMarginRatio: number;
  edgeMarginWarning: boolean;
  minFlangeForDie: number;
  flangeWarning: boolean;
  singleBoltTearoutKN: number;
  earBendingCapacityKN: number;
  pressBrakeForceKN: number;
  partMassKg: number;
  totalBatchMassKg: number;
  warnings: string[];
}

export type FastenerUnitStandard = 'metric' | 'imperial';

export type FastenerThreadCoarseness = 'coarse' | 'fine';

export type FastenerGradeId =
  | '4.6'
  | '8.8'
  | '10.9'
  | '12.9'
  | 'a2-70'
  | 'a4-80'
  | 'gr5'
  | 'gr8'
  | 'arp-8740'
  | 'arp-2000'
  | 'ss-316';

export type FastenerLubeCondition =
  | 'dry-zinc'
  | 'lightly-oiled'
  | 'moly-arp'
  | 'anti-seize'
  | 'threadlocker';

export type TighteningMethod = 'multi-stage-torque' | 'torque-angle';

export interface FastenerSizeSpec {
  id: string;
  standard: FastenerUnitStandard;
  coarseness: FastenerThreadCoarseness;
  designation: string; // e.g. 'M10 × 1.5' or '3/8"-24 UNF'
  nominalDiaMm: number;
  pitchMm: number; // 25.4 / TPI for imperial
  tpi?: number;
  stressAreaMm2: number;
  hexAcrossFlatsLabel: string;
  hexAcrossFlatsMm: number;
  allenSocketLabel: string;
  tapDrillLabel: string;
  clearanceHoleMm: number;
}

export interface FastenerGradeSpec {
  id: FastenerGradeId;
  standard: FastenerUnitStandard;
  label: string;
  shortLabel: string;
  proofMPa: number;
  yieldMPa: number;
  utsMPa: number;
  headMarking: string;
  typicalUse: string;
  defaultTargetUtilPct: number;
}

export interface FastenerTorqueInput {
  standard: FastenerUnitStandard;
  coarseness: FastenerThreadCoarseness;
  sizeId: string;
  gradeId: FastenerGradeId;
  lube: FastenerLubeCondition;
  method: TighteningMethod;
  targetUtilPct: number; // % of proof/yield capacity (e.g., 75% standard, 90% TTY/angle)
  gripLengthMm: number; // Clamped plate thickness (always stored in mm internally or converted cleanly)
}

export interface TorqueStageStep {
  stepNumber: number;
  title: string;
  actionType: 'torque' | 'angle' | 'check';
  torqueNm?: number;
  torqueLbFt?: number;
  torqueLbIn?: number;
  angleDeg?: number;
  hexFlats?: number;
  instruction: string;
}

export interface FastenerTorqueResult {
  size: FastenerSizeSpec;
  grade: FastenerGradeSpec;
  lubeLabel: string;
  muThread: number;
  muUnderhead: number;
  nutFactorK: number;
  finalTorqueNm: number;
  finalTorqueLbFt: number;
  finalTorqueLbIn: number;
  finalTorqueKgfM: number;
  snugTorqueNm: number;
  snugTorqueLbFt: number;
  snugTorqueLbIn: number;
  clampLoadKN: number;
  clampLoadLbf: number;
  proofLoadKN: number;
  yieldLoadKN: number;
  maxSafeTorqueNm: number;
  turnAngleDeg: number;
  hexFlatsEquiv: number;
  boltStretchMm: number;
  boltStretchIn: number;
  minAluminumEngageMm: number;
  minSteelEngageMm: number;
  stages: TorqueStageStep[];
  warnings: string[];
}

export interface FastenerMatrixRow {
  size: FastenerSizeSpec;
  cells: Array<{
    gradeId: FastenerGradeId;
    gradeLabel: string;
    torqueNm: number;
    torqueLbFt: number;
    torqueLbIn: number;
    clampLoadKN: number;
    snugNm: number;
    angleDeg: number;
  }>;
}

export type MotorsportPresetCategory =
  | 'engine'
  | 'drivetrain'
  | 'chassis'
  | 'wheels';

export interface MotorsportTorquePreset {
  id: string;
  category: MotorsportPresetCategory;
  title: string;
  fastenerDesc: string;
  gradeLabel: string;
  lubeNote: string;
  pattern: string;
  stages: Array<{
    label: string;
    spec: string;
  }>;
  shopNote: string;
  reusable: boolean;
  linkedQuery?: Partial<FastenerTorqueInput>;
}

