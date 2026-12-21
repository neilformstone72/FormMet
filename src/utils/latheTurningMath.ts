import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type LathePartType = 'brake-bell' | 'wheel-spacer' | 'spigot-ring';

export type LatheMaterialId =
  | 'he30-6082t6'
  | 'alu-7075t6'
  | 'alu-2014t6'
  | 'alu-6061t6'
  | 'mild-steel-en3b'
  | 'en24t-4340'
  | 'brass-cz121'
  | 'delrin-pom';

export type LatheToolingId =
  | 'carbide-alu-polished'
  | 'carbide-coated-steel'
  | 'hss-ground';

export type LatheMachinePresetId =
  | 'harrison-m300'
  | 'colchester-bantam-2000'
  | 'harrison-m250'
  | 'warco-gh1236'
  | 'warco-wm280vf'
  | 'custom-lathe';

export type LatheCoolantMode = 'flood-mist' | 'dry-air';

export interface LatheMaterialSpec {
  id: LatheMaterialId;
  name: string;
  shortName: string;
  family: 'aluminum' | 'steel' | 'brass' | 'polymer';
  kcNmm2: number; // Specific cutting force Kc (N/mm²)
  densityGcm3: number;
  thermalAlphaPerC: number; // Coefficient of linear thermal expansion (/°C)
  vcCarbideMin: number; // m/min
  vcCarbideMax: number; // m/min
  vcHssMin: number; // m/min
  vcHssMax: number; // m/min
  roughFeedMmRev: number;
  finishFeedMmRev: number;
  roughDocMm: number;
  finishDocMm: number;
  maxServiceTempC?: number;
  shopNote: string;
}

export interface LatheToolingSpec {
  id: LatheToolingId;
  name: string;
  shortName: string;
  insertCode: string;
  defaultNoseRadiusMm: number;
  isHss: boolean;
  isCoatedSteelGrade: boolean;
  rakeNote: string;
}

export interface LatheMachineSpec {
  id: LatheMachinePresetId;
  name: string;
  shortName: string;
  swingOverBedMm: number;
  swingOverCrossSlideMm: number;
  swingInGapMm: number; // 0 if no removable gap
  motorKw: number;
  minRpm: number;
  maxRpm: number;
  spindleNose: string;
  drivetrainEff: number;
  weightNote: string;
}

export interface LatheTurningInput {
  partType: LathePartType;
  materialId: LatheMaterialId;
  toolingId: LatheToolingId;
  machineId: LatheMachinePresetId;
  coolant: LatheCoolantMode;

  // Part Geometry (stored in mm internally)
  outerDiaMm: number; // Bell flange OD, spacer OD, or spigot ring OD
  barrelDiaMm: number; // Top-hat barrel OD (brake bell only)
  hubBoreMm: number; // Rear hub centre bore / spigot ID
  wheelSpigotDiaMm: number; // Front stepped wheel spigot OD (bell & spacer)
  overallHeightMm: number; // Total part height / axial thickness
  hatFlangeThickMm: number; // Hub mounting face thickness (bell) or spigot lip height (spacer)
  rotorFlangeThickMm: number; // Outer rotor mounting flange thickness (bell)
  rearBevelMm: number; // Rear hub-taper / fillet relief chamfer (45°)
  rotorPcdMm: number; // Outer rotor/bobbin PCD (brake bell)
  rotorTempDeltaC: number; // Peak cast-iron rotor temperature rise ΔT (°C)

  // Cutting Parameters
  targetVcMMin: number; // Target surface speed Vc (m/min)
  roughDocMm: number; // Roughing radial depth of cut ap (mm)
  roughFeedMmRev: number; // Roughing feed f (mm/rev)
  finishDocMm: number; // Finishing depth of cut ap (mm)
  finishFeedMmRev: number; // Finishing feed f (mm/rev)
  noseRadiusMm: number; // Insert / tool nose radius r_ε (mm)

  // Custom / Editable Lathe Machine Envelope
  swingOverBedMm: number;
  swingOverCrossSlideMm: number;
  swingInGapMm: number;
  motorKw: number;
  minRpm: number;
  maxRpm: number;
}

export interface LathePresetDef {
  id: string;
  label: string;
  partType: LathePartType;
  summary: string;
  patch: Partial<LatheTurningInput>;
}

export interface LatheOperationRow {
  id: string;
  operation: string;
  diameterMm: number;
  targetVcMMin: number;
  idealRpm: number;
  recommendedRpm: number;
  achievedVcMMin: number;
  docMm: number;
  feedMmRev: number;
  feedRateMmMin: number;
  tangentialForceN: number;
  spindleTorqueNm: number;
  netPowerW: number;
  motorPowerW: number;
  motorLoadPct: number;
  mrrCm3Min: number;
  estRaUm: number;
  rpmClamped: 'ok' | 'low-limit' | 'high-limit';
  notes: string;
}

export interface FacingSweepPoint {
  zone: string;
  diameterMm: number;
  vcAtFixedRpmMMin: number;
  idealRpmAtDia: number;
}

export interface LatheSetupStep {
  op: string;
  title: string;
  workholding: string;
  targetTolerance: string;
  instruction: string;
}

export interface LatheTurningResult {
  material: LatheMaterialSpec;
  tooling: LatheToolingSpec;
  machine: LatheMachineSpec;

  // Primary Roughing & Finishing Metrics (at Outer Diameter)
  roughOp: LatheOperationRow;
  finishOp: LatheOperationRow;
  facingOp: LatheOperationRow;
  boringOp: LatheOperationRow;
  operations: LatheOperationRow[];

  // Constant-RPM Manual Facing Analysis (OD -> Hub Bore)
  facingFixedRpm: number;
  facingMidShiftDiaMm: number;
  facingStage2Rpm: number;
  facingPassTimeMin: number;
  facingSweepPoints: FacingSweepPoint[];

  // Surface Finish & Roughness (Kinematic Brammertz)
  roughRaUm: number;
  roughRtUm: number;
  finishRaUm: number;
  finishRtUm: number;
  finishMeetsMatingSpec: boolean; // ≤ 1.6 µm Ra

  // Lathe Clearance & Workholding Audit
  approxOutsideJawSwingMm: number;
  clearanceStatus:
    | 'clears-cross-slide'
    | 'front-of-cross-slide-faceplate'
    | 'requires-gap-bed'
    | 'exceeds-swing';
  clearanceHeadline: string;
  workholdingAdvice: string;

  // Part-Specific Geometry, Mass, Fit & Thermal Audits
  rawBilletOdMm: number;
  rawBilletLengthMm: number;
  rawBilletMassKg: number;
  finishedMassKg: number;
  swarfMassKg: number;
  barrelFreeHeightMm: number; // Brake bell barrel wall height
  radialWallThickMm: number; // Spigot ring radial wall OR spacer spigot lip wall
  odFitTargetText: string;
  idFitTargetText: string;
  runoutTargetTirMm: number;

  // Brake Bell Differential Thermal Expansion (Iron Rotor vs. Bell)
  ironRadialGrowthMm: number;
  bellRadialGrowthMm: number;
  netRadialFloatNeededMm: number;
  coningRiskLevel: 'low' | 'moderate' | 'high';

  // Setup Sequence, Warnings & Live Verifiable Equations
  setupSteps: LatheSetupStep[];
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export const LATHE_MATERIALS: Record<LatheMaterialId, LatheMaterialSpec> = {
  'he30-6082t6': {
    id: 'he30-6082t6',
    name: 'HE30 / EN AW-6082-T6 Structural Aluminium',
    shortName: 'HE30 / 6082-T6',
    family: 'aluminum',
    kcNmm2: 800,
    densityGcm3: 2.70,
    thermalAlphaPerC: 23.4e-6,
    vcCarbideMin: 160,
    vcCarbideMax: 320,
    vcHssMin: 60,
    vcHssMax: 110,
    roughFeedMmRev: 0.16,
    finishFeedMmRev: 0.08,
    roughDocMm: 1.5,
    finishDocMm: 0.25,
    maxServiceTempC: 150,
    shopNote:
      'UK motorsport staple for brake bells & spacers. Use sharp uncoated polished positive-rake inserts (CCGT/DCGT) + mist/flood coolant to stop built-up edge.',
  },
  'alu-7075t6': {
    id: 'alu-7075t6',
    name: '7075-T6 Aerospace Aluminium',
    shortName: '7075-T6',
    family: 'aluminum',
    kcNmm2: 900,
    densityGcm3: 2.81,
    thermalAlphaPerC: 23.6e-6,
    vcCarbideMin: 140,
    vcCarbideMax: 280,
    vcHssMin: 50,
    vcHssMax: 95,
    roughFeedMmRev: 0.15,
    finishFeedMmRev: 0.07,
    roughDocMm: 1.5,
    finishDocMm: 0.25,
    maxServiceTempC: 125,
    shopNote:
      'Machines crisply with short chips & high cold yield (~500 MPa), but starts over-aging rapidly above ~125–150 °C on low-offset/hot brake bells.',
  },
  'alu-2014t6': {
    id: 'alu-2014t6',
    name: '2014-T6 (HE15) High-Temp Brake Bell Aluminium',
    shortName: '2014-T6 / HE15',
    family: 'aluminum',
    kcNmm2: 880,
    densityGcm3: 2.80,
    thermalAlphaPerC: 23.0e-6,
    vcCarbideMin: 140,
    vcCarbideMax: 260,
    vcHssMin: 50,
    vcHssMax: 90,
    roughFeedMmRev: 0.15,
    finishFeedMmRev: 0.07,
    roughDocMm: 1.5,
    finishDocMm: 0.25,
    maxServiceTempC: 190,
    shopNote:
      'Preferred by AP Racing / motorsport bell makers when thermal soak exceeds 150 °C; retains elevated-temperature yield far better than 7075-T6.',
  },
  'alu-6061t6': {
    id: 'alu-6061t6',
    name: '6061-T6 Machining Aluminium',
    shortName: '6061-T6',
    family: 'aluminum',
    kcNmm2: 750,
    densityGcm3: 2.70,
    thermalAlphaPerC: 23.6e-6,
    vcCarbideMin: 180,
    vcCarbideMax: 340,
    vcHssMin: 65,
    vcHssMax: 120,
    roughFeedMmRev: 0.16,
    finishFeedMmRev: 0.08,
    roughDocMm: 1.5,
    finishDocMm: 0.25,
    maxServiceTempC: 150,
    shopNote:
      'Slightly gummier than 7075-T6; requires high-positive polished rake and WD-40 / soluble coolant for mirror mating faces.',
  },
  'mild-steel-en3b': {
    id: 'mild-steel-en3b',
    name: 'Mild Steel EN3B / 1018 (Bright Bar)',
    shortName: 'EN3B Mild Steel',
    family: 'steel',
    kcNmm2: 2100,
    densityGcm3: 7.85,
    thermalAlphaPerC: 11.7e-6,
    vcCarbideMin: 110,
    vcCarbideMax: 190,
    vcHssMin: 25,
    vcHssMax: 38,
    roughFeedMmRev: 0.15,
    finishFeedMmRev: 0.07,
    roughDocMm: 1.0,
    finishDocMm: 0.2,
    shopNote:
      'High cutting force (Kc = 2,100 N/mm²). Use coated carbide (CNMG/CCMT) with chipbreaker at steady feed so chips break cleanly.',
  },
  'en24t-4340': {
    id: 'en24t-4340',
    name: 'EN24T / 4140 High-Tensile Alloy Steel',
    shortName: 'EN24T / 4140',
    family: 'steel',
    kcNmm2: 2500,
    densityGcm3: 7.85,
    thermalAlphaPerC: 11.5e-6,
    vcCarbideMin: 85,
    vcCarbideMax: 150,
    vcHssMin: 16,
    vcHssMax: 26,
    roughFeedMmRev: 0.12,
    finishFeedMmRev: 0.06,
    roughDocMm: 0.8,
    finishDocMm: 0.18,
    shopNote:
      'Used for heavy steel hubs, driveshaft flanges & captive hub adaptors. Demands rigid geared headstock + flood cutting oil.',
  },
  'brass-cz121': {
    id: 'brass-cz121',
    name: 'Free-Machining Brass CZ121 / C360',
    shortName: 'Brass CZ121',
    family: 'brass',
    kcNmm2: 650,
    densityGcm3: 8.47,
    thermalAlphaPerC: 20.5e-6,
    vcCarbideMin: 140,
    vcCarbideMax: 250,
    vcHssMin: 55,
    vcHssMax: 95,
    roughFeedMmRev: 0.14,
    finishFeedMmRev: 0.06,
    roughDocMm: 1.2,
    finishDocMm: 0.2,
    shopNote:
      'Use ZERO top-rake (or slightly negative honed edge) so the tool cannot grab and pull into thin spigot rings.',
  },
  'delrin-pom': {
    id: 'delrin-pom',
    name: 'Delrin / Acetal Homopolymer (POM)',
    shortName: 'Delrin / POM',
    family: 'polymer',
    kcNmm2: 280,
    densityGcm3: 1.41,
    thermalAlphaPerC: 110e-6,
    vcCarbideMin: 180,
    vcCarbideMax: 350,
    vcHssMin: 90,
    vcHssMax: 160,
    roughFeedMmRev: 0.18,
    finishFeedMmRev: 0.08,
    roughDocMm: 1.5,
    finishDocMm: 0.25,
    maxServiceTempC: 90,
    shopNote:
      'Ideal for road-car hub-centric spigot rings (zero galvanic corrosion against alloy wheels); DO NOT use on track cars where hub temps exceed 90 °C.',
  },
};

export const LATHE_TOOLING: Record<LatheToolingId, LatheToolingSpec> = {
  'carbide-alu-polished': {
    id: 'carbide-alu-polished',
    name: 'Uncoated Polished Positive Carbide (CCGT / DCGT / VCGT)',
    shortName: 'Alu Polished Carbide',
    insertCode: 'CCGT 09T304-AK / DCGT 11T304-AK',
    defaultNoseRadiusMm: 0.4,
    isHss: false,
    isCoatedSteelGrade: false,
    rakeNote: 'Razor-sharp ground positive rake prevents aluminium built-up edge (BUE) and cuts with minimal radial deflection.',
  },
  'carbide-coated-steel': {
    id: 'carbide-coated-steel',
    name: 'Coated Indexable Carbide (CCMT / DCMT / CNMG)',
    shortName: 'Coated Steel Carbide',
    insertCode: 'CCMT 09T304-PM / CNMG 120404',
    defaultNoseRadiusMm: 0.4,
    isHss: false,
    isCoatedSteelGrade: true,
    rakeNote: 'Honed TiN/TiAlN edge for EN3B/EN24T steels — avoid on aluminium as honed coatings smear and tear soft alloys.',
  },
  'hss-ground': {
    id: 'hss-ground',
    name: 'Hand-Ground HSS (M2 / Cobalt M42 Tool Bit)',
    shortName: 'Ground HSS (M2/M42)',
    insertCode: '10–12 mm Square HSS Blank',
    defaultNoseRadiusMm: 0.4,
    isHss: true,
    isCoatedSteelGrade: false,
    rakeNote: 'Lower surface speed but extremely sharp custom rake/clearance; excels on low-RPM manual lathes & thin-wall rings.',
  },
};

export const LATHE_MACHINES: Record<LatheMachinePresetId, LatheMachineSpec> = {
  'harrison-m300': {
    id: 'harrison-m300',
    name: 'Harrison M300 (330 mm Bed · 480 mm Gap · 2.2 kW)',
    shortName: 'Harrison M300',
    swingOverBedMm: 330,
    swingOverCrossSlideMm: 210,
    swingInGapMm: 480,
    motorKw: 2.2,
    minRpm: 40,
    maxRpm: 2500,
    spindleNose: 'D1-4 Camlock',
    drivetrainEff: 0.78,
    weightNote: '583–790 kg · 16 A single-phase via 2.2 kW VFD (Delta 230 V)',
  },
  'colchester-bantam-2000': {
    id: 'colchester-bantam-2000',
    name: 'Colchester Bantam 2000 (330 mm Bed · 460 mm Gap · 1.5 kW)',
    shortName: 'Colchester Bantam 2000',
    swingOverBedMm: 330,
    swingOverCrossSlideMm: 178,
    swingInGapMm: 460,
    motorKw: 1.5,
    minRpm: 40,
    maxRpm: 2000,
    spindleNose: 'D1-3 Camlock',
    drivetrainEff: 0.78,
    weightNote: '445–500 kg · 13 A / 16 A single-phase via VFD',
  },
  'harrison-m250': {
    id: 'harrison-m250',
    name: 'Harrison M250 (280 mm Bed · 419 mm Gap · 1.1 kW)',
    shortName: 'Harrison M250',
    swingOverBedMm: 280,
    swingOverCrossSlideMm: 178,
    swingInGapMm: 419,
    motorKw: 1.1,
    minRpm: 40,
    maxRpm: 2000,
    spindleNose: 'D1-3 Camlock',
    drivetrainEff: 0.78,
    weightNote: '356–460 kg · Native 230 V 1-ph or VFD',
  },
  'warco-gh1236': {
    id: 'warco-gh1236',
    name: 'Warco GH1236 (300 mm Bed · Gap Bed · 1.5 kW)',
    shortName: 'Warco GH1236',
    swingOverBedMm: 300,
    swingOverCrossSlideMm: 178,
    swingInGapMm: 430,
    motorKw: 1.5,
    minRpm: 70,
    maxRpm: 2000,
    spindleNose: 'D1-4 Camlock',
    drivetrainEff: 0.76,
    weightNote: '~400–500 kg · Native 230 V single-phase geared head',
  },
  'warco-wm280vf': {
    id: 'warco-wm280vf',
    name: 'Warco WM280V-F (280 mm Bed · No Gap · 1.5 kW)',
    shortName: 'Warco WM280V-F',
    swingOverBedMm: 280,
    swingOverCrossSlideMm: 165,
    swingInGapMm: 0,
    motorKw: 1.5,
    minRpm: 50,
    maxRpm: 2000,
    spindleNose: 'MT4 / Flange',
    drivetrainEff: 0.74,
    weightNote: '~210 kg benchtop · Faceplate required for Ø240–250 mm bells',
  },
  'custom-lathe': {
    id: 'custom-lathe',
    name: 'Custom Shop Lathe (User Dimensions)',
    shortName: 'Custom Lathe',
    swingOverBedMm: 300,
    swingOverCrossSlideMm: 175,
    swingInGapMm: 420,
    motorKw: 1.5,
    minRpm: 50,
    maxRpm: 2000,
    spindleNose: 'User Spindle',
    drivetrainEff: 0.76,
    weightNote: 'Enter your own swing, gap & motor kW below',
  },
};

export const LATHE_PART_PRESETS: LathePresetDef[] = [
  {
    id: 'bell-he30-220',
    label: 'Slip-Over Brake Bell · Ø220 mm HE30',
    partType: 'brake-bell',
    summary: 'Classic 2-piece motorsport top-hat bell in HE30 (6082-T6) with stepped wheel spigot & rear hub relief bevel.',
    patch: {
      partType: 'brake-bell',
      materialId: 'he30-6082t6',
      toolingId: 'carbide-alu-polished',
      outerDiaMm: 220,
      barrelDiaMm: 152,
      hubBoreMm: 63.4,
      wheelSpigotDiaMm: 63.4,
      overallHeightMm: 46,
      hatFlangeThickMm: 8,
      rotorFlangeThickMm: 8,
      rearBevelMm: 3.0,
      rotorPcdMm: 192,
      rotorTempDeltaC: 400,
      targetVcMMin: 210,
      roughDocMm: 1.5,
      roughFeedMmRev: 0.16,
      finishDocMm: 0.25,
      finishFeedMmRev: 0.08,
      noseRadiusMm: 0.4,
    },
  },
  {
    id: 'bell-250-7075',
    label: 'Large Ø250 mm Bell · 7075-T6',
    partType: 'brake-bell',
    summary: 'Heavy-duty Ø250 mm brake bell for 355–380 mm floating rotors; checks full Ø250 mm torque & faceplate swing.',
    patch: {
      partType: 'brake-bell',
      materialId: 'alu-7075t6',
      toolingId: 'carbide-alu-polished',
      outerDiaMm: 250,
      barrelDiaMm: 172,
      hubBoreMm: 68.0,
      wheelSpigotDiaMm: 73.1,
      overallHeightMm: 52,
      hatFlangeThickMm: 9,
      rotorFlangeThickMm: 9,
      rearBevelMm: 3.5,
      rotorPcdMm: 216,
      rotorTempDeltaC: 450,
      targetVcMMin: 200,
      roughDocMm: 1.5,
      roughFeedMmRev: 0.15,
      finishDocMm: 0.25,
      finishFeedMmRev: 0.07,
      noseRadiusMm: 0.4,
    },
  },
  {
    id: 'bell-rover-accord-slipover',
    label: 'Rover 600 / Accord Slip-Over Bell · Ø205 mm',
    partType: 'brake-bell',
    summary: 'Captive-hub to slip-over-hub conversion bell with rear hub-taper relief bevel, Group 4 stud clearance & deep barrel.',
    patch: {
      partType: 'brake-bell',
      materialId: 'alu-2014t6',
      toolingId: 'carbide-alu-polished',
      outerDiaMm: 205,
      barrelDiaMm: 146,
      hubBoreMm: 64.1,
      wheelSpigotDiaMm: 64.1,
      overallHeightMm: 44,
      hatFlangeThickMm: 8,
      rotorFlangeThickMm: 8,
      rearBevelMm: 4.0,
      rotorPcdMm: 178,
      rotorTempDeltaC: 420,
      targetVcMMin: 195,
      roughDocMm: 1.5,
      roughFeedMmRev: 0.15,
      finishDocMm: 0.25,
      finishFeedMmRev: 0.07,
      noseRadiusMm: 0.4,
    },
  },
  {
    id: 'spacer-15mm-hubcentric',
    label: '15 mm Hub-Centric Wheel Spacer · HE30',
    partType: 'wheel-spacer',
    summary: '15 mm slip-on spacer with integral 10 mm stepped wheel spigot lip & rear hub fillet chamfer.',
    patch: {
      partType: 'wheel-spacer',
      materialId: 'he30-6082t6',
      toolingId: 'carbide-alu-polished',
      outerDiaMm: 150,
      barrelDiaMm: 150,
      hubBoreMm: 63.4,
      wheelSpigotDiaMm: 63.4,
      overallHeightMm: 15,
      hatFlangeThickMm: 10, // used as spigot lip projection height
      rotorFlangeThickMm: 15,
      rearBevelMm: 3.0,
      rotorPcdMm: 108,
      rotorTempDeltaC: 100,
      targetVcMMin: 220,
      roughDocMm: 1.5,
      roughFeedMmRev: 0.16,
      finishDocMm: 0.25,
      finishFeedMmRev: 0.08,
      noseRadiusMm: 0.4,
    },
  },
  {
    id: 'spacer-25mm-7075',
    label: '25 mm Bolt-On Motorsport Spacer · 7075-T6',
    partType: 'wheel-spacer',
    summary: '25 mm wide-track spacer in 7075-T6 with stepped spigot conversion (64.1 → 73.1 mm).',
    patch: {
      partType: 'wheel-spacer',
      materialId: 'alu-7075t6',
      toolingId: 'carbide-alu-polished',
      outerDiaMm: 162,
      barrelDiaMm: 162,
      hubBoreMm: 64.1,
      wheelSpigotDiaMm: 73.1,
      overallHeightMm: 25,
      hatFlangeThickMm: 11,
      rotorFlangeThickMm: 25,
      rearBevelMm: 3.5,
      rotorPcdMm: 114.3,
      rotorTempDeltaC: 100,
      targetVcMMin: 210,
      roughDocMm: 1.5,
      roughFeedMmRev: 0.15,
      finishDocMm: 0.25,
      finishFeedMmRev: 0.07,
      noseRadiusMm: 0.4,
    },
  },
  {
    id: 'spigot-731-634-he30',
    label: 'Spigot Ring 73.1 → 63.4 mm · HE30 Alu',
    partType: 'spigot-ring',
    summary: 'Aftermarket alloy wheel to Ford hub centering ring with exact slip-fit target & hub chamfer.',
    patch: {
      partType: 'spigot-ring',
      materialId: 'he30-6082t6',
      toolingId: 'carbide-alu-polished',
      outerDiaMm: 73.1,
      barrelDiaMm: 73.1,
      hubBoreMm: 63.4,
      wheelSpigotDiaMm: 73.1,
      overallHeightMm: 10,
      hatFlangeThickMm: 10,
      rotorFlangeThickMm: 10,
      rearBevelMm: 2.0,
      rotorPcdMm: 108,
      rotorTempDeltaC: 90,
      targetVcMMin: 200,
      roughDocMm: 1.0,
      roughFeedMmRev: 0.12,
      finishDocMm: 0.2,
      finishFeedMmRev: 0.06,
      noseRadiusMm: 0.4,
    },
  },
  {
    id: 'spigot-726-571-delrin',
    label: 'Spigot Ring 72.6 → 57.1 mm · Delrin',
    partType: 'spigot-ring',
    summary: 'Corrosion-free road-car Delrin/POM centering ring with thin-wall distortion check.',
    patch: {
      partType: 'spigot-ring',
      materialId: 'delrin-pom',
      toolingId: 'carbide-alu-polished',
      outerDiaMm: 72.6,
      barrelDiaMm: 72.6,
      hubBoreMm: 57.1,
      wheelSpigotDiaMm: 72.6,
      overallHeightMm: 10,
      hatFlangeThickMm: 10,
      rotorFlangeThickMm: 10,
      rearBevelMm: 2.0,
      rotorPcdMm: 112,
      rotorTempDeltaC: 70,
      targetVcMMin: 240,
      roughDocMm: 1.5,
      roughFeedMmRev: 0.15,
      finishDocMm: 0.25,
      finishFeedMmRev: 0.07,
      noseRadiusMm: 0.4,
    },
  },
];

export function createDefaultLatheTurningInput(): LatheTurningInput {
  const m = LATHE_MACHINES['harrison-m300'];
  const p = LATHE_PART_PRESETS[0].patch;
  return {
    partType: p.partType ?? 'brake-bell',
    materialId: p.materialId ?? 'he30-6082t6',
    toolingId: p.toolingId ?? 'carbide-alu-polished',
    machineId: m.id,
    coolant: 'flood-mist',
    outerDiaMm: p.outerDiaMm ?? 220,
    barrelDiaMm: p.barrelDiaMm ?? 152,
    hubBoreMm: p.hubBoreMm ?? 63.4,
    wheelSpigotDiaMm: p.wheelSpigotDiaMm ?? 63.4,
    overallHeightMm: p.overallHeightMm ?? 46,
    hatFlangeThickMm: p.hatFlangeThickMm ?? 8,
    rotorFlangeThickMm: p.rotorFlangeThickMm ?? 8,
    rearBevelMm: p.rearBevelMm ?? 3.0,
    rotorPcdMm: p.rotorPcdMm ?? 192,
    rotorTempDeltaC: p.rotorTempDeltaC ?? 400,
    targetVcMMin: p.targetVcMMin ?? 210,
    roughDocMm: p.roughDocMm ?? 1.5,
    roughFeedMmRev: p.roughFeedMmRev ?? 0.16,
    finishDocMm: p.finishDocMm ?? 0.25,
    finishFeedMmRev: p.finishFeedMmRev ?? 0.08,
    noseRadiusMm: p.noseRadiusMm ?? 0.4,
    swingOverBedMm: m.swingOverBedMm,
    swingOverCrossSlideMm: m.swingOverCrossSlideMm,
    swingInGapMm: m.swingInGapMm,
    motorKw: m.motorKw,
    minRpm: m.minRpm,
    maxRpm: m.maxRpm,
  };
}

export function applyLatheMachinePreset(
  current: LatheTurningInput,
  machineId: LatheMachinePresetId
): LatheTurningInput {
  const spec = LATHE_MACHINES[machineId];
  return {
    ...current,
    machineId,
    swingOverBedMm: spec.swingOverBedMm,
    swingOverCrossSlideMm: spec.swingOverCrossSlideMm,
    swingInGapMm: spec.swingInGapMm,
    motorKw: spec.motorKw,
    minRpm: spec.minRpm,
    maxRpm: spec.maxRpm,
  };
}

export function recommendedVcForCombo(
  materialId: LatheMaterialId,
  toolingId: LatheToolingId,
  coolant: LatheCoolantMode
): number {
  const mat = LATHE_MATERIALS[materialId];
  const tool = LATHE_TOOLING[toolingId];
  const baseMid = tool.isHss
    ? (mat.vcHssMin + mat.vcHssMax) * 0.5
    : (mat.vcCarbideMin + mat.vcCarbideMax) * 0.5;
  const coolantFactor = coolant === 'dry-air' ? 0.8 : 1.0;
  return Math.round(baseMid * coolantFactor);
}

/**
 * Exact kinematic Brammertz roughness for turning:
 *   Rt = f^2 / (8 * r_e) * 1000 (µm)
 *   Ra ≈ f^2 / (32 * r_e) * 1000 (µm)
 */
export function calcKinematicRoughnessUm(
  feedMmRev: number,
  noseRadiusMm: number
): { rtUm: number; raUm: number } {
  const r = Math.max(0.05, noseRadiusMm);
  const f = Math.max(0.01, feedMmRev);
  const rtUm = ((f * f) / (8 * r)) * 1000;
  const raUm = ((f * f) / (32 * r)) * 1000;
  return {
    rtUm: Number(rtUm.toFixed(2)),
    raUm: Number(raUm.toFixed(2)),
  };
}

export function calculateLatheTurning(
  input: LatheTurningInput,
  unit: UnitSystem = 'mm'
): LatheTurningResult {
  const material = LATHE_MATERIALS[input.materialId];
  const tooling = LATHE_TOOLING[input.toolingId];
  const baseMachine = LATHE_MACHINES[input.machineId];

  const swingBed = Math.max(120, input.swingOverBedMm);
  const swingCross = Math.max(60, Math.min(swingBed - 20, input.swingOverCrossSlideMm));
  const swingGap = Math.max(0, input.swingInGapMm);
  const motorKw = Math.max(0.25, input.motorKw);
  const minRpm = Math.max(20, input.minRpm);
  const maxRpm = Math.max(minRpm + 50, input.maxRpm);
  const eff = baseMachine.drivetrainEff;

  const outerDia = Math.max(20, input.outerDiaMm);
  const hubBore = Math.max(10, Math.min(outerDia - 3, input.hubBoreMm));
  const barrelDia =
    input.partType === 'brake-bell'
      ? Math.max(hubBore + 14, Math.min(outerDia - 16, input.barrelDiaMm))
      : outerDia;
  const wheelSpigotDia =
    input.partType === 'spigot-ring'
      ? outerDia
      : Math.max(hubBore, Math.min(barrelDia - 6, input.wheelSpigotDiaMm));
  const overallH = Math.max(4, input.overallHeightMm);
  const hatThick = Math.max(3, Math.min(overallH, input.hatFlangeThickMm));
  const rotorThick = Math.max(4, Math.min(overallH, input.rotorFlangeThickMm));
  const rearBevel = Math.max(0, Math.min(10, input.rearBevelMm));
  const rotorPcd = Math.max(barrelDia + 8, Math.min(outerDia - 10, input.rotorPcdMm));
  const noseR = Math.max(0.1, input.noseRadiusMm);

  const targetVc = Math.max(10, input.targetVcMMin);
  const roughDoc = Math.max(0.1, input.roughDocMm);
  const roughFeed = Math.max(0.02, input.roughFeedMmRev);
  const finishDoc = Math.max(0.05, input.finishDocMm);
  const finishFeed = Math.max(0.02, input.finishFeedMmRev);

  const buildOp = (
    id: string,
    operation: string,
    diaMm: number,
    opVcTarget: number,
    docMm: number,
    feedMmRev: number,
    notes: string
  ): LatheOperationRow => {
    const safeDia = Math.max(8, diaMm);
    const idealRpm = (1000 * opVcTarget) / (Math.PI * safeDia);
    let recommendedRpm = Math.round(idealRpm);
    let rpmClamped: 'ok' | 'low-limit' | 'high-limit' = 'ok';
    if (recommendedRpm < minRpm) {
      recommendedRpm = Math.round(minRpm);
      rpmClamped = 'low-limit';
    } else if (recommendedRpm > maxRpm) {
      recommendedRpm = Math.round(maxRpm);
      rpmClamped = 'high-limit';
    }
    const achievedVc = (Math.PI * safeDia * recommendedRpm) / 1000;
    const chipAreaMm2 = docMm * feedMmRev;
    const tangentialForceN = material.kcNmm2 * chipAreaMm2;
    const radiusM = safeDia / 2000;
    const spindleTorqueNm = tangentialForceN * radiusM;
    const netPowerW = (tangentialForceN * achievedVc) / 60;
    const motorPowerW = netPowerW / eff;
    const motorLoadPct = (motorPowerW / (motorKw * 1000)) * 100;
    // MRR (cm³/min) = Vc (m/min) * ap (mm) * f (mm/rev)
    // Derivation: (Vc * 1000 mm/min) * ap * f = Vc*ap*f*1000 mm³/min = Vc*ap*f cm³/min
    const mrrCm3Min = achievedVc * docMm * feedMmRev;
    const { raUm } = calcKinematicRoughnessUm(feedMmRev, noseR);

    return {
      id,
      operation,
      diameterMm: Number(safeDia.toFixed(2)),
      targetVcMMin: Number(opVcTarget.toFixed(1)),
      idealRpm: Math.round(idealRpm),
      recommendedRpm,
      achievedVcMMin: Number(achievedVc.toFixed(1)),
      docMm: Number(docMm.toFixed(2)),
      feedMmRev: Number(feedMmRev.toFixed(3)),
      feedRateMmMin: Number((recommendedRpm * feedMmRev).toFixed(1)),
      tangentialForceN: Number(tangentialForceN.toFixed(1)),
      spindleTorqueNm: Number(spindleTorqueNm.toFixed(2)),
      netPowerW: Number(netPowerW.toFixed(1)),
      motorPowerW: Number(motorPowerW.toFixed(1)),
      motorLoadPct: Number(motorLoadPct.toFixed(1)),
      mrrCm3Min: Number(mrrCm3Min.toFixed(1)),
      estRaUm: raUm,
      rpmClamped,
      notes,
    };
  };

  // Core Operations
  const roughOp = buildOp(
    'od-rough',
    `OD Roughing (Ø${outerDia.toFixed(1)} mm)`,
    outerDia,
    targetVc * 0.9,
    roughDoc,
    roughFeed,
    'Steady positive feed to curl chips cleanly; keep tool overhang ≤ 1.5× shank height'
  );

  const finishOp = buildOp(
    'od-finish',
    `OD & Flange Finish (Ø${outerDia.toFixed(1)} mm)`,
    outerDia,
    targetVc * 1.1,
    finishDoc,
    finishFeed,
    'Light finishing pass for mating flatness & concentricity; avoid dwelling at end of cut'
  );

  const facingOp = buildOp(
    'face-pass',
    `Facing Sweep (Ø${outerDia.toFixed(1)} → Ø${hubBore.toFixed(1)} mm)`,
    outerDia,
    targetVc,
    Math.min(roughDoc, 1.0),
    Math.min(roughFeed, 0.12),
    'Set RPM from outer diameter; lock carriage gib screw on bed before cross-feeding inward'
  );

  const boringOp = buildOp(
    'id-bore',
    `Centre Hub Bore (Ø${hubBore.toFixed(1)} mm)`,
    hubBore,
    targetVc * 0.85,
    Math.min(roughDoc * 0.65, 0.8),
    finishFeed,
    'Take spring pass at finish depth to remove boring-bar deflection & hit +0.03/+0.08 mm spigot fit'
  );

  const operations: LatheOperationRow[] = [roughOp, finishOp, facingOp, boringOp];

  if (input.partType === 'brake-bell') {
    operations.push(
      buildOp(
        'barrel-step',
        `Top-Hat Barrel Turn (Ø${barrelDia.toFixed(1)} mm)`,
        barrelDia,
        targetVc,
        roughDoc,
        roughFeed,
        'Leave generous 2–3 mm internal & external root fillets where barrel meets flanges (zero sharp stress risers)'
      )
    );
  }

  if (input.partType === 'brake-bell' || input.partType === 'wheel-spacer') {
    operations.push(
      buildOp(
        'spigot-step',
        `Front Wheel Spigot Step (Ø${wheelSpigotDia.toFixed(1)} mm)`,
        wheelSpigotDia,
        targetVc * 1.05,
        finishDoc,
        finishFeed,
        'Finish in SAME setup as hub face to guarantee ≤ 0.02 mm concentricity; target -0.03/-0.08 mm slip fit'
      )
    );
  }

  if (rearBevel > 0) {
    operations.push(
      buildOp(
        'rear-bevel',
        `Rear Hub-Taper Relief Bevel (${rearBevel.toFixed(1)}×45°)`,
        hubBore + rearBevel * 2,
        targetVc * 0.65,
        0.5,
        finishFeed,
        'Clear hub root fillet/taper completely so the bell/spacer seats dead-flat without rocking'
      )
    );
  }

  // Constant-RPM Manual Facing Analysis (OD -> Hub Bore)
  const facingFixedRpm = facingOp.recommendedRpm;
  const facingMidDia = (outerDia + hubBore) * 0.5;
  const facingStage2Dia = Math.max(hubBore + 10, outerDia * 0.55);
  const facingStage2Ideal = (1000 * targetVc) / (Math.PI * facingStage2Dia);
  const facingStage2Rpm = Math.round(
    Math.max(minRpm, Math.min(maxRpm, facingStage2Ideal))
  );
  const facingRadialDistMm = Math.max(1, (outerDia - hubBore) * 0.5);
  const facingPassTimeMin = Number(
    (facingRadialDistMm / (facingFixedRpm * facingOp.feedMmRev)).toFixed(2)
  );

  const facingSweepPoints: FacingSweepPoint[] = [
    {
      zone: 'Outer Rim (Start)',
      diameterMm: Number(outerDia.toFixed(1)),
      vcAtFixedRpmMMin: Number(((Math.PI * outerDia * facingFixedRpm) / 1000).toFixed(1)),
      idealRpmAtDia: Math.round((1000 * targetVc) / (Math.PI * outerDia)),
    },
    {
      zone: 'Mid-Radius',
      diameterMm: Number(facingMidDia.toFixed(1)),
      vcAtFixedRpmMMin: Number(((Math.PI * facingMidDia * facingFixedRpm) / 1000).toFixed(1)),
      idealRpmAtDia: Math.round((1000 * targetVc) / (Math.PI * facingMidDia)),
    },
    {
      zone: 'Hub Bore (End)',
      diameterMm: Number(hubBore.toFixed(1)),
      vcAtFixedRpmMMin: Number(((Math.PI * hubBore * facingFixedRpm) / 1000).toFixed(1)),
      idealRpmAtDia: Math.round((1000 * targetVc) / (Math.PI * hubBore)),
    },
  ];

  // Kinematic Roughness (Brammertz)
  const roughSurf = calcKinematicRoughnessUm(roughFeed, noseR);
  const finishSurf = calcKinematicRoughnessUm(finishFeed, noseR);
  const finishMeetsMatingSpec = finishSurf.raUm <= 1.6;

  // Lathe Clearance & Workholding Audit
  // Outside reversed chuck jaws typically add ~40 mm to total jaw-tip swing (conservatively ~20 mm per side)
  const approxOutsideJawSwingMm = Number((outerDia + 40).toFixed(1));
  let clearanceStatus: LatheTurningResult['clearanceStatus'];
  let clearanceHeadline: string;
  let workholdingAdvice: string;

  if (outerDia <= swingCross - 6) {
    clearanceStatus = 'clears-cross-slide';
    clearanceHeadline = `Clears Over Cross-Slide (${outerDia.toFixed(0)} mm ≤ ${swingCross} mm)`;
    workholdingAdvice =
      input.partType === 'spigot-ring'
        ? 'Turn OD & ID from solid bar stock with minimal chuck overhang, then part off (avoids crushing a thin ring in hard jaws).'
        : 'Full clearance over cross-slide. 3-jaw soft jaws or 4-jaw independent chuck works cleanly.';
  } else if (outerDia <= swingBed - 10) {
    clearanceStatus = 'front-of-cross-slide-faceplate';
    clearanceHeadline = `Front of Cross-Slide Only (${outerDia.toFixed(0)} mm > ${swingCross} mm cross-slide)`;
    workholdingAdvice =
      approxOutsideJawSwingMm > swingBed - 6
        ? `Reversed outside chuck jaws (~Ø${approxOutsideJawSwingMm.toFixed(0)} mm) will foul the ${swingBed} mm bed! Bolt blank to a faceplate via hub holes, grip a smaller central hub boss, or remove the gap piece${swingGap > 0 ? ` (${swingGap} mm gap)` : ''}.`
        : `Keep carriage on the tailstock side of the bell/spacer while facing & boring; verify outside jaw tips clear the bedways by hand before power-on.`;
  } else if (swingGap > 0 && outerDia <= swingGap - 16) {
    clearanceStatus = 'requires-gap-bed';
    clearanceHeadline = `Requires Removable Gap Bed (${outerDia.toFixed(0)} mm in ${swingGap} mm gap)`;
    workholdingAdvice = `Remove the bed gap bridge, bolt the billet directly to a faceplate on the ${baseMachine.spindleNose} spindle, and position the saddle immediately right of the gap.`;
  } else {
    clearanceStatus = 'exceeds-swing';
    clearanceHeadline = `Exceeds Lathe Swing! (Ø${outerDia.toFixed(0)} mm > ${Math.max(swingBed, swingGap)} mm max)`;
    workholdingAdvice = `Part OD cannot physically swing on this lathe. Step up to a 300–330 mm swing / gap-bed machine (e.g., Harrison M300, Colchester Bantam 2000, or Warco GH1236).`;
  }

  // Billet Sizing, Volume & Exact Mass Breakdown (ρ in kg/mm³ = densityGcm3 * 1e-6)
  const rhoKgMm3 = material.densityGcm3 * 1e-6;
  const rawBilletOdMm = Math.ceil((outerDia + 5) / 5) * 5;
  const rawBilletLengthMm = Math.ceil(
    overallH + (input.partType === 'wheel-spacer' ? hatThick : 0) + 12
  );
  const rawVolMm3 = Math.PI * Math.pow(rawBilletOdMm * 0.5, 2) * rawBilletLengthMm;

  let finishedVolMm3 = 0;
  let barrelFreeHeightMm = 0;
  let radialWallThickMm = 0;

  if (input.partType === 'brake-bell') {
    const barrelId = Math.max(hubBore + 10, barrelDia - 16);
    barrelFreeHeightMm = Math.max(0, overallH - hatThick - rotorThick);
    // Outer rotor flange annulus
    const rotorFlangeVol =
      Math.PI * (Math.pow(outerDia * 0.5, 2) - Math.pow(barrelId * 0.5, 2)) * rotorThick;
    // Cylindrical top-hat barrel
    const barrelVol =
      Math.PI * (Math.pow(barrelDia * 0.5, 2) - Math.pow(barrelId * 0.5, 2)) * barrelFreeHeightMm;
    // Hub mounting face plate
    const hatVol =
      Math.PI * (Math.pow(barrelDia * 0.5, 2) - Math.pow(hubBore * 0.5, 2)) * hatThick;
    // Front wheel spigot lip (~10 mm tall, 3.5 mm wall)
    const spigotLipVol =
      Math.PI * (Math.pow(wheelSpigotDia * 0.5, 2) - Math.pow(Math.max(hubBore * 0.5 - 3, wheelSpigotDia * 0.5 - 3.5), 2)) * 10;
    finishedVolMm3 = Math.max(1000, rotorFlangeVol + barrelVol + hatVol + spigotLipVol);
    radialWallThickMm = Number(((barrelDia - barrelId) * 0.5).toFixed(1));
  } else if (input.partType === 'wheel-spacer') {
    const mainDiscVol =
      Math.PI * (Math.pow(outerDia * 0.5, 2) - Math.pow(hubBore * 0.5, 2)) * overallH;
    const spigotLipH = hatThick;
    const spigotId = Math.max(hubBore - 8, wheelSpigotDia - 8);
    const spigotLipVol =
      Math.PI * (Math.pow(wheelSpigotDia * 0.5, 2) - Math.pow(spigotId * 0.5, 2)) * spigotLipH;
    finishedVolMm3 = Math.max(1000, mainDiscVol + spigotLipVol);
    // Critical web/wall overlap if front spigot OD matches rear hub bore ID
    radialWallThickMm = Number(((wheelSpigotDia - hubBore) * 0.5).toFixed(2));
  } else {
    // Spigot Ring
    finishedVolMm3 =
      Math.PI * (Math.pow(outerDia * 0.5, 2) - Math.pow(hubBore * 0.5, 2)) * overallH;
    radialWallThickMm = Number(((outerDia - hubBore) * 0.5).toFixed(2));
  }

  const rawBilletMassKg = Number((rawVolMm3 * rhoKgMm3).toFixed(2));
  const finishedMassKg = Number((Math.min(rawVolMm3, finishedVolMm3) * rhoKgMm3).toFixed(2));
  const swarfMassKg = Number(Math.max(0, rawBilletMassKg - finishedMassKg).toFixed(2));

  // ISO Tolerance & Fit Targets
  const odFitTargetText =
    input.partType === 'spigot-ring'
      ? `Ø${(outerDia - 0.05).toFixed(2)} mm (+0.02 / -0.03) — snug slip fit into Ø${outerDia.toFixed(1)} wheel bore`
      : input.partType === 'wheel-spacer'
        ? `Spigot Ø${(wheelSpigotDia - 0.05).toFixed(2)} mm (-0.03 / -0.08) · Outer Ø${outerDia.toFixed(1)} ±0.10`
        : `Spigot Ø${(wheelSpigotDia - 0.05).toFixed(2)} mm (-0.03 / -0.08) · Bell OD Ø${outerDia.toFixed(1)} ±0.10`;

  const idFitTargetText = `Ø${(hubBore + 0.05).toFixed(2)} mm (+0.03 / +0.08) — hand-slide hub-centric fit + ${rearBevel.toFixed(1)}×45° rear relief bevel`;
  const runoutTargetTirMm = input.partType === 'brake-bell' ? 0.02 : 0.03;

  // Brake Bell Differential Thermal Expansion Math (Cast Iron α = 11e-6 /°C)
  const pcdRadiusMm = rotorPcd * 0.5;
  const bellTempDeltaC = Math.round(input.rotorTempDeltaC * 0.25); // Typical bell hub soak ≈ 25% of iron rotor ΔT
  const ironRadialGrowthMm = Number(
    (pcdRadiusMm * 11e-6 * input.rotorTempDeltaC).toFixed(3)
  );
  const bellRadialGrowthMm = Number(
    (pcdRadiusMm * material.thermalAlphaPerC * bellTempDeltaC).toFixed(3)
  );
  const netRadialFloatNeededMm = Number(
    Math.max(0, ironRadialGrowthMm - bellRadialGrowthMm).toFixed(3)
  );

  const coningRiskLevel: 'low' | 'moderate' | 'high' =
    input.partType !== 'brake-bell'
      ? 'low'
      : barrelFreeHeightMm < 14
        ? 'high'
        : barrelFreeHeightMm < 24
          ? 'moderate'
          : 'low';

  // Smart Engineering & Safety Warnings
  const warnings: string[] = [];

  if (clearanceStatus === 'exceeds-swing') {
    warnings.push(
      `CLEARANCE BLOCKER: Ø${outerDia.toFixed(1)} mm exceeds your lathe's maximum swing (${Math.max(swingBed, swingGap)} mm). Select a larger swing or gap-bed lathe.`
    );
  } else if (
    clearanceStatus === 'front-of-cross-slide-faceplate' &&
    approxOutsideJawSwingMm > swingBed - 6
  ) {
    warnings.push(
      `CHUCK JAW COLLISION RISK: External reversed jaws on a Ø${outerDia.toFixed(0)} mm billet swing ~Ø${approxOutsideJawSwingMm.toFixed(0)} mm against a ${swingBed} mm bed. Mount on a faceplate or grip the smaller central hub boss.`
    );
  }

  if (material.family === 'aluminum' && tooling.isCoatedSteelGrade) {
    warnings.push(
      `TOOLING MISMATCH: Coated steel inserts (${tooling.insertCode}) have honed edges that build up edge & tear ${material.shortName}. Switch to uncoated polished positive-rake carbide (CCGT/DCGT-AK).`
    );
  }

  if (material.family === 'steel' && tooling.id === 'carbide-alu-polished') {
    warnings.push(
      `TOOLING MISMATCH: Razor-sharp uncoated aluminium inserts will immediately chip on ${material.shortName}. Switch to coated steel carbide (CCMT/CNMG) or ground HSS.`
    );
  }

  const vcMin = tooling.isHss ? material.vcHssMin : material.vcCarbideMin;
  const vcMax = tooling.isHss ? material.vcHssMax : material.vcCarbideMax;
  if (targetVc < vcMin * 0.7 || targetVc > vcMax * 1.15) {
    warnings.push(
      `SURFACE SPEED CHECK: Target Vc = ${targetVc} m/min is outside the recommended ${vcMin}–${vcMax} m/min band for ${material.shortName} with ${tooling.shortName}.`
    );
  }

  if (roughOp.motorLoadPct > 85) {
    warnings.push(
      `MOTOR TORQUE / POWER LIMIT: Roughing at Ø${outerDia.toFixed(0)} mm demands ${roughOp.spindleTorqueNm} N·m (${roughOp.motorPowerW} W = ${roughOp.motorLoadPct}% of ${motorKw.toFixed(1)} kW). Reduce roughing DOC (ap) or feed (f).`
    );
  }

  if (!finishMeetsMatingSpec) {
    warnings.push(
      `SURFACE FINISH CHECK: Finishing Ra = ${finishSurf.raUm} µm exceeds the 1.6 µm Ra mating-face target for brake bells & wheel spacers. Drop finish feed below ${Math.sqrt((1.6 * 32 * noseR) / 1000).toFixed(3)} mm/rev or fit a larger 0.8 mm nose radius insert.`
    );
  }

  if (input.partType === 'brake-bell') {
    if (coningRiskLevel === 'high') {
      warnings.push(
        `THERMAL CONING RISK: Low-offset bell barrel height is only ${barrelFreeHeightMm.toFixed(1)} mm. Flat/captive bells lack radial flex and will Belleville-cone under hot braking (iron expands +${ironRadialGrowthMm.toFixed(2)} mm vs bell +${bellRadialGrowthMm.toFixed(2)} mm) — use slotted floating bobbins (≥ ${(netRadialFloatNeededMm + 0.15).toFixed(2)} mm radial float) or convert to a deeper slip-over top-hat.`
      );
    }
    if (input.materialId === 'alu-7075t6' && input.rotorTempDeltaC >= 380) {
      warnings.push(
        `METALLURGY NOTE: 7075-T6 begins over-aging above ~125–150 °C. For high-heat track or low-offset brake bells, 2014-T6 (HE15) or HE30 (6082-T6) with thermal-break pockets is safer long-term.`
      );
    }
    if (rearBevel < 1.5) {
      warnings.push(
        `HUB FILLET WARNING: Rear relief bevel (${rearBevel.toFixed(1)} mm) may be too small to clear the hub centre-spigot root radius, causing the bell to rock and inducing brake disc runout.`
      );
    }
  }

  if (input.partType === 'wheel-spacer' && overallH <= 12 && wheelSpigotDia >= hubBore - 0.5 && wheelSpigotDia <= hubBore + 3) {
    warnings.push(
      `SPIGOT LIP SHEAR WARNING: On a ${overallH.toFixed(0)} mm hub-centric spacer where front spigot (Ø${wheelSpigotDia.toFixed(1)}) matches rear hub bore (Ø${hubBore.toFixed(1)}), the protruding spigot lip sits directly over the rear bore recess! Verify the hub's own spigot projection is ≥ 3 mm shorter than spacer thickness so a solid root web remains.`
    );
  }

  if (input.partType === 'spigot-ring' && radialWallThickMm < 3.0) {
    warnings.push(
      `THIN-WALL CHUCK DISTORTION: Radial wall thickness is only ${radialWallThickMm.toFixed(2)} mm — gripping directly in a 3-jaw chuck will crush the ring triangular. Machine OD, ID & chamfer from solid bar stock, then part off cleanly.`
    );
  }

  if (input.partType === 'spigot-ring' && input.materialId === 'delrin-pom') {
    warnings.push(
      `TRACK HEAT WARNING: Delrin (POM) softens above ~90–100 °C — great for road cars, but use HE30 (6082-T6) or brass for track/competition hubs.`
    );
  }

  // Step-by-Step Shop Machining Sequence
  const setupSteps: LatheSetupStep[] =
    input.partType === 'brake-bell'
      ? [
          {
            op: 'OP 10',
            title: 'Face Billet, Bore Hub Centre & Cut Rear Hub-Taper Relief Bevel',
            workholding:
              clearanceStatus === 'clears-cross-slide'
                ? '3-jaw / 4-jaw chuck gripping raw billet OD'
                : 'Bolt raw billet to faceplate (via temporary centre/stud holes) or grip turned boss',
            targetTolerance: `Hub bore Ø${(hubBore + 0.05).toFixed(2)} mm (+0.03/+0.08) · Flatness ≤ 0.02 mm`,
            instruction: `Face rear datum surface at ${facingFixedRpm} RPM (shift to ${facingStage2Rpm} RPM below Ø${facingStage2Dia.toFixed(0)} mm), bore centre hub spigot to Ø${(hubBore + 0.05).toFixed(2)} mm at ${boringOp.recommendedRpm} RPM, and cut the ${rearBevel.toFixed(1)}×45° rear relief bevel to clear the hub's root fillet.`,
          },
          {
            op: 'OP 20',
            title: 'Rough & Finish Outer Rotor Flange Seat in Same Setup (or Precision Mandrel)',
            workholding: 'Same chucking or bolt onto a turned soft-jaw / stepped hub arbor clocked ≤ 0.01 mm TIR',
            targetTolerance: `Rotor flange & hub face parallel ≤ ${runoutTargetTirMm.toFixed(2)} mm TIR`,
            instruction: `Turn bell OD to Ø${outerDia.toFixed(1)} mm (${roughOp.recommendedRpm} RPM rough / ${finishOp.recommendedRpm} RPM finish, Ra ≈ ${finishSurf.raUm} µm). Machine the rotor register step and leave a ≥ 2.5 mm root radius between the barrel and flange.`,
          },
          {
            op: 'OP 30',
            title: 'Flip onto Turned Stepped Arbor — Machine Top-Hat Barrel & Front Wheel Spigot',
            workholding: 'Bolt bell rear face flush against a freshly skimmed stepped mandrel (zero jaw distortion)',
            targetTolerance: `Front spigot Ø${(wheelSpigotDia - 0.05).toFixed(2)} mm · Concentricity ≤ 0.02 mm TIR`,
            instruction: `Clock the rear face with a DTI (< 0.01 mm), face the front wheel-mounting face to exact ${overallH.toFixed(1)} mm height, turn the Ø${barrelDia.toFixed(1)} mm barrel, and finish the Ø${(wheelSpigotDia - 0.05).toFixed(2)} mm wheel spigot with a 1.5×45° lead-in chamfer.`,
          },
          {
            op: 'OP 40',
            title: 'DTI Axial Runout Check & Mill PCD Indexing',
            workholding: 'Dial Test Indicator on bell face, then Rotary Table / DRO on Vertical Mill',
            targetTolerance: `Axial runout ≤ ${runoutTargetTirMm.toFixed(2)} mm TIR · Bobbin radial float ≥ ${(netRadialFloatNeededMm + 0.15).toFixed(2)} mm`,
            instruction: `Verify both mating faces run within ${runoutTargetTirMm.toFixed(2)} mm TIR before removing from the arbor. Transfer to the mill to drill hub stud clearance holes and index the Ø${rotorPcd.toFixed(1)} mm rotor mounting PCD.`,
          },
        ]
      : input.partType === 'wheel-spacer'
        ? [
            {
              op: 'OP 10',
              title: 'Face Rear Hub Datum, Bore Centre Hub Fit & Cut Rear Fillet Bevel',
              workholding: '4-jaw independent chuck or machined aluminium soft jaws',
              targetTolerance: `Hub bore Ø${(hubBore + 0.05).toFixed(2)} mm · Rear face Ra ≤ 1.6 µm`,
              instruction: `Face rear wheel-hub face at ${facingFixedRpm} RPM (finish at ${finishOp.recommendedRpm} RPM, f = ${finishFeed} mm/rev), bore rear hub register Ø${(hubBore + 0.05).toFixed(2)} mm, and turn the ${rearBevel.toFixed(1)}×45° rear relief bevel.`,
            },
            {
              op: 'OP 20',
              title: 'Flip onto Skimmed Backing Face — Finish Wheel Face & Integral Spigot Lip',
              workholding: 'Soft jaws bored in-place to match OD (or bolt-on hub mandrel)',
              targetTolerance: `Parallelism ≤ 0.02 mm · Wheel spigot Ø${(wheelSpigotDia - 0.05).toFixed(2)} mm`,
              instruction: `Face wheel-mounting datum to exact ${overallH.toFixed(1)} mm thickness, turn the protruding Ø${(wheelSpigotDia - 0.05).toFixed(2)} mm × ${hatThick.toFixed(1)} mm wheel spigot lip with a 1.5 mm root fillet (never a sharp 90° corner!), and add a 1.5×45° wheel lead-in chamfer.`,
            },
            {
              op: 'OP 30',
              title: 'Index & Drill Stud PCD on Vertical Mill',
              workholding: 'Rotary table or stepped centering plug + OEM disc drill bushing',
              targetTolerance: 'Stud holes clearance-drilled + deburred both sides',
              instruction: `Transfer to the mill or pillar drill using a turned centering plug to drill the stud PCD cleanly without burrs on either mating face.`,
            },
          ]
        : [
            {
              op: 'OP 10',
              title: 'Turn Outer Wheel-Bore OD & Lead-In Chamfer from Solid Billet',
              workholding: '3-jaw chuck gripping raw bar stock with ≤ 25 mm overhang (NEVER grip finished ring)',
              targetTolerance: `OD Ø${(outerDia - 0.05).toFixed(2)} mm (+0.02 / -0.03) · Ra ≈ ${finishSurf.raUm} µm`,
              instruction: `Face end cleanly, rough OD to Ø${(outerDia + 0.5).toFixed(1)} mm at ${roughOp.recommendedRpm} RPM, then take a ${finishDoc} mm finish pass at ${finishOp.recommendedRpm} RPM (f = ${finishFeed} mm/rev) to hit exact slip-fit OD.`,
            },
            {
              op: 'OP 20',
              title: 'Drill, Bore Hub ID & Cut Rear Hub-Root Relief Chamfer',
              workholding: 'Same chucking (zero concentricity loss)',
              targetTolerance: `ID Ø${(hubBore + 0.05).toFixed(2)} mm (+0.03 / +0.08) · Wall ${radialWallThickMm.toFixed(2)} mm`,
              instruction: `Drill/rough bore then finish-bore to Ø${(hubBore + 0.05).toFixed(2)} mm at ${boringOp.recommendedRpm} RPM with a spring pass. Cut the ${rearBevel.toFixed(1)}×45° internal chamfer so the ring clears the hub's root radius.`,
            },
            {
              op: 'OP 30',
              title: 'Part Off Cleanly to Exact Axial Depth',
              workholding: 'Same chucking · Sharp 2 mm carbide/HSS parting blade on dead centre height',
              targetTolerance: `Length ${overallH.toFixed(1)} ±0.15 mm · Zero ovality`,
              instruction: `Set parting blade dead on centre height, reduce RPM by 40% (~${Math.max(minRpm, Math.round(roughOp.recommendedRpm * 0.6))} RPM), apply flood/mist coolant, and part off cleanly to ${overallH.toFixed(1)} mm length.`,
            },
          ];

  // Live Verified Equations Catalog
  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'lathe-rpm',
      name: 'Spindle Speed (Constant Surface Speed)',
      formula: 'N = (1000 × Vc) / (π × D)',
      substitution: `(1000 × ${roughOp.targetVcMMin}) / (π × ${outerDia.toFixed(1)})`,
      resultDisplay: `${roughOp.idealRpm} RPM (clamped: ${roughOp.recommendedRpm} RPM)`,
      standard: 'ISO 3685',
      classification: 'analytical',
    },
    {
      id: 'lathe-force-torque',
      name: 'Tangential Cutting Force & Spindle Torque',
      formula: 'Ft = Kc × ap × f  ;  T = Ft × (D / 2000)',
      substitution: `${material.kcNmm2} × ${roughDoc.toFixed(2)} × ${roughFeed.toFixed(3)} = ${roughOp.tangentialForceN} N  ;  × ${(outerDia / 2000).toFixed(4)} m`,
      resultDisplay: `Ft = ${roughOp.tangentialForceN} N · T = ${roughOp.spindleTorqueNm} N·m`,
      standard: 'Sandvik Coromant Turning Mechanics',
      classification: 'analytical',
    },
    {
      id: 'lathe-power',
      name: 'Net Cutting Power & Motor Input Power',
      formula: 'Pc = (Ft × Vc) / 60  ;  P_motor = Pc / η',
      substitution: `(${roughOp.tangentialForceN} × ${roughOp.achievedVcMMin}) / 60 = ${roughOp.netPowerW} W  ;  / ${eff.toFixed(2)}`,
      resultDisplay: `${roughOp.netPowerW} W cut · ${roughOp.motorPowerW} W motor (${roughOp.motorLoadPct}%)`,
      standard: 'Altintas · Manufacturing Automation',
      classification: 'analytical',
    },
    {
      id: 'lathe-roughness',
      name: 'Theoretical Surface Roughness (Kinematic Brammertz)',
      formula: 'Ra ≈ (f² / (32 × rε)) × 1000  ;  Rt = (f² / (8 × rε)) × 1000',
      substitution: `(${finishFeed.toFixed(3)}² / (32 × ${noseR.toFixed(2)})) × 1000`,
      resultDisplay: `Finish Ra = ${finishSurf.raUm} µm (Rt = ${finishSurf.rtUm} µm)`,
      standard: 'ISO 4287 / Kinematic Turning Cusp Model',
      classification: 'analytical',
    },
    {
      id: 'lathe-facing-time',
      name: 'Single Facing Pass Cut Time',
      formula: 't_face = ((D_od − D_id) / 2) / (N × f)',
      substitution: `((${outerDia.toFixed(1)} − ${hubBore.toFixed(1)}) / 2) / (${facingFixedRpm} × ${facingOp.feedMmRev.toFixed(3)})`,
      resultDisplay: `${facingPassTimeMin.toFixed(2)} min (${(facingPassTimeMin * 60).toFixed(0)} s) across ${fmtL(facingRadialDistMm, 1)}`,
      standard: 'Exact Kinematic Feed Integration',
      classification: 'analytical',
    },
    ...(input.partType === 'brake-bell'
      ? [
          {
            id: 'bell-thermal-float',
            name: 'Brake Rotor vs. Bell Differential Radial Thermal Growth',
            formula: 'ΔR_net = R_pcd × (α_iron × ΔT_rotor − α_bell × ΔT_bell)',
            substitution: `${pcdRadiusMm.toFixed(1)} × (11e-6 × ${input.rotorTempDeltaC} − ${(material.thermalAlphaPerC * 1e6).toFixed(1)}e-6 × ${bellTempDeltaC})`,
            resultDisplay: `Iron +${ironRadialGrowthMm.toFixed(3)} mm · Bell +${bellRadialGrowthMm.toFixed(3)} mm → Float ≥ ${netRadialFloatNeededMm.toFixed(3)} mm`,
            standard: 'Linear Thermoelastic Expansion (Cast Iron vs. Al)',
            classification: 'analytical' as const,
          },
        ]
      : []),
  ];

  return {
    material,
    tooling,
    machine: {
      ...baseMachine,
      swingOverBedMm: swingBed,
      swingOverCrossSlideMm: swingCross,
      swingInGapMm: swingGap,
      motorKw,
      minRpm,
      maxRpm,
    },
    roughOp,
    finishOp,
    facingOp,
    boringOp,
    operations,
    facingFixedRpm,
    facingMidShiftDiaMm: Number(facingStage2Dia.toFixed(1)),
    facingStage2Rpm,
    facingPassTimeMin,
    facingSweepPoints,
    roughRaUm: roughSurf.raUm,
    roughRtUm: roughSurf.rtUm,
    finishRaUm: finishSurf.raUm,
    finishRtUm: finishSurf.rtUm,
    finishMeetsMatingSpec,
    approxOutsideJawSwingMm,
    clearanceStatus,
    clearanceHeadline,
    workholdingAdvice,
    rawBilletOdMm,
    rawBilletLengthMm,
    rawBilletMassKg,
    finishedMassKg,
    swarfMassKg,
    barrelFreeHeightMm: Number(barrelFreeHeightMm.toFixed(1)),
    radialWallThickMm,
    odFitTargetText,
    idFitTargetText,
    runoutTargetTirMm,
    ironRadialGrowthMm,
    bellRadialGrowthMm,
    netRadialFloatNeededMm,
    coningRiskLevel,
    setupSteps,
    warnings,
    equations,
  };
}

export function buildLatheSetupSheetHtml(
  input: LatheTurningInput,
  result: LatheTurningResult,
  unit: UnitSystem
): string {
  const esc = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const fmtL = (mm: number, dec = 1) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 2)} in` : `${mm.toFixed(dec)} mm`;
  const partTitle =
    input.partType === 'brake-bell'
      ? 'Custom Brake Disc Bell'
      : input.partType === 'wheel-spacer'
        ? 'Hub-Centric Wheel Spacer'
        : 'Hub-Centric Spigot Ring';

  const opRows = result.operations
    .map(
      (op) => `<tr>
        <td><strong>${esc(op.operation)}</strong></td>
        <td class="num">${esc(fmtL(op.diameterMm, 1))}</td>
        <td class="num"><strong>${op.recommendedRpm}</strong></td>
        <td class="num">${op.achievedVcMMin} m/min</td>
        <td class="num">${esc(fmtL(op.docMm, 2))}</td>
        <td class="num">${op.feedMmRev.toFixed(3)} mm/rev</td>
        <td class="num">${op.spindleTorqueNm} N·m</td>
        <td class="num">${op.motorPowerW} W (${op.motorLoadPct}%)</td>
        <td class="num">${op.estRaUm} µm</td>
      </tr>`
    )
    .join('');

  const stepRows = result.setupSteps
    .map(
      (s) => `<tr>
        <td><strong>${esc(s.op)}</strong></td>
        <td><strong>${esc(s.title)}</strong><br/><span class="muted">${esc(s.instruction)}</span></td>
        <td>${esc(s.workholding)}</td>
        <td>${esc(s.targetTolerance)}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>FormMetal Lathe Setup Sheet — ${esc(partTitle)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 24px; font-size: 12px; }
  h1 { font-size: 18px; margin: 0 0 4px 0; }
  h2 { font-size: 13px; margin: 18px 0 6px 0; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; }
  .meta { color: #475569; margin-bottom: 14px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; }
  .kpi .lbl { font-size: 10px; color: #64748b; text-transform: uppercase; }
  .kpi .val { font-size: 15px; font-weight: 700; font-family: monospace; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; font-size: 11px; }
  td.num { font-family: monospace; text-align: right; white-space: nowrap; }
  .muted { color: #475569; font-size: 11px; }
  .warn { background: #fef3c7; border: 1px solid #f59e0b; padding: 8px 10px; border-radius: 6px; margin-bottom: 8px; }
</style>
</head>
<body>
  <h1>FormMetal — Lathe Turning &amp; Facing Setup Sheet: ${esc(partTitle)}</h1>
  <div class="meta">Material: <strong>${esc(result.material.name)}</strong> &middot; Tooling: <strong>${esc(result.tooling.shortName)} (${esc(result.tooling.insertCode)})</strong> &middot; Lathe: <strong>${esc(result.machine.name)}</strong></div>
  <div class="grid">
    <div class="kpi"><div class="lbl">OD Rough / Finish RPM</div><div class="val">${result.roughOp.recommendedRpm} / ${result.finishOp.recommendedRpm} RPM</div></div>
    <div class="kpi"><div class="lbl">Peak Torque / Motor Load</div><div class="val">${result.roughOp.spindleTorqueNm} N·m (${result.roughOp.motorLoadPct}%)</div></div>
    <div class="kpi"><div class="lbl">Finish Roughness (Ra)</div><div class="val">${result.finishRaUm} µm (≤ 1.6 µm target)</div></div>
    <div class="kpi"><div class="lbl">Raw Billet / Finished Mass</div><div class="val">Ø${result.rawBilletOdMm}×${result.rawBilletLengthMm} mm · ${result.finishedMassKg} kg</div></div>
  </div>
  ${result.warnings.map((w) => `<div class="warn">${esc(w)}</div>`).join('')}
  <h2>Speeds, Feeds &amp; Cutting Load Table</h2>
  <table>
    <thead><tr><th>Operation</th><th>Dia</th><th>RPM</th><th>Achieved Vc</th><th>DOC (ap)</th><th>Feed (f)</th><th>Torque</th><th>Motor Load</th><th>Est. Ra</th></tr></thead>
    <tbody>${opRows}</tbody>
  </table>
  <h2>Machining &amp; Workholding Sequence (Target Axial Runout ≤ ${result.runoutTargetTirMm.toFixed(2)} mm TIR)</h2>
  <table>
    <thead><tr><th>Op</th><th>Operation &amp; Instructions</th><th>Workholding</th><th>Target Tolerance</th></tr></thead>
    <tbody>${stepRows}</tbody>
  </table>
</body>
</html>`;
}
