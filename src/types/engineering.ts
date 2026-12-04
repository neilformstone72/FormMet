export type UnitSystem = 'mm' | 'in';

export type WorkspaceTab = 'sheet' | 'tube' | 'joint' | 'cage' | 'materials';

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
