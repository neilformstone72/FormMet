export type UnitSystem = 'mm' | 'in';

export type WorkspaceTab =
  | 'sheet'
  | 'rolling'
  | 'shrink-stretch'
  | 'panel-forming'
  | 'coachbuilding'
  | 'festive-fab'
  | 'hydroforming'
  | 'brackets'
  | 'fab-tools'
  | 'tube'
  | 'joint'
  | 'cage'
  | 'solid-studio'
  | 'tool-making'
  | 'materials'
  | 'torque'
  | 'welding'
  | 'drilling'
  | 'lathe-turning'
  | 'shop-geometry'
  | 'wiring'
  | 'suspension'
  | 'brakes'
  | 'transmission'
  | 'performance'
  | 'clever-techniques'
  | 'coffee-arcade'
  | 'engineering-ref';

export interface MaterialSpec {
  id: string;
  name: string;
  category:
    | 'Carbon Steel'
    | 'Stainless Steel'
    | 'Aluminum'
    | 'Alloy Steel'
    | 'Copper & Brass'
    | 'Titanium';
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
  pressBrakeTooling?: PressBrakeToolingConfig;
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

export type PressBrakePunchPresetId =
  | 'straight-standard'
  | 'gooseneck-deep'
  | 'acute-narrow'
  | 'custom';

export interface PressBrakeToolingConfig {
  presetId: PressBrakePunchPresetId;
  name: string;
  punchHeightMm: number; // Ram-to-tip height (clearance under upper beam)
  punchTipWidthMm: number; // Nose tip width
  punchTipAngleDeg: number; // Included tip angle (e.g. 88°, 30°)
  punchBodyWidthMm: number; // Upper shank width
  gooseneckDepthMm: number; // Cutout relief depth on -X (front/operator) side (0 for straight punch)
  gooseneckHeightMm: number; // Vertical height of relief window
  gooseneckReliefStartMm: number; // Height above tip where gooseneck recess starts
  ramBeamThicknessMm: number; // Upper ram clamp bar thickness
  dieHeightMm: number; // V-die block height above lower bed
  dieWidthMm: number; // Total die rail outer width
  dieIncludedAngleDeg: number; // Included V-groove angle (e.g. 88° or 30°)
  backgaugeMinFlangeMm: number; // Minimum gauge stop overhang past V-die shoulder
  backgaugeReachMm: number; // Maximum rear X-axis backgauge travel from die center
  allowPartFlip: boolean; // Allow operator to spin/flip part between hits
}

export type PressBrakeCollisionTarget =
  | 'punch-body'
  | 'upper-ram'
  | 'die-block'
  | 'lower-bed'
  | 'self-overlap'
  | 'backgauge';

export type PressBrakeHandAction =
  | 'initial'
  | 'keep-orientation'
  | 'flip-end-for-end'
  | 'flip-upside-down'
  | 'flip-and-spin';

export interface PressBrakeStationPolygon {
  role: 'punch' | 'ram' | 'die-left' | 'die-right' | 'bed' | 'sheet' | 'backgauge';
  points: Array<{ x: number; y: number }>;
}

export interface PressBrakeBendStep {
  stepNumber: number; // 1-indexed execution order
  bendIndex: number; // 0-indexed bend ID in input.flanges
  bendLabel: string; // e.g. "B2"
  bendAngleDeg: number;
  direction: 'up' | 'down';
  feedSide: 'backgauge-right' | 'backgauge-left';
  handAction: PressBrakeHandAction;
  operatorInstruction: string;
  collides: boolean;
  collisionTargets: PressBrakeCollisionTarget[];
  collisionSummary: string;
  minClearanceMm: number;
  backgaugeStopMm: number | null;
  backgaugeReachable: boolean;
  backgaugeNote: string;
  /** Exact 2D station snapshot in mm centered at V-die top (0,0) for SVG simulator */
  stationGeometry: {
    punchPoly: Array<{ x: number; y: number }>;
    ramPoly: Array<{ x: number; y: number }>;
    dieLeftPoly: Array<{ x: number; y: number }>;
    dieRightPoly: Array<{ x: number; y: number }>;
    bedPoly: Array<{ x: number; y: number }>;
    backgaugePoly: Array<{ x: number; y: number }> | null;
    sheetQuads: Array<{
      points: Array<{ x: number; y: number }>;
      colliding: boolean;
      isActiveBend: boolean;
    }>;
    collisionPoints: Array<{ x: number; y: number }>;
    punchTipY: number;
    usedVDieMm: number;
  };
}

export interface PressBrakeSequenceOption {
  id: string;
  label: string;
  orderIndices: number[];
  orderLabel: string; // e.g. "B2 → B1 → B3"
  feasible: boolean;
  collisionCount: number;
  handFlipCount: number;
  backgaugeIssuesCount: number;
  minClearanceMm: number;
  steps: PressBrakeBendStep[];
  summaryNote: string;
}

export interface PressBrakeSequenceAnalysis {
  tooling: PressBrakeToolingConfig;
  usedVDieMm: number;
  bendCount: number;
  optimalSequence: PressBrakeSequenceOption | null;
  alternatives: PressBrakeSequenceOption[];
  searchedPermutations: number;
  warnings: string[];
}

export type TubeSectionShape = 'round' | 'square' | 'rectangular';

export type TubeFabMethod = 'rotary-draw' | 'preformed-weld' | 'pie-cut';

export type PieCutSizingMode = 'by-segments' | 'by-angle';

export type PieCutStyle = 'symmetrical' | 'lobster-back';

export interface PieCutConfig {
  sizingMode: PieCutSizingMode;
  segmentsPerBend: number; // Number of mitered pie slices per bend when sizingMode === 'by-segments'
  targetAnglePerSegmentDeg: number; // Target included angle per slice (e.g. 9°, 15°, 18°) when sizingMode === 'by-angle'
  cutStyle: PieCutStyle; // 'symmetrical' = identical double-miter wedges; 'lobster-back' = square outer end half-slices
  pieClr: number; // Target centerline radius for pie-cut bend in current unit
  segmentTwistDeg: number; // Optional clocking rotation per pie joint (0° = planar bend)
  sawKerf: number; // Saw blade kerf per cut
  weldGap: number; // Butt-weld root gap per seam (0 for autogenous TIG)
}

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
  pieSegmentsOverride?: number; // optional per-bend pie segment count override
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
  manufacturer?: 'JD2' | 'Pro-Tools' | 'Baileigh' | 'Rogue Fab' | 'FIA / European' | 'Mittler Bros' | 'Custom';
  tubeOdMm?: number;
  tubeShape?: 'round' | 'square';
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
  pieCut?: PieCutConfig;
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
  piePieceIndex?: number;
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

export interface PieCutBendPlan {
  bendIndex: number;
  bendAngleDeg: number;
  planeRotationDeg: number;
  clr: number;
  segmentCount: number; // Equivalent full pie segments N (angle = bendAngleDeg / N)
  pieceCount: number; // Physical pieces cut (N for symmetrical, N+1 for lobster-back)
  anglePerSegmentDeg: number; // Included angle per pie slice (alpha)
  sawMiterAngleDeg: number; // Bandsaw / chop saw miter angle from 90° square (alpha / 2)
  cutFlipRotationDeg: number; // 180° flip between alternating saw cuts
  segmentTwistDeg: number; // Assembly clocking rotation per pie joint
  cumulativeTwistDeg: number; // Total clocking twist across this bend
  seamOffsetPerTwist: number; // Circumferential tape offset for segmentTwistDeg
  centerlineLength: number; // Centerline length of one full pie slice
  outerLength: number; // Extrados (long side) length of one full pie slice
  innerLength: number; // Intrados (short side) length of one full pie slice
  halfEndCenterlineLength: number; // Lobster-back end half-slice CL length
  halfEndOuterLength: number; // Lobster-back end half-slice long side
  halfEndInnerLength: number; // Lobster-back end half-slice short side
  stockConsumedLength: number; // Straight tube consumed for this bend (incl. saw kerf)
  sawCuts: number;
  internalWeldJoints: number;
  ellipseStepPct: number; // (1/cos(phi) - 1)*100 for symmetrical straight-to-pie transition
  chordDeviation: number; // Max polygonal radius deviation from smooth CLR
}

export interface PieCutAssemblyPiece {
  seqNo: number;
  pieceId: string;
  kind: 'straight' | 'pie-full' | 'pie-half-start' | 'pie-half-end';
  bendIndex?: number;
  segmentInBend?: number;
  startCutAngleDeg: number;
  endCutAngleDeg: number;
  outerLength: number;
  centerlineLength: number;
  innerLength: number;
  assemblyRotationDeg: number; // Rotation applied at entry weld seam relative to previous piece
  cumulativeClockingDeg: number; // Cumulative roll clocking from tube zero datum
  circumferentialOffset: number; // Circumferential tape mark offset for assemblyRotationDeg
  note: string;
}

export interface PieCutPlan {
  cutStyle: PieCutStyle;
  sizingMode: PieCutSizingMode;
  pieClr: number;
  sawKerf: number;
  weldGap: number;
  totalPiePieces: number;
  totalSawCuts: number;
  totalWeldJoints: number;
  totalWeldLength: number;
  totalPieStockLength: number;
  totalStraightSpoolLength: number;
  totalRawTubeLength: number;
  bends: PieCutBendPlan[];
  assemblyPieces: PieCutAssemblyPiece[];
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
  pieCutPlan?: PieCutPlan;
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
  | 'locost-chassis'
  | 'rs200-spaceframe';

export type CageRuleStandard = 'msuk-ncr-2026' | 'scca' | 'fia-appj' | 'nhra' | 'ultra4' | 'custom';

export type EscortRearSpringType =
  | 'coilover-4link'
  | 'slipper-leaf'
  | 'standard-leaf'
  | 'chapman-irs';

/**
 * Parametric geometry inputs for the Retropower-inspired Chapman-strut IRS option.
 * Donor parts are verified from retropower.co.uk / mk1escort.org (Ford Sierra 7" diff
 * with Quaife ATB, Freelander rear uprights/bearings, Mk1 Mondeo rear hubs, Mk1 Focus RS
 * CV joints, Nitron 3-way struts, Sierra rear calipers). Exact Retropower CAD hardpoints
 * are NOT publicly published, so these fields are user-editable conceptual defaults.
 */
export interface EscortIrsSpec {
  /** Inboard lower A-frame wishbone pivot half-width from vehicle CL (mm; conceptual default 205 mm). */
  inboardPivotHalfWidthMm: number;
  /** Lower A-frame pivot vertical offset relative to rear axle CL (mm; conceptual default -78 mm). */
  lowerPivotOffsetZMm: number;
  /** Chapman strut inward inclination angle from vertical (degrees; conceptual default 9°). */
  strutInclinationDeg: number;
  /** Custom rear brake disc outer diameter for 13" wheel clearance (mm; conceptual default 240 mm). */
  rearDiscOdMm: number;
  /** Sierra 7" diff output flange-to-flange width (mm; conceptual default 310 mm, varies tripod vs Lobro). */
  diffFlangeWidthMm: number;
  /** Static rear wheel camber setting (degrees, negative = top inward; conceptual default -1.0°). */
  staticCamberDeg: number;
}
export type EscortRearTurretType = 'round-turrets' | 'square-turrets';
export type EscortArchFlareType =
  | 'standard-steel'
  | 'forest-13'
  | 'tarmac-1700'
  | 'tarmac-wide';
export type VehicleWheelDesign =
  | 'minilite'
  | 'rs-4spoke'
  | 'revolution-4spoke'
  | 'bbs-mesh';
export type EscortFrontBumperStyle = 'none' | 'satin-black' | 'chrome';
export type EscortRearSpoilerFinish = 'matte-black-rubber' | 'body-grp';
export type EscortHeadlampStyle = 'round' | 'square';
export type EscortMk2InnerWingHoleSpec = 'large-pre77' | 'small-post77';
export type EscortSpotlightConfig = 'quad' | 'pair-upper' | 'none';
export type EscortFrontSpoilerStyle = 'gr4-airdam' | 'mexico-lip' | 'none';
export type EscortRearLinkageType = '5-link-panhard' | '6-link-watts' | 'leaf-only';
export type EscortFrontLocateType = 'compression-strut' | 'double-width-arb';
export type EscortStrutBraceType = 'straight' | 'octagon';
export type DoorBarMountType = 'welded' | 'bolt-in';
export type EscortEnginePreset =
  | 'none'
  | 'ford-xflow-rocket'
  | 'ford-pinto-t9'
  | 'ford-bda-zf'
  | 'ford-yb-t5'
  | 'ford-zetec-t9'
  | 'ford-st170-t9'
  | 'ford-duratec-20-t9'
  | 'ford-duratec-nc6'
  | 'ford-ecoboost-10-i3'
  | 'ford-ecoboost-23-i4'
  | 'ford-millington-qbe60g'
  | 'rover-k18-t9'
  | 'rover-k19-vhpd-t9'
  | 'vauxhall-c20xe-t9'
  | 'vag-18t-t5'
  | 'vag-20t-ea888-t5'
  | 'gm-ls-60-t5';

export type EscortGearboxType =
  | 'matched-default'
  | 'type-e-rocket'
  | 'type-9-5spd'
  | 'bgh-type9-hd'
  | 'zf-s5-18-3'
  | 'mx5-nc-6spd'
  | 'borgwarner-t5'
  | 'quaife-qbe60g-6seq';

export type EscortPedalBoxType = 'floor-bias' | 'bulkhead-hanging';
export type EscortBrakeSystemType =
  | 'twin-bias-cylinders'
  | 'tandem-mc-no-servo'
  | 'vacuum-servo-tandem';

export type EscortExhaustRouteType =
  | 'over-axle-lh'
  | 'under-axle-lh'
  | 'side-exit-lh'
  | 'dual-over-axle'
  | 'none';

export type EscortExhaustMufflerType =
  | 'resonator-plus-rear'
  | 'rear-silencer-only'
  | 'twin-bullet-resonators'
  | 'straight-pipe';

export type EscortExhaustPlacementType =
  | 'boot-recess-lh'
  | 'transverse-rear'
  | 'mid-floor-shifted';

export type EscortExhaustFlexJointType =
  | 'none'
  | 'flexi-100mm'
  | 'flexi-150mm'
  | 'ball-and-socket';

export type EscortPropshaftSpecType =
  | 'one-piece-hd-steel'
  | 'one-piece-3in-steel'
  | 'one-piece-alloy'
  | 'two-piece-centre-bearing'
  | 'none';

export type EscortDrivelineAngleType =
  | 'matched-parallel'
  | 'anti-squat-nose-down'
  | 'zero-inline';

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

export type LocostEnginePreset =
  | 'ford-zetec-t9'
  | 'ford-duratec-he'
  | 'mazda-miata'
  | 'bike-hayabusa';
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
  escortRearSpring?: EscortRearSpringType;
  escortRearLinkage?: EscortRearLinkageType;
  escortIrsSpec?: Partial<EscortIrsSpec>;
  escortFrontLocate?: EscortFrontLocateType;
  escortStrutBrace?: EscortStrutBraceType;
  escortEnginePreset?: EscortEnginePreset;
  escortGearboxOption?: EscortGearboxType;
  escortPedalBox?: EscortPedalBoxType;
  escortBrakeSystem?: EscortBrakeSystemType;
  escortExhaustRoute?: EscortExhaustRouteType;
  escortExhaustMuffler?: EscortExhaustMufflerType;
  escortExhaustPlacement?: EscortExhaustPlacementType;
  escortExhaustFlexJoint?: EscortExhaustFlexJointType;
  escortPropshaftSpec?: EscortPropshaftSpecType;
  escortDrivelineAngle?: EscortDrivelineAngleType;
  escortRearTurret?: EscortRearTurretType;
  escortArchFlare?: EscortArchFlareType;
  escortWheelDesign?: VehicleWheelDesign;
  escortFrontBumpers?: EscortFrontBumperStyle;
  escortRearSpoilerFinish?: EscortRearSpoilerFinish;
  escortHeadlampStyle?: EscortHeadlampStyle;
  escortMk2InnerWingHoleSpec?: EscortMk2InnerWingHoleSpec;
  escortSpotlightConfig?: EscortSpotlightConfig;
  escortFrontSpoiler?: EscortFrontSpoilerStyle;
  escortRearBumper?: EscortFrontBumperStyle;
  doorBarMount?: DoorBarMountType;
  doorBarsInstalled?: boolean;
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

export interface SuggestedSolutionPatch {
  ruleStandard?: CageRuleStandard;
  applyRulebookTubeSpecs?: 'fia-appj' | 'msuk-ncr-2026' | 'scca';
  upgradeSecondaryToFia?: boolean;
  upgradePrimaryToMinSpec?: { minOdMm: number; minWallMm: number };
  upgradePrimaryMaterialToCds?: boolean;
  fixBendClr3D?: boolean;
  addMissingCageBracing?: 'diagonal' | 'door-bars' | 'harness' | 'fia-bracing';
  relocateHarnessToMainHoop?: boolean;
  increaseStockStickLengthToMm?: number;
  enableCopeMember?: { memberId: string; end: 'start' | 'end' };
  matchBranchOdToHostMm?: { memberId: string; targetOdMm: number };
  setWeldGapMm?: number;
  dimensionsMmPatch?: Partial<CageDimensions>;
  tuckEnvelopeNodes?: { zone: 'roof' | 'door' | 'rear'; deltaMm: number };
  raiseStrutBraceMm?: number;
  escortStrutBrace?: EscortStrutBraceType;
  escortRearSpring?: EscortRearSpringType;
  escortRearLinkage?: EscortRearLinkageType;
  escortEnginePreset?: EscortEnginePreset;
  escortGearboxOption?: EscortGearboxType;
  escortPedalBox?: EscortPedalBoxType;
  escortBrakeSystem?: EscortBrakeSystemType;
  escortExhaustRoute?: EscortExhaustRouteType;
  escortExhaustMuffler?: EscortExhaustMufflerType;
  escortExhaustPlacement?: EscortExhaustPlacementType;
  escortExhaustFlexJoint?: EscortExhaustFlexJointType;
  escortPropshaftSpec?: EscortPropshaftSpecType;
  escortDrivelineAngle?: EscortDrivelineAngleType;
  escortRearTurret?: EscortRearTurretType;
  escortArchFlare?: EscortArchFlareType;
}

export interface SuggestedSolutionAction {
  id: string;
  label: string;
  description: string;
  patch?: SuggestedSolutionPatch;
  openInJointNotcher?: boolean;
}

export interface CageStructuredWarning {
  message: string;
  suggestedSolution?: SuggestedSolutionAction;
}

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
  suggestedSolution?: SuggestedSolutionAction;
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
  suggestedSolution?: SuggestedSolutionAction;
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
  structuredWarnings?: CageStructuredWarning[];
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

export type ExtendedToolMakingId =
  | 'cartridge-c-frame'
  | 'belt-grinder-2x72'
  | 'press-brake-kit'
  | 'bead-roller-frame'
  | 'dimple-die-set'
  | 'slip-roll'
  | 'planishing-hammer'
  | 'rotary-draw-bender'
  | 'h-frame-press'
  | 'weld-positioner'
  | 'bench-lever-shear'
  | 'fixture-welding-table'
  | 'lathe-ball-turner'
  | 'axle-narrowing-jig'
  | 'louvre-press-frame'
  | 'chassis-datum-table'
  | 'universal-compact-bender'
  | 'engine-run-stand'
  | 'vehicle-rotisserie'
  | 'power-hacksaw'
  | 'mini-lathe'
  | 'mini-mill'
  | 'benchtop-vertical-mill'
  | 'fixed-bridge-cnc-mill'
  | 'tube-beader'
  | 'sheet-punch-crimper'
  | 'matched-bending-seamers'
  | 'panel-slappers-dollies'
  | 'cleco-edge-pliers'
  | 'fluting-shrinking-pliers'
  | 'tube-saddle-protractor'
  | 'connector-pin-tool'
  | 'cardboard-cad-template';

export type ToolMakingToolId =
  | 'shrinker-stretcher-jaws'
  | 'joggling-dies'
  | 'bead-forming-dies'
  | 'broaching-guide'
  | 't-slot-clamps'
  | 'sheet-metal-folder'
  | 'ring-roller'
  | 'english-wheel'
  | 'tube-notcher'
  | 'emergency-spanner-maker'
  | 'everyday-bench-jigs'
  | 'floor-tool-post'
  | 'drop-on-cnc-plasma'
  | ExtendedToolMakingId;

export type JawToolAction = 'shrink' | 'stretch' | 'paired-set';

export type JawFrameStandard =
  | 'lancaster-standard'
  | 'heavy-cast-48'
  | 'custom-cartridge';

export type JawFaceStyle =
  | 'serrated-steel'
  | 'smooth-radius'
  | 'polyurethane-95a';

export type JawMaterialId =
  | 'o1-tool-steel'
  | 'd2-tool-steel'
  | 'chromoly-4140'
  | 'bronze-sae660';

export type JoggleDieStyle = 'straight-lap' | 'curved-flange-walk';

export type BeadDieProfileType =
  | 'round-rib'
  | 'flat-top-hat'
  | 'edge-flute';

export type BroachType = 'square-hole' | 'keyway' | 'hex-hole';
export type SquarePilotMode = 'precision-full-flat' | 'commercial-relieved';
export type BroachWorkpieceAlloy =
  | 'mild-steel'
  | 'chromoly-4140'
  | 'stainless-304'
  | 'aluminum-6061'
  | 'brass-c360';

export type TSlotClampStyle =
  | 'swivel-toe-dog'
  | 'eccentric-cam-edge'
  | 'articulating-v-strap'
  | 'step-finger-wedge';

export type TSlotTableStandard =
  | 'din650-10mm'
  | 'din650-12mm-bport'
  | 'din650-14mm'
  | 'din650-16mm'
  | 'din650-18mm'
  | 'custom-tslot';

export type TSlotWorkpieceShape =
  | 'round-tube-bar'
  | 'tapered-wedge-casting'
  | 'irregular-bracket-flange'
  | 'stepped-plate';

export type TSlotWorkpieceAlloy =
  | 'mild-steel'
  | 'chromoly-4140'
  | 'aluminum-6061'
  | 'cast-iron'
  | 'stainless-304';

export type SheetFolderStyle = 'box-and-pan' | 'straight-leaf';
export type SheetFolderAlloy = 'mild-steel' | 'aluminum-5052' | 'stainless-304';
export type SheetFolderBraceType = 'angle-iron-truss' | 'tension-rod';

export type RingRollerProfileMode = 'flat-bar-rod' | 'square-tube' | 'round-tube';
export type RingRollerDriveType = 'chain-coupled' | 'gear-coupled';

export type EnglishWheelFrameType = 'benchtop-rhs' | 'floor-cframe';
export type TubeNotcherBearingType = 'sealed-6204-pair' | 'twin-needle-ball';

export type TubeNotcherClampStyle =
  | 'swing-bridge-vblock'
  | 'twin-ubolt-cradle'
  | 'dual-screw-yoke';

export interface ToolMakingInput {
  toolId: ToolMakingToolId;
  jawAction: JawToolAction;
  frameStandard: JawFrameStandard;
  faceStyle: JawFaceStyle;
  materialId: JawMaterialId;
  housingMaterialId: 'o1-tool-steel' | 'chromoly-4140' | 'd2-tool-steel';
  // Shared Cartridge Frame Envelope (in active unit: mm or in)
  cartridgeWidth: number; // Overall X width of housing/die block
  cartridgeDepth: number; // Front-to-back Y thickness of cartridge
  cartridgeHeight: number; // Stacked closed height of 1 cartridge pair (upper + lower)
  jawBiteWidth: number; // Active gripping X width
  jawBiteDepth: number; // Throat/bite engagement depth Y
  wedgeRampAngleDeg: number; // Slope angle from vertical (e.g. 26..30 deg)
  verticalStroke: number; // Press stroke per cycle (mm or in)
  targetSheetThickness: number; // Max sheet gauge intended (mm or in)
  partingGap: number; // Center resting gap between split jaw halves
  serrationPitch: number; // Tooth pitch along slide direction
  serrationDepth: number; // Tooth height
  drivePinDia: number; // Clevis / plunger retaining pin diameter
  springPocketDia: number; // Return spring bore diameter
  // Joggling Die specific geometry (uses same frame standard)
  joggleStyle: JoggleDieStyle;
  joggleOffsetDepth: number; // Step offset depth (typically 1.0..1.5x sheet thickness)
  joggleRampLength: number; // Transition ramp run across step
  joggleLapWidth: number; // Step shelf land width
  joggleEdgeRadius: number; // Corner blend radius on step shoulders
  // Bead Forming Die specific geometry (uses same frame standard)
  beadProfileType: BeadDieProfileType;
  beadWidth: number; // Male nose bead width
  beadDepth: number; // Female channel / punch draw depth
  beadCornerRadius: number; // Female shoulder / male crown blend radius
  beadLeadCrownRadius: number; // Front/back longitudinal entry crown for walking beads
  // Broaching Guide parameters
  broachType?: BroachType;
  broachFlatSize?: number; // Square or Hex A/F flat size
  squarePilotMode?: SquarePilotMode;
  broachPilotOverride?: number; // 0 = auto recommended drill
  broachBoreDia?: number; // Bore diameter for keyway
  broachKeyWidth?: number; // Keyway width b
  broachKeyDepth?: number; // Keyway depth t2 from bore crest
  broachBossLength?: number; // Part thickness / cut length
  broachHubOD?: number; // Outer hub/boss diameter for wall clearance check
  broachShimThickness?: number; // Standard shim step thickness per pass
  broachToothPitch?: number; // Broach tooth pitch
  broachRisePerTooth?: number; // Chip load per tooth
  broachWorkAlloy?: BroachWorkpieceAlloy;
  // T-Slot Awkward-Work Clamping parameters
  tslotClampStyle?: TSlotClampStyle;
  tslotTableStandard?: TSlotTableStandard;
  tslotWidthA?: number; // Table T-slot throat width a
  tslotPocketWidthB?: number; // Undercut T-pocket width b
  tslotLandHeightC?: number; // Upper shoulder land thickness c
  tslotTotalDepthH?: number; // Total table T-slot depth h
  tslotStudDia?: number; // Stud / cap bolt nominal diameter
  tslotReachArmA?: number; // Distance from bolt CL to clamping nose
  tslotHeelArmB?: number; // Distance from bolt CL to rear heel support
  tslotBodyLength?: number; // Overall clamp body length
  tslotBodyWidth?: number; // Clamp body width
  tslotWorkpieceHeight?: number; // Clamp step height above machine table
  tslotWorkpieceShape?: TSlotWorkpieceShape;
  tslotWorkpieceAlloy?: TSlotWorkpieceAlloy;
  tslotTorqueNm?: number; // Applied wrench torque on clamp nut/cam
  // Sheet Metal Folder / Box & Pan Brake parameters
  folderStyle?: SheetFolderStyle;
  folderBendWidth?: number;
  folderMaxThickness?: number;
  folderMaterialAlloy?: SheetFolderAlloy;
  folderBeamAngleSize?: number;
  folderTrussDepth?: number;
  folderHingePinDia?: number;
  folderHandleLength?: number;
  folderMinFingerWidth?: number;
  folderBraceType?: SheetFolderBraceType;
  folderBraceAngleSize?: number;
  // Manual 3-Roll Ring & Tube Roller parameters
  rollerProfileMode?: RingRollerProfileMode;
  rollerShaftDia?: number;
  rollerLowerSpan?: number;
  rollerRollOD?: number;
  rollerWorkWidth?: number;
  rollerWorkThickness?: number;
  rollerScrewDia?: number;
  rollerDriveType?: RingRollerDriveType;
  // English Wheel Planishing Frame parameters
  wheelFrameType?: EnglishWheelFrameType;
  wheelThroatDepth?: number;
  wheelThroatHeight?: number;
  wheelSpineSize?: number;
  wheelSpineWall?: number;
  wheelUpperDia?: number;
  wheelWidth?: number;
  wheelClampLoadKN?: number;
  wheelOptions?: EnglishWheelOptionId[];
  wheelActiveStation?: EnglishWheelActiveStation;
  wheelYokeIndexed90?: boolean;
  // Hole-Saw Tube Notcher parameters
  notcherMaxTubeOD?: number;
  notcherAngleDeg?: number;
  notcherCompoundEnabled?: boolean;
  notcherCompoundAngleDeg?: number;
  notcherSpindleDia?: number;
  notcherWallOffset?: number;
  notcherBearingType?: TubeNotcherBearingType;
  notcherClampStyle?: TubeNotcherClampStyle;
  // Extended Metalworking Machines & Tooling parameter store (active unit for length/mass params)
  extParams?: Record<string, number | string>;
  // Preserved per-tool extended parameter cache across tool switches
  extParamsByToolId?: Partial<Record<ToolMakingToolId, Record<string, number | string>>>;
}

export interface HeatTreatSpec {
  alloyName: string;
  targetHrc: string;
  preheatC: string;
  austenitizeC: string;
  quenchMedium: string;
  temperSchedule: string;
  distortionNote: string;
}

export interface ToolBillItem {
  itemNo: number;
  partName: string;
  qty: number;
  material: string;
  rawStockSize: string;
  finishedSize: string;
  toleranceSpec: string;
  notes: string;
}

export interface MachiningStepSpec {
  opNumber: string;
  operation: string;
  machine: string;
  workholding: string;
  datumAndTolerance: string;
  instruction: string;
}

export interface BroachPassStep {
  passNumber: number;
  label: string;
  shimAdded: number;
  cumulativeShim: number;
  cutDepthThisPass: number;
  cumulativeDepth: number;
  caliperCheckDim: number;
  passForceKN: number;
  passForceTons: number;
  shimStackLabel: string;
}

export interface BroachEngineeringSummary {
  broachType: BroachType;
  flatSize: number;
  diagonalSize: number;
  recommendedPilotDia: number;
  nearestMetricDrill: string;
  nearestFractionalDrill: string;
  cornerCutDepth: number;
  leadChamferDia: number;
  minHubWallAtCorner: number;
  chordSagittaDrop: number;
  caliperBoreToKeyRoof: number;
  activeTeethEngaged: number;
  totalPasses: number;
  recommendedBaseCutPerPass: number;
  peakArborForceKN: number;
  peakArborForceTons: number;
  bushingSizeLabel: string;
  passes: BroachPassStep[];
}

export interface TSlotClampEngineeringSummary {
  clampStyle: TSlotClampStyle;
  tableStandardLabel: string;
  slotThroatA: number;
  slotUndercutWidthB: number;
  slotLandHeightC: number;
  slotTotalDepthH: number;
  tnutNeckWidth: number;
  tnutWingWidth: number;
  tnutWingHeight: number;
  tnutTotalHeight: number;
  tnutLength: number;
  tnutShoulderClearance: number;
  studThreadLabel: string;
  minThreadEngagement: number;
  leverageRatio: number;
  studAxialTensionKN: number;
  noseClampForceKN: number;
  horizontalEdgeBiteKN: number;
  verticalPulldownForceKN: number;
  downwardToeAngleDeg: number;
  recommendedTighteningTorqueNm: number;
  recommendedTighteningTorqueFtLb: number;
  safeCuttingResistanceKN: number;
  safetyFactorVsCut: number;
  recommendedStepHeelHeight: number;
  antiLiftCheckNote: string;
  marProtectionNote: string;
}

export interface SheetFolderEngineeringSummary {
  folderStyle: SheetFolderStyle;
  bendWidth: number;
  maxSheetThickness: number;
  materialLabel: string;
  bedBeamSpec: string;
  leafBeamSpec: string;
  braceType: SheetFolderBraceType;
  braceSpec: string;
  fingerCount: number;
  minFingerWidth: number;
  fingerWidths: number[];
  fingerLayoutLabel: string;
  fingerClampingNote: string;
  setbackOffset: number;
  estimatedBendForceKN: number;
  leafCenterDeflection: number;
  untrussedDeflection: number;
  clampCenterDeflection: number;
  unbracedClampDeflection: number;
  handlePullForceN: number;
  hingePinShearSafety: number;
  maxBoxReturnDepth: number;
}

export interface RingRollerEngineeringSummary {
  profileMode: RingRollerProfileMode;
  shaftDia: number;
  lowerRollSpan: number;
  rollOD: number;
  minAchievableRingDia: number;
  pinchTravelRequired: number;
  pinchForceKN: number;
  shaftBendingSafety: number;
  crankTorqueNm: number;
  cheekPlateThickness: number;
  bearingSpec: string;
  sprocketSpec: string;
  recommendedPasses: number;
}

export type EnglishWheelOptionId =
  | 'rotatable-yokes-90'
  | 'removable-crank-fence'
  | 'urethane-soft-anvil'
  | 'tipping-flange-set'
  | 'step-joggle-dies'
  | 'hemming-rollers'
  | 'bead-swage-dies'
  | 'bodyline-creaser'
  | 'narrow-reverse-set'
  | 'flat-planish-anvil'
  | 'tucking-gather-wheel';

export type EnglishWheelActiveStation =
  | 'standard-crown'
  | 'urethane-soft'
  | 'tipping-flange'
  | 'step-joggle'
  | 'bead-swage'
  | 'narrow-reverse';

export interface EnglishWheelEngineeringSummary {
  frameType: EnglishWheelFrameType;
  throatDepth: number;
  throatHeight: number;
  spineSectionSpec: string;
  upperWheelDia: number;
  upperWheelWidth: number;
  lowerAnvilDia: number;
  anvilRadiiSetLabel: string;
  frameTipDeflection: number;
  deflectionRating: string;
  jackScrewSpec: string;
  upperBearingSpec: string;
  recommendedSheetMax: string;
  enabledOptions: EnglishWheelOptionId[];
  enabledOptionLabels: string[];
  activeStation: EnglishWheelActiveStation;
  activeStationLabel: string;
  yokeIndexed90: boolean;
  totalWheelCount: number;
  auxiliaryMassKg: number;
}

export interface TubeNotcherEngineeringSummary {
  maxTubeOD: number;
  cutAngleDeg: number;
  compoundEnabled: boolean;
  compoundAngleDeg: number;
  effectiveCompoundAngleDeg: number;
  spindleDia: number;
  bearingSpec: string;
  housingBlockSpec: string;
  basePlateSpec: string;
  clampMountSpec: string;
  clampStyle: TubeNotcherClampStyle;
  clampStyleLabel: string;
  clampForceKN: number;
  clampSafetyFactor: number;
  clampClearanceToSaw: number;
  clampFabNote: string;
  recommendedHoleSawRpmSteel: number;
  recommendedHoleSawRpmAlu: number;
  spindleOverhang: number;
  notchLengthAlongAxis: number;
  vClampCapacityLabel: string;
}

export interface ExtendedToolKpiCard {
  label: string;
  value: string;
  subtext: string;
  accent?: 'blue' | 'slate' | 'emerald' | 'amber';
}

export interface ExtendedToolSpecRow {
  label: string;
  value: string;
  highlight?: 'blue' | 'emerald' | 'amber' | 'slate';
}

export interface ExtendedMachineSummary {
  toolId: ExtendedToolMakingId;
  title: string;
  shortTitle: string;
  subtitle: string;
  viewportTitle: string;
  viewportSubMeta: string;
  exportSummary: string;
  slug: string;
  diagramTitle: string;
  diagramSubtitle: string;
  specCardTitle: string;
  shopNote: string;
  kpis: [
    ExtendedToolKpiCard,
    ExtendedToolKpiCard,
    ExtendedToolKpiCard,
    ExtendedToolKpiCard
  ];
  specs: ExtendedToolSpecRow[];
  metrics: Record<string, number | string>;
}

export interface ToolMakingResult {
  toolId: ToolMakingToolId;
  cartridgeCount: number; // 1 for single die/jaw set, 2 for paired-set
  totalSlidingBlocks: number; // 4 per jaw cartridge, 0 for solid dies
  housingBlockWidth: number;
  housingBlockHeight: number;
  housingBlockDepth: number;
  jawHalfWidth: number;
  jawHalfHeight: number;
  jawHalfDepth: number;
  wedgeRampRun: number;
  wedgeRampRise: number;
  wedgeSlopeRatio: number;
  mechanicalAdvantage: number;
  horizontalSlidePerStroke: number;
  recommendedRamForceKN: number;
  recommendedRamForceTons: number;
  effectiveJawClampKN: number;
  serrationToothCountPerHalf: number;
  springWireDia: number;
  springFreeLength: number;
  springSolidLength: number;
  springCompressionTravel: number;
  springBindClearance: number;
  slidingFitClearance: string;
  pinFitSpec: string;
  // Joggle Die computed parameters
  joggleHorizontalClearance: number; // Gap between upper & lower step shoulders (T + relief)
  joggleTransitionAngleDeg: number; // Effective step transition angle
  joggleArcAllowance: number; // Material draw delta across step
  // Bead Forming Die computed parameters
  beadFemaleWidth: number; // Male width + 2*(T + clearance)
  beadFemaleDepth: number; // Bead depth + bottom relief
  beadDrawStrainPct: number; // Sheet elongation % across bead profile
  beadGuidePinDia: number; // Alignment guide dowel dia
  // Broaching computed summary
  broachSummary?: BroachEngineeringSummary;
  // T-Slot Workholding Clamp computed summary
  tslotSummary?: TSlotClampEngineeringSummary;
  // Shop Fabrication Tooling computed summaries
  sheetFolderSummary?: SheetFolderEngineeringSummary;
  ringRollerSummary?: RingRollerEngineeringSummary;
  englishWheelSummary?: EnglishWheelEngineeringSummary;
  tubeNotcherSummary?: TubeNotcherEngineeringSummary;
  extendedSummary?: ExtendedMachineSummary;
  totalFinishedMassKg: number;
  totalRawStockMassKg: number;
  heatTreatJaw: HeatTreatSpec;
  heatTreatHousing: HeatTreatSpec;
  bom: ToolBillItem[];
  machiningOps: MachiningStepSpec[];
  warnings: string[];
}

export type WeldProcess = 'mig' | 'tig';

export type WeldBaseMaterialId =
  | 'mild-steel'
  | 'chromoly-4130'
  | 'stainless-304'
  | 'aluminum-6061'
  | 'sheet-bronze-braze';

export type WeldWireRodAlloyId =
  | 'er70s-6'
  | 'er70s-2'
  | 'er80s-d2'
  | 'er308l'
  | 'er316l'
  | 'er4043'
  | 'er5356'
  | 'ercusi-a';

export type WeldFillerDiaMm = 0.6 | 0.8 | 0.9 | 1.0 | 1.2 | 1.6 | 2.4 | 3.2;

export type WeldTungstenDiaMm = 1.0 | 1.6 | 2.4 | 3.2;

export type WeldJointType =
  | 'butt'
  | 'fillet-t'
  | 'lap'
  | 'outside-corner'
  | 'tube-cope';

export type WeldPosition =
  | 'flat-1g'
  | 'horizontal-2f'
  | 'vertical-up-3f'
  | 'overhead-4f';

export type MigTransferMode = 'auto' | 'short-circuit' | 'spray' | 'pulse';

export type TigPulseMode =
  | 'off'
  | 'manual-pedal'
  | 'low-freq-pulse'
  | 'high-freq-pulse';

export interface WeldingBaseMaterialSpec {
  id: WeldBaseMaterialId;
  label: string;
  shortLabel: string;
  typicalSpecs: string;
  recommendedFillers: WeldWireRodAlloyId[];
  defaultFiller: WeldWireRodAlloyId;
  migGasMix: string;
  migSprayGasMix: string;
  tigGasMix: string;
  polarityTig: 'DCEN' | 'AC';
  postFlowFactor: number;
  preheatNote: string;
}

export interface WeldingFillerSpec {
  id: WeldWireRodAlloyId;
  awsClass: string;
  label: string;
  compatibleMaterials: WeldBaseMaterialId[];
  tensileMPa: number;
  migDensityFactor: number;
  tigNote: string;
  migNote: string;
}

export interface WeldingInput {
  process: WeldProcess;
  baseMaterial: WeldBaseMaterialId;
  fillerAlloy: WeldWireRodAlloyId;
  thicknessMm: number;
  autoFillerSize: boolean;
  fillerSizeMm: WeldFillerDiaMm;
  tungstenDiaMm: WeldTungstenDiaMm;
  jointType: WeldJointType;
  position: WeldPosition;
  migTransferMode: MigTransferMode;
  tigPulseMode: TigPulseMode;
  cupOrNozzleSize: number;
  useGasLens: boolean;
  draftyShop: boolean;
}

export interface WeldingResult {
  process: WeldProcess;
  materialSpec: WeldingBaseMaterialSpec;
  fillerSpec: WeldingFillerSpec;
  effectiveFillerMm: WeldFillerDiaMm;
  fillerImperialLabel: string;
  effectiveTungstenMm: WeldTungstenDiaMm;
  tungstenImperialLabel: string;
  tungstenTypeLabel: string;
  tungstenColorBand: string;
  tungstenPrepNote: string;
  ampsMin: number;
  ampsMax: number;
  ampsTarget: number;
  migVoltsMin: number;
  migVoltsMax: number;
  migVoltsTarget: number;
  wireFeedMpmMin: number;
  wireFeedMpmMax: number;
  wireFeedMpmTarget: number;
  wireFeedIpmMin: number;
  wireFeedIpmMax: number;
  wireFeedIpmTarget: number;
  activeTransferMode: 'Short-Circuit' | 'Spray' | 'Synergic Pulse' | 'MIG Brazing';
  migDriveRoll: string;
  migInductanceLabel: string;
  migStickoutMm: number;
  migStickoutIn: number;
  polarityLabel: string;
  tigAcBalanceEnPct: number | null;
  tigAcFreqHz: number | null;
  tigPulseSpec: string;
  tigMaxStickoutMm: number;
  shieldingGasMix: string;
  gasFlowLpmMin: number;
  gasFlowLpmMax: number;
  gasFlowLpmTarget: number;
  gasFlowCfhMin: number;
  gasFlowCfhMax: number;
  gasFlowCfhTarget: number;
  preFlowSec: number;
  postFlowSec: number;
  cupNozzleLabel: string;
  travelSpeedMmMin: number;
  heatInputNote: string;
  setupNotes: string[];
  warnings: string[];
}

export interface WeldReferenceRow {
  id: string;
  thicknessMm: number;
  thicknessInLabel: string;
  gaugeLabel: string;
  typicalApp: string;
  fillerMm: WeldFillerDiaMm;
  fillerInLabel: string;
  tungstenMm: WeldTungstenDiaMm;
  tungstenInLabel: string;
  ampsMin: number;
  ampsMax: number;
  migVoltsMin: number;
  migVoltsMax: number;
  wireFeedMpmMin: number;
  wireFeedMpmMax: number;
  wireFeedIpmMin: number;
  wireFeedIpmMax: number;
  transferOrPolarity: string;
  gasMix: string;
  gasFlowLpm: number;
  gasFlowCfh: number;
  preFlowSec: number;
  postFlowSec: number;
}

export type DrillMaterialId =
  | 'mild-steel'
  | 'chromoly-4130'
  | 'stainless-304'
  | 'cast-iron'
  | 'aluminum-6061'
  | 'brass-bronze'
  | 'titanium-gr5'
  | 'plastics-acrylic';

export type DrillBitType =
  | 'twist-hss'
  | 'cobalt-m35'
  | 'tin-coated'
  | 'solid-carbide'
  | 'step-drill'
  | 'hole-saw'
  | 'annular-rotacut'
  | 'spade-countersink';

export type DrillMachineType =
  | 'bench-drill-press'
  | 'knee-mill'
  | 'hand-drill'
  | 'cnc-machining-center';

export type DrillCoolantType =
  | 'auto'
  | 'cutting-oil'
  | 'flood-mist'
  | 'kerosene-wd40'
  | 'dry';

export interface DrillMaterialSpec {
  id: DrillMaterialId;
  label: string;
  shortLabel: string;
  baseSfmHss: number; // Surface feet/min for standard HSS twist drill
  vcMinMMin: number;
  vcMaxMMin: number;
  feedMultiplier: number;
  pointAngleDeg: number;
  recommendedCoolant: Exclude<DrillCoolantType, 'auto'>;
  coolantNote: string;
  chipNote: string;
}

export interface DrillBitSpec {
  id: DrillBitType;
  label: string;
  shortLabel: string;
  sfmMultiplier: number;
  feedMultiplier: number;
  maxRecommendedRpm: number;
  notes: string;
}

export interface DrillSpeedInput {
  materialId: DrillMaterialId;
  bitType: DrillBitType;
  machineType: DrillMachineType;
  drillDiaMm: number; // Active bit diameter in mm
  holeDepthMm: number; // Plate/boss thickness or hole depth in mm
  coolantMode: DrillCoolantType;
  machineMinRpm: number;
  machineMaxRpm: number;
  activeMode?: 'speeds-feeds' | 'sharpening-jig' | 'chain-drilling' | 'thread-repair' | 'chain-indexing';
  sharpening?: import('../utils/drillSharpeningMath').DrillSharpeningInput;
  chainDrilling?: import('../utils/chainDrillingMath').ChainDrillingInput;
}

export interface DrillSpeedResult {
  materialSpec: DrillMaterialSpec;
  bitSpec: DrillBitSpec;
  effectiveSfm: number;
  effectiveVcMMin: number;
  idealRpm: number;
  safeRpmMin: number;
  safeRpmMax: number;
  recommendedRpm: number;
  nearestPulleyRpm: number;
  pulleyStepIndex: number; // 1..12
  pulleyLadderRpms: number[];
  feedPerRevMm: number;
  feedPerRevIn: number;
  feedRateMmMin: number;
  feedRateIpm: number;
  aspectRatioLD: number;
  peckRequired: boolean;
  initialPeckMm: number;
  subsequentPeckMm: number;
  pilotRecommended: boolean;
  pilotDiaMm: number;
  pilotDiaLabel: string;
  effectiveCoolantLabel: string;
  pointAngleLabel: string;
  estTorqueNm: number;
  estThrustN: number;
  warnings: string[];
  shopTips: string[];
}

export interface DrillReferenceRow {
  id: string;
  diaMm: number;
  imperialLabel: string;
  tapOrClearanceNote: string;
  sfm: number;
  vcMMin: number;
  idealRpm: number;
  pulleyRpm: number;
  feedPerRevMm: number;
  feedRateMmMin: number;
  pilotMm: number | null;
}

export type WireCircuitId =
  | 'vr-crank-cam'
  | 'hall-crank-cam'
  | 'knock-sensor'
  | 'can-bus'
  | 'wideband-o2'
  | 'analog-5v-sensor'
  | 'egt-thermocouple'
  | 'dbw-throttle'
  | 'injectors-coils'
  | 'fuel-pump-fan'
  | 'lighting-pdm'
  | 'starter-alternator';

export type WireInsulationStandard =
  | 'auto'
  | 'm22759-32-tefzel'
  | 'm27500-shielded'
  | 'txl-sae'
  | 'gxl-sae'
  | 'flry-din'
  | 'sgx-battery';

export type WireEnvironmentZone =
  | 'engine-bay'
  | 'exhaust-turbo'
  | 'cockpit-dash'
  | 'underbody-chassis';

export type WireShieldType =
  | 'none'
  | 'twisted-unshielded'
  | 'twisted-foil-braid'
  | 'twisted-double-braid'
  | 'thermocouple-shielded';

export interface WireGaugeSpec {
  id: string;
  awgLabel: string;
  metricMm2: number;
  actualAreaMm2: number;
  stranding: string;
  nominalOdMm: number;
  baseAmpacity105C: number;
  baseAmpacity150C: number;
  massGramsPerM: number;
  deutschContact: string;
}

export interface WireCircuitSpec {
  id: WireCircuitId;
  category: 'sensor-signal' | 'actuator-efi' | 'power-chassis';
  label: string;
  shortLabel: string;
  defaultVoltageV: number;
  defaultCurrentA: number;
  maxVoltageDropPct: number;
  conductorCount: number;
  shieldType: WireShieldType;
  shieldLabel: string;
  groundingRule: string;
  recommendedStandard: Exclude<WireInsulationStandard, 'auto'>;
  minAreaMm2: number;
  signalNature: string;
  sleeveRecommendation: string;
  routingRule: string;
  pinoutSummary: string;
}

export interface WireSpecInput {
  circuitId: WireCircuitId;
  systemVoltageV: number;
  loadCurrentA: number;
  oneWayLengthM: number;
  includeGroundReturnInCalc: boolean;
  maxVoltageDropPct: number;
  insulationStandard: WireInsulationStandard;
  environmentZone: WireEnvironmentZone;
  bundleWireCount: number; // Number of current-carrying wires in same loom
}

export interface WireSpecResult {
  circuitSpec: WireCircuitSpec;
  recommendedGauge: WireGaugeSpec;
  nextSizeUpGauge: WireGaugeSpec | null;
  governingConstraint: 'Voltage Drop' | 'Thermal Ampacity' | 'Sensor Mechanical Floor';
  effectiveStandardLabel: string;
  effectiveTempRatingC: number;
  ambientTempC: number;
  effectiveAmpacityA: number;
  bundleDeratingFactor: number;
  requiredAreaVdropMm2: number;
  loopLengthM: number;
  actualVoltageDropV: number;
  actualVoltageDropPct: number;
  voltageAtLoadV: number;
  powerLossW: number;
  recommendedFuseA: number;
  shieldRequirementLabel: string;
  shieldTerminationRule: string;
  conductorLayoutLabel: string;
  sleeveSpec: string;
  connectorFamily: string;
  harnessWeightGrams: number;
  warnings: string[];
  shopNotes: string[];
}

export interface WireGaugeMatrixRow {
  gauge: WireGaugeSpec;
  deratedAmpacityA: number;
  voltageDropV: number;
  voltageDropPct: number;
  maxLengthForDropM: number;
  isRecommended: boolean;
  passesCurrentAndDrop: boolean;
}

export type SuspensionFrontArch = 'macpherson-strut' | 'double-wishbone';

export type SuspensionRearArch =
  | '4-link-coilover'
  | 'leaf-spring'
  | 'slipper-leaf'
  | 'leaf-plus-tramp-bars'
  | 'irs-wishbone';

export type SuspensionLateralLocate = 'panhard-rod' | 'watts-linkage' | 'leaf-shackle' | 'wishbone-irs';

export interface SuspensionAnalysisInput {
  presetName: string;
  // Vehicle Mass & Dynamics
  wheelbaseMm: number;
  cgHeightMm: number;
  vehicleMassKg: number;
  frontWeightPct: number;
  tireRadiusMm: number;
  driveType: 'rwd' | 'fwd' | 'awd';
  accelG: number;
  brakeDecelG: number;
  frontBrakeBiasPct: number;
  // Front Geometry (mm relative to front hub center & ground)
  frontArch: SuspensionFrontArch;
  frontLcaLengthMm: number; // Inner pivot to ball joint
  frontLcaInnerZMm: number; // Inner LCA pivot height above ground
  frontLcaOuterZMm: number; // Ball joint height above ground
  frontUpperMountYOffsetMm: number; // Top mount/UCA pivot Y inward from ball joint
  frontUpperMountZMm: number; // Top strut mount or UCA inner Z
  frontUcaLengthMm: number; // Used in double wishbone mode
  frontRackInnerZMm: number; // Steering rack inner tie rod height
  frontRackInnerYOffsetMm: number; // Inward from ball joint X/Y plane
  frontTieRodOuterZMm: number; // Outer tie-rod steering arm height
  frontTieRodLengthMm: number; // Tie-rod length (0 = auto-matched to neutral)
  frontSteeringArmMm: number; // Arm radius from kingpin to tie-rod end for deg calc
  frontAntiDiveAngleDeg: number; // Side-view brake anti-dive caster/LCA incline angle
  frontWheelRateNmm: number; // Effective wheel rate N/mm per corner
  // Rear Geometry (mm relative to rear axle center = x:0, ground = z:0)
  rearArch: SuspensionRearArch;
  rearLateralLocate: SuspensionLateralLocate;
  rearPanhardLengthMm: number; // Lateral panhard rod length
  rearUpperLinkLengthMm: number; // Axle to chassis length
  rearUpperAxleZMm: number; // Above ground
  rearUpperChassisZMm: number; // Above ground
  rearLowerLinkLengthMm: number;
  rearLowerAxleZMm: number;
  rearLowerChassisZMm: number;
  rearWheelRateNmm: number; // Effective wheel rate N/mm per corner
  // Travel, Damper & Binding Envelope
  bumpTravelMm: number;
  droopTravelMm: number;
  testTravelMm: number; // Interactive sweep position (-droop .. +bump)
  damperStrokeMm: number; // Physical shock shaft stroke
  motionRatio: number; // Damper travel / wheel travel (0.6..1.0)
  coilFreeLengthMm: number;
  coilSolidLengthMm: number;
  springPreloadMm: number;
  jointMaxAngleDeg: number; // Ball joint / Heim articulation limit
}

export interface SuspensionTravelPoint {
  wheelTravelMm: number; // Negative = droop, Positive = bump
  bumpSteerDeg: number; // Positive = toe-in, Negative = toe-out
  bumpSteerMmPerM: number;
  camberChangeDeg: number; // Negative = more negative camber in bump
  frontRollCenterZMm: number;
  rearPinionAngleDeltaDeg: number;
  panhardLateralShiftMm: number;
  jointAngleDeg: number;
  shockRemainingStrokeMm: number;
  coilBindClearanceMm: number;
  bindingRisk: boolean;
}

export interface SuspensionAnalysisResult {
  // Bump Steer & Front Kinematics
  bumpSteerSlopeDegPer25Mm: number;
  bumpSteerRangeDeg: number;
  maxBumpSteerDeg: number;
  camberGainDegPer25Mm: number;
  staticFrontRollCenterZMm: number;
  effectiveTieRodLengthMm: number;
  idealTieRodInnerZMm: number;
  tieRodHeightErrorMm: number;
  frontAntiDivePct: number;
  // Rear Anti-Squat, Squat/Rise & Braking
  svicXFromRearAxleMm: number | null;
  svicZMm: number | null;
  antiSquatPct: number;
  antiSquatBehaviorLabel: 'Squats Under Power' | 'Neutral (<5% Pitch)' | 'Anti-Squat Lift (Separates Tire)';
  longitudinalTransferKg: number;
  brakeTransferKg: number;
  rearAccelPitchMm: number; // Negative = squat, Positive = rise/separation
  frontAccelPitchMm: number; // Positive = nose rise
  frontBrakeDiveMm: number; // Negative = dive
  rearBrakeLiftMm: number; // Positive = rear lift
  // Axle Tramp & Link Binding
  trampRiskScore: number; // 0..100 (lower is better)
  trampRiskLabel: 'Low (Controlled)' | 'Moderate' | 'High (Wheel Hop Risk)';
  pinionWindupDeg: number;
  pinionTravelSwingDeg: number;
  maxLinkBindConflictMm: number;
  maxPanhardScrubMm: number;
  maxJointAngleDeg: number;
  jointArticulationMarginDeg: number;
  // Travel & Coil/Damper Envelope
  totalWheelTravelMm: number;
  requiredDamperStrokeMm: number;
  damperStrokeMarginMm: number;
  coilBindMarginMm: number;
  safeUsableBumpMm: number;
  safeUsableDroopMm: number;
  travelBindWarning: boolean;
  // Full Sweep Curve + Active Test Point
  sweep: SuspensionTravelPoint[];
  activePoint: SuspensionTravelPoint;
  warnings: string[];
  setupRecommendations: string[];
}

export interface EngineeringAssumptionRow {
  parameter: string;
  symbol: string;
  value: string;
  siUnit: string;
  standard: string;
  source: 'verified' | 'assumed' | 'constant';
  note?: string;
}
