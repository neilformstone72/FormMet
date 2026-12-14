import type { EngineeringAssumptionRow } from '../types/engineering';

/**
 * Pure SI Automotive Electrical Thermal, Cold-Crank Voltage-Drop &
 * Motorsport Ignition / Sensor Pinout Mathematics.
 *
 * Standards:
 * - IEC 60228 / ISO 6722-1 (Copper conductors, automotive cable classes & bend radius)
 * - SAE J537 / EN 50342-1 (Cold Cranking Amps at -18 C / 255.15 K)
 * - SAE J541 (Starter circuit voltage drop <= 0.80 V at 12 V nominal)
 * - SAE J1127 / J1128 / AS22759/32 (Battery cable & ETFE Spec 55 insulation)
 * - IEC 60529 (IP67 connector sealing: TE AMP Superseal 1.5, Deutsch DTM/DT/DTP/AS, Bosch OEM)
 * - ISO 11898-2 (High-speed CAN bus 120 Ohm termination)
 *
 * Strictly pure TypeScript — zero DOM, zero localStorage, zero React imports.
 */

export const CU_RESISTIVITY_20C_OHM_M = 1.724e-8; // IEC 60228 annealed Cu-ETP at 293.15 K
export const CU_TEMP_COEFF_PER_K = 0.00393; // K^-1
export const CU_SPECIFIC_HEAT_J_KG_K = 385.0; // J/(kg*K)
export const CU_DENSITY_KG_M3 = 8960.0; // kg/m^3
export const REF_TEMP_K = 293.15; // 20.0 C (ISO 1)
export const CONTACT_RESISTANCE_PER_JOINT_OHM = 0.0004; // 0.4 mOhm crimped/bolted lug

export type ConnectorArchitectureId =
  | 'mixed-superseal-oem'
  | 'deutsch-motorsport'
  | 'deutsch-plus-oem-engine';

export type BatteryChemistry = 'agm-lead-acid' | 'lifepo4-motorsport';
export type ReturnPathType = 'dedicated-copper-cable' | 'steel-chassis-monocoque';
export type CableInsulationClass = 'xlpo-105c' | 'etfe-150c' | 'silicone-180c';

export interface PowerCableSpec {
  areaMm2: number;
  awgEquiv: string;
  outerDiaMm: number;
  maxContinuousA85C: number;
  massKgPerM: number;
}

export const POWER_CABLE_TABLE: PowerCableSpec[] = [
  { areaMm2: 10, awgEquiv: '8 AWG', outerDiaMm: 6.4, maxContinuousA85C: 62, massKgPerM: 0.112 },
  { areaMm2: 16, awgEquiv: '6 AWG', outerDiaMm: 7.8, maxContinuousA85C: 88, massKgPerM: 0.175 },
  { areaMm2: 25, awgEquiv: '4 AWG', outerDiaMm: 9.6, maxContinuousA85C: 118, massKgPerM: 0.268 },
  { areaMm2: 35, awgEquiv: '2 AWG', outerDiaMm: 11.4, maxContinuousA85C: 148, massKgPerM: 0.365 },
  { areaMm2: 50, awgEquiv: '1/0 AWG', outerDiaMm: 13.6, maxContinuousA85C: 190, massKgPerM: 0.515 },
  { areaMm2: 70, awgEquiv: '2/0 AWG', outerDiaMm: 15.8, maxContinuousA85C: 235, massKgPerM: 0.71 },
  { areaMm2: 95, awgEquiv: '3/0 AWG', outerDiaMm: 18.2, maxContinuousA85C: 285, massKgPerM: 0.955 },
];

export interface ColdCrankInput {
  systemNominalV: 12 | 24;
  chargingVoltageV: number;
  coldCrankAmbientTempC: number; // Default -18 C (255.15 K) per SAE J537
  engineBayAmbientTempC: number; // Default 85 C (358.15 K) per ISO 6722-1
  insulationClass: CableInsulationClass;
  batteryChemistry: BatteryChemistry;
  batteryCcaRatingA: number;
  starterCrankCurrentA: number;
  starterInrushMultiplier: number; // Typically 1.5 - 1.8x locked rotor
  crankDurationS: number; // Nominal 10 s
  faultDurationS: number; // Stuck starter fault check 30 s
  starterPositiveLengthM: number;
  returnPathType: ReturnPathType;
  starterCableAreaMm2: number;
  starterJointCount: number; // Lugs + kill switch posts
  hasFiaKillSwitch: boolean;
  alternatorOutputA: number;
  alternatorCableLengthM: number;
  alternatorCableAreaMm2: number;
  connectorArchitecture: ConnectorArchitectureId;
}

export interface ColdCrankResult {
  coldAmbientK: number;
  engineBayAmbientK: number;
  insulationMaxTempC: number;
  insulationMaxTempK: number;
  effectiveBatteryCcaA: number;
  batteryInternalResMOhm: number;
  batteryVoltageUnderCrankV: number;
  starterLoopResistanceMOhm: number;
  starterCableResistanceMOhm: number;
  returnPathResistanceMOhm: number;
  jointContactResistanceMOhm: number;
  starterVoltageDropV: number;
  starterVoltageDropPct: number;
  starterTerminalVoltageV: number;
  inrushStarterTerminalVoltageV: number;
  maxAllowedStarterDropV: number;
  starterDropPass: boolean;
  starterCurrentDensityAMm2: number;
  adiabaticTempRise10sK: number;
  adiabaticTempRiseFaultK: number;
  conductorFinalTempNominalC: number;
  conductorFinalTempFaultC: number;
  thermalNominalPass: boolean;
  thermalFaultPass: boolean;
  starterCableOdMm: number;
  starterMinBendRadiusMm: number;
  starterGrommetBoreMm: number;
  recommendedStarterCableMm2: number;
  recommendedStarterCableAwg: string;
  // Alternator charge cable
  alternatorLoopResMOhm: number;
  alternatorVoltageDropV: number;
  alternatorVoltageDropPct: number;
  alternatorPowerLossW: number;
  alternatorLossWPerM: number;
  alternatorDeratedAmpacityA: number;
  alternatorDropPass: boolean;
  alternatorThermalPass: boolean;
  alternatorMinBendRadiusMm: number;
  recommendedAlternatorCableMm2: number;
  recommendedAlternatorCableAwg: string;
  recommendedAltFuseA: number;
  recommendedBatteryCcaA: number;
  warnings: string[];
}

export type PinoutSubsystem = 'ignition' | 'fuel' | 'sensors' | 'power-can';

export interface MotorsportPinoutChannel {
  id: string;
  subsystem: PinoutSubsystem;
  deviceName: string;
  ecuPinRef: string;
  pinList: string;
  signalType: string;
  wireAreaMm2: number;
  wireAwg: string;
  wireColorIso: string;
  shieldSpec: string;
  branchLengthM: number;
  boardXMm: number;
  boardYMm: number;
  isOemSensorOrActuator: boolean;
  oemConnectorName: string;
  oemCrimpSpec: string;
  supersealConnectorName: string;
  supersealCrimpSpec: string;
  deutschConnectorName: string;
  deutschCrimpSpec: string;
  notes: string;
}

export interface ResolvedPinoutRow extends MotorsportPinoutChannel {
  activeConnector: string;
  activeCrimpToolAndContact: string;
  connectorFamilyTag: 'OEM' | 'Superseal 1.5' | 'Deutsch' | 'Ring / Stud';
  cutLengthMm: number; // Includes 12% service loop & termination strip allowance
  estimatedMassG: number;
}

export interface ConnectorBomSummaryRow {
  connectorName: string;
  family: ResolvedPinoutRow['connectorFamilyTag'];
  crimpSpec: string;
  quantity: number;
  totalPins: number;
}

export interface PinoutSheetResult {
  rows: ResolvedPinoutRow[];
  bom: ConnectorBomSummaryRow[];
  totalWireLengthM: number;
  totalLoomMassKg: number;
  trunkBundleDiaMm: number;
  trunkMinBendRadiusMm: number;
  recommendedDr25Sleeve: string;
  oemCount: number;
  supersealCount: number;
  deutschCount: number;
}

export function getInsulationMaxTempC(cls: CableInsulationClass): number {
  if (cls === 'etfe-150c') return 150;
  if (cls === 'silicone-180c') return 180;
  return 105;
}

/**
 * Pure SI copper resistivity rho(T) in Ohm*m per IEC 60228.
 */
export function copperResistivityAtTemp(tempC: number): number {
  const tempK = tempC + 273.15;
  return CU_RESISTIVITY_20C_OHM_M * (1 + CU_TEMP_COEFF_PER_K * (tempK - REF_TEMP_K));
}

export function createDefaultColdCrankInput(): ColdCrankInput {
  return {
    systemNominalV: 12,
    chargingVoltageV: 14.2,
    coldCrankAmbientTempC: -18, // 255.15 K (SAE J537)
    engineBayAmbientTempC: 85, // 358.15 K (ISO 6722-1)
    insulationClass: 'xlpo-105c',
    batteryChemistry: 'agm-lead-acid',
    batteryCcaRatingA: 540,
    starterCrankCurrentA: 280,
    starterInrushMultiplier: 1.6,
    crankDurationS: 10,
    faultDurationS: 30,
    starterPositiveLengthM: 3.2, // Boot-mounted battery default
    returnPathType: 'steel-chassis-monocoque',
    starterCableAreaMm2: 35,
    starterJointCount: 5, // Battery +, Kill-In, Kill-Out, Starter Solenoid, Engine Earth
    hasFiaKillSwitch: true,
    alternatorOutputA: 110,
    alternatorCableLengthM: 2.2,
    alternatorCableAreaMm2: 16,
    connectorArchitecture: 'mixed-superseal-oem',
  };
}

function lookupCableSpec(areaMm2: number): PowerCableSpec {
  const exact = POWER_CABLE_TABLE.find((c) => c.areaMm2 === areaMm2);
  if (exact) return exact;
  return (
    POWER_CABLE_TABLE.find((c) => c.areaMm2 >= areaMm2) ??
    POWER_CABLE_TABLE[POWER_CABLE_TABLE.length - 1]
  );
}

/**
 * Pure SI cold-crank, battery sag, voltage-drop, and adiabatic thermal calculation.
 */
export function calculateColdCrankThermal(input: ColdCrankInput): ColdCrankResult {
  const nominalV = input.systemNominalV === 24 ? 24 : 12;
  const restOpenCircuitV = nominalV === 24 ? 25.2 : 12.6;
  const maxAllowedStarterDropV = nominalV === 24 ? 1.6 : 0.8; // SAE J541
  const maxAllowedAltDropV = nominalV === 24 ? 0.6 : 0.3;

  const coldAmbientK = input.coldCrankAmbientTempC + 273.15;
  const engineBayAmbientK = input.engineBayAmbientTempC + 273.15;
  const insulationMaxTempC = getInsulationMaxTempC(input.insulationClass);
  const insulationMaxTempK = insulationMaxTempC + 273.15;

  // Battery cold-crank derating & internal resistance (SAE J537: 7.2 V min at 100% CCA & -18 C)
  // At -18 C, AGM delivers 100% rated CCA; LiFePO4 loses significant cold cranking capability below 0 C
  const tempDeltaFromMinus18 = input.coldCrankAmbientTempC - -18;
  let ccaTempFactor = 1.0;
  if (input.batteryChemistry === 'agm-lead-acid') {
    // Lead-acid gains ~0.8% CCA per deg C above -18 C, loses ~1.5% per deg C below -18 C
    ccaTempFactor =
      tempDeltaFromMinus18 >= 0
        ? Math.min(1.35, 1 + 0.008 * tempDeltaFromMinus18)
        : Math.max(0.45, 1 + 0.015 * tempDeltaFromMinus18);
  } else {
    // LiFePO4 strong above 10 C, sharp electrolyte viscosity impedance rise below 0 C
    if (input.coldCrankAmbientTempC >= 10) {
      ccaTempFactor = 1.15;
    } else if (input.coldCrankAmbientTempC >= 0) {
      ccaTempFactor = 0.92 + 0.023 * input.coldCrankAmbientTempC;
    } else {
      ccaTempFactor = Math.max(0.35, 0.92 + 0.026 * input.coldCrankAmbientTempC);
    }
  }

  const effectiveBatteryCcaA = Math.max(80, input.batteryCcaRatingA * ccaTempFactor);
  // SAE J537: At rated CCA, a 12 V battery drops from 12.6 V to 7.2 V (5.4 V internal sag)
  const sagAtRatedCcaV = nominalV === 24 ? 10.8 : 5.4;
  const batteryInternalResOhm = sagAtRatedCcaV / effectiveBatteryCcaA;
  const batteryInternalResMOhm = batteryInternalResOhm * 1000;

  // Cable resistance evaluated at worst-case engine-bay ambient for thermal/drop conservatism
  const rhoBay = copperResistivityAtTemp(input.engineBayAmbientTempC);
  const starterAreaM2 = Math.max(1e-6, input.starterCableAreaMm2 * 1e-6);
  const starterCableResOhm = (rhoBay * Math.max(0.2, input.starterPositiveLengthM)) / starterAreaM2;

  // Return path resistance: either identical copper cable OR monocoque steel + braided engine earth strap
  const returnPathResOhm =
    input.returnPathType === 'dedicated-copper-cable'
      ? starterCableResOhm
      : 0.00055 * Math.max(0.2, input.starterPositiveLengthM) + 0.0006; // Steel shell + 35 mm2 braid strap

  const jointCount = Math.max(2, input.starterJointCount + (input.hasFiaKillSwitch ? 1 : 0));
  const jointContactResOhm = jointCount * CONTACT_RESISTANCE_PER_JOINT_OHM;
  const starterLoopResOhm = starterCableResOhm + returnPathResOhm + jointContactResOhm;

  const crankI = Math.max(20, input.starterCrankCurrentA);
  const inrushI = crankI * Math.max(1.0, input.starterInrushMultiplier);

  const batteryVoltageUnderCrankV = Math.max(0, restOpenCircuitV - crankI * batteryInternalResOhm);
  const starterVoltageDropV = crankI * starterLoopResOhm;
  const starterVoltageDropPct = (starterVoltageDropV / restOpenCircuitV) * 100;
  const starterTerminalVoltageV = Math.max(0, batteryVoltageUnderCrankV - starterVoltageDropV);
  const inrushStarterTerminalVoltageV = Math.max(
    0,
    restOpenCircuitV - inrushI * (batteryInternalResOhm + starterLoopResOhm)
  );
  const starterDropPass = starterVoltageDropV <= maxAllowedStarterDropV;

  // Adiabatic conductor temperature rise: dT = (J^2 * rho(T) * t) / (rho_Cu * cp_Cu)
  const currentDensityAM2 = crankI / starterAreaM2;
  const starterCurrentDensityAMm2 = crankI / Math.max(1, input.starterCableAreaMm2);
  const adiabaticRateKPerS =
    (currentDensityAM2 * currentDensityAM2 * rhoBay) / (CU_DENSITY_KG_M3 * CU_SPECIFIC_HEAT_J_KG_K);

  const adiabaticTempRise10sK = adiabaticRateKPerS * Math.max(1, input.crankDurationS);
  const adiabaticTempRiseFaultK = adiabaticRateKPerS * Math.max(5, input.faultDurationS);
  const conductorFinalTempNominalC = input.engineBayAmbientTempC + adiabaticTempRise10sK;
  const conductorFinalTempFaultC = input.engineBayAmbientTempC + adiabaticTempRiseFaultK;
  const thermalNominalPass = conductorFinalTempNominalC <= insulationMaxTempC;
  const thermalFaultPass = conductorFinalTempFaultC <= insulationMaxTempC + 20; // Short-time overload margin

  const starterSpec = lookupCableSpec(input.starterCableAreaMm2);
  const starterCableOdMm = starterSpec.outerDiaMm;
  const starterMinBendRadiusMm = starterCableOdMm * 6; // ISO 6722-1 Class 5/6
  const starterGrommetBoreMm = starterCableOdMm + 2.0; // +1.0 mm radial clearance

  // Auto-size minimum compliant starter cable
  let recStarterSpec = POWER_CABLE_TABLE[POWER_CABLE_TABLE.length - 1];
  for (const cand of POWER_CABLE_TABLE) {
    const candAreaM2 = cand.areaMm2 * 1e-6;
    const candPosRes = (rhoBay * Math.max(0.2, input.starterPositiveLengthM)) / candAreaM2;
    const candRetRes =
      input.returnPathType === 'dedicated-copper-cable'
        ? candPosRes
        : 0.00055 * Math.max(0.2, input.starterPositiveLengthM) + 0.0006;
    const candDrop = crankI * (candPosRes + candRetRes + jointContactResOhm);
    const candJ = crankI / candAreaM2;
    const candTempC =
      input.engineBayAmbientTempC +
      ((candJ * candJ * rhoBay) / (CU_DENSITY_KG_M3 * CU_SPECIFIC_HEAT_J_KG_K)) *
        Math.max(1, input.crankDurationS);
    if (candDrop <= maxAllowedStarterDropV && candTempC <= insulationMaxTempC) {
      recStarterSpec = cand;
      break;
    }
  }

  // Alternator continuous charge cable check
  const altAreaM2 = Math.max(1e-6, input.alternatorCableAreaMm2 * 1e-6);
  const altCableResOhm = (rhoBay * Math.max(0.2, input.alternatorCableLengthM)) / altAreaM2;
  const altJointResOhm = 3 * CONTACT_RESISTANCE_PER_JOINT_OHM;
  const altLoopResOhm = altCableResOhm + altJointResOhm;
  const altI = Math.max(10, input.alternatorOutputA);
  const alternatorVoltageDropV = altI * altLoopResOhm;
  const alternatorVoltageDropPct =
    (alternatorVoltageDropV / Math.max(10, input.chargingVoltageV)) * 100;
  const alternatorPowerLossW = altI * altI * altCableResOhm;
  const alternatorLossWPerM = alternatorPowerLossW / Math.max(0.2, input.alternatorCableLengthM);

  const altSpec = lookupCableSpec(input.alternatorCableAreaMm2);
  // Thermal derating relative to 85 C baseline for different insulation classes & ambient temps
  const tempAllowanceRatio = Math.max(
    0.25,
    (insulationMaxTempC - input.engineBayAmbientTempC) / Math.max(10, 105 - 85)
  );
  const alternatorDeratedAmpacityA = altSpec.maxContinuousA85C * Math.sqrt(tempAllowanceRatio);
  const alternatorDropPass = alternatorVoltageDropV <= maxAllowedAltDropV;
  const alternatorThermalPass = altI <= alternatorDeratedAmpacityA;
  const alternatorMinBendRadiusMm = altSpec.outerDiaMm * 6;

  let recAltSpec = POWER_CABLE_TABLE[POWER_CABLE_TABLE.length - 1];
  for (const cand of POWER_CABLE_TABLE) {
    const cRes = (rhoBay * Math.max(0.2, input.alternatorCableLengthM)) / (cand.areaMm2 * 1e-6);
    const cDrop = altI * (cRes + altJointResOhm);
    const cAmp = cand.maxContinuousA85C * Math.sqrt(tempAllowanceRatio);
    if (cDrop <= maxAllowedAltDropV && altI <= cAmp) {
      recAltSpec = cand;
      break;
    }
  }

  // Standard MIDI / MEGA fuse sizing (~1.25x alternator rating)
  const megaFuses = [40, 50, 60, 70, 80, 100, 125, 150, 175, 200, 225, 250];
  const recommendedAltFuseA =
    megaFuses.find((f) => f >= altI * 1.25) ?? megaFuses[megaFuses.length - 1];
  const recommendedBatteryCcaA = Math.ceil((crankI * 1.8) / 20) * 20;

  const warnings: string[] = [];
  if (!starterDropPass) {
    warnings.push(
      `Starter voltage drop (${starterVoltageDropV.toFixed(2)} V) exceeds SAE J541 limit (${maxAllowedStarterDropV.toFixed(2)} V). Upsize to ${recStarterSpec.areaMm2} mm² (${recStarterSpec.awgEquiv}).`
    );
  }
  if (starterTerminalVoltageV < (nominalV === 24 ? 18.0 : 9.0)) {
    warnings.push(
      `Starter terminal voltage during cold crank (${starterTerminalVoltageV.toFixed(2)} V at ${input.coldCrankAmbientTempC} °C) risks ECU brownout (< 9.0 V). Increase battery CCA or cable area.`
    );
  }
  if (input.batteryChemistry === 'lifepo4-motorsport' && input.coldCrankAmbientTempC < 0) {
    warnings.push(
      `LiFePO4 cells exhibit high internal impedance below 0 °C (effective CCA drops to ~${Math.round(effectiveBatteryCcaA)} A). Pre-warm battery with headlights for 20 s or switch to AGM for sub-zero rallies.`
    );
  }
  if (!thermalNominalPass) {
    warnings.push(
      `Starter cable reaches ${conductorFinalTempNominalC.toFixed(1)} °C during a ${input.crankDurationS} s crank, exceeding ${insulationMaxTempC} °C insulation rating.`
    );
  }
  if (!alternatorDropPass) {
    warnings.push(
      `Alternator charge drop (${alternatorVoltageDropV.toFixed(2)} V) exceeds ${maxAllowedAltDropV.toFixed(2)} V target—battery will undercharge. Use >= ${recAltSpec.areaMm2} mm² (${recAltSpec.awgEquiv}).`
    );
  }
  if (!alternatorThermalPass) {
    warnings.push(
      `Alternator output (${altI} A) exceeds ${input.alternatorCableAreaMm2} mm² derated continuous ampacity (${alternatorDeratedAmpacityA.toFixed(0)} A at ${input.engineBayAmbientTempC} °C).`
    );
  }
  if (input.returnPathType === 'steel-chassis-monocoque' && input.starterPositiveLengthM > 2.5) {
    warnings.push(
      `Boot-mounted battery using steel shell return requires a dedicated 35 mm² braided earth strap across engine mount AND clean M10 bare-steel chassis boss.`
    );
  }

  return {
    coldAmbientK,
    engineBayAmbientK,
    insulationMaxTempC,
    insulationMaxTempK,
    effectiveBatteryCcaA,
    batteryInternalResMOhm,
    batteryVoltageUnderCrankV,
    starterLoopResistanceMOhm: starterLoopResOhm * 1000,
    starterCableResistanceMOhm: starterCableResOhm * 1000,
    returnPathResistanceMOhm: returnPathResOhm * 1000,
    jointContactResistanceMOhm: jointContactResOhm * 1000,
    starterVoltageDropV,
    starterVoltageDropPct,
    starterTerminalVoltageV,
    inrushStarterTerminalVoltageV,
    maxAllowedStarterDropV,
    starterDropPass,
    starterCurrentDensityAMm2,
    adiabaticTempRise10sK,
    adiabaticTempRiseFaultK,
    conductorFinalTempNominalC,
    conductorFinalTempFaultC,
    thermalNominalPass,
    thermalFaultPass,
    starterCableOdMm,
    starterMinBendRadiusMm,
    starterGrommetBoreMm,
    recommendedStarterCableMm2: recStarterSpec.areaMm2,
    recommendedStarterCableAwg: recStarterSpec.awgEquiv,
    alternatorLoopResMOhm: altLoopResOhm * 1000,
    alternatorVoltageDropV,
    alternatorVoltageDropPct,
    alternatorPowerLossW,
    alternatorLossWPerM,
    alternatorDeratedAmpacityA,
    alternatorDropPass,
    alternatorThermalPass,
    alternatorMinBendRadiusMm,
    recommendedAlternatorCableMm2: recAltSpec.areaMm2,
    recommendedAlternatorCableAwg: recAltSpec.awgEquiv,
    recommendedAltFuseA,
    recommendedBatteryCcaA,
    warnings,
  };
}

/**
 * Default Motorsport Ignition, Sensor & Chassis Pinout Template.
 * Supports seamless switching between:
 *  - Mixed AMP Superseal 1.5 + OEM Sensors (recommended clubman/track/restomod)
 *  - Full Deutsch Motorsport (DTM/DT/DTP/AS)
 *  - Deutsch Chassis + OEM Engine-Side Sensors
 */
export function createDefaultPinoutChannels(): MotorsportPinoutChannel[] {
  return [
    {
      id: 'crank-trigger',
      subsystem: 'sensors',
      deviceName: 'Crankshaft Position Sensor (36-1 / 60-2)',
      ecuPinRef: 'ECU A1 / A2 / SHLD',
      pinList: '1: Sig (+), 2: Sensor Gnd (-), 3: Shield Drain',
      signalType: 'VR / Hall Trigger',
      wireAreaMm2: 0.5,
      wireAwg: '20 AWG',
      wireColorIso: 'White / Blue (Twisted Shielded)',
      shieldSpec: 'Tinned Cu Braid (Grounded ECU End Only)',
      branchLengthM: 1.85,
      boardXMm: 420,
      boardYMm: 110,
      isOemSensorOrActuator: true,
      oemConnectorName: 'Bosch JPT 3-Way / OEM Crank Plug (IP67)',
      oemCrimpSpec: 'JPT 2.8 mm F (0.5–1.0 mm²) + Yellow Seal · Knipex 97 49 66',
      supersealConnectorName: 'TE AMP Superseal 1.5 · 3-Way (282087-1)',
      supersealCrimpSpec: 'AMP 282110-1 (0.5–1.5 mm²) + Yellow Seal · AMP 58583-1',
      deutschConnectorName: 'Deutsch DTM06-3S (Size 20)',
      deutschCrimpSpec: 'Solid Socket 0462-201-20141 · AFM8 / HDT-48-00',
      notes: 'Keep >= 100 mm away from starter/alternator B+ and HT leads.',
    },
    {
      id: 'cam-sync',
      subsystem: 'sensors',
      deviceName: 'Camshaft Phase / Home Sensor (Hall)',
      ecuPinRef: 'ECU A3 / 5V / SGND',
      pinList: '1: +5V/12V Supply, 2: Signal, 3: Sensor Gnd',
      signalType: 'Hall Digital 0–5 V',
      wireAreaMm2: 0.5,
      wireAwg: '20 AWG',
      wireColorIso: 'Red-Wht / Green / Black-Wht',
      shieldSpec: 'Twisted 3-Core Screened (25 mm lay)',
      branchLengthM: 1.65,
      boardXMm: 460,
      boardYMm: 155,
      isOemSensorOrActuator: true,
      oemConnectorName: 'OEM 3-Way Hall (Sumitomo TS / Bosch Compact)',
      oemCrimpSpec: '1.5 mm / 2.2 mm OEM Seal Terminal · Engineer PA-09',
      supersealConnectorName: 'TE AMP Superseal 1.5 · 3-Way (282087-1)',
      supersealCrimpSpec: 'AMP 282110-1 (0.5–1.5 mm²) + Yellow Seal · AMP 58583-1',
      deutschConnectorName: 'Deutsch DTM06-3S (Size 20)',
      deutschCrimpSpec: 'Solid Socket 0462-201-20141 · AFM8',
      notes: 'Verify pull-up resistor state in ECU software.',
    },
    {
      id: 'coils-1-4',
      subsystem: 'ignition',
      deviceName: 'Ignition Coils Cyl 1–4 (Smart COP / Logic)',
      ecuPinRef: 'ECU IGN1–4 + 15A Ign Relay',
      pinList: '1: +12V Ign, 2: Power Gnd (Head), 3: ECU Trigger, 4: Logic Gnd',
      signalType: '5 V Logic Trigger + 8 A Peak',
      wireAreaMm2: 1.5,
      wireAwg: '16 AWG',
      wireColorIso: 'Red-Blk (12V) / Brn (Gnd) / Yel-1..4',
      shieldSpec: 'Unshielded ETFE Spec 55 (150 °C)',
      branchLengthM: 1.55,
      boardXMm: 520,
      boardYMm: 85,
      isOemSensorOrActuator: true,
      oemConnectorName: 'OEM VAG R8 / Bosch 4-Way Smart Coil Plug',
      oemCrimpSpec: 'MCP 2.8 mm / JPT Sealed Terminal · 1.5 mm² Blue/Red Seal',
      supersealConnectorName: 'TE AMP Superseal 1.5 · 4-Way (282088-1)',
      supersealCrimpSpec: 'AMP 282110-1 (0.75–1.5 mm²) + Yellow Seal',
      deutschConnectorName: 'Deutsch DT06-4S (Size 16)',
      deutschCrimpSpec: 'Solid Socket 0462-201-16141 · HDT-48-00',
      notes: 'Tie pin 2 power ground directly to cylinder head M6 stud.',
    },
    {
      id: 'injectors-1-4',
      subsystem: 'fuel',
      deviceName: 'Sequential Fuel Injectors (Cyl 1–4)',
      ecuPinRef: 'ECU INJ1–4 + 15A Main Relay',
      pinList: '1: +12V Common Supply, 2: ECU Low-Side Drive',
      signalType: 'High-Z Saturated PWM (1.2 A/inj)',
      wireAreaMm2: 1.0,
      wireAwg: '18 AWG',
      wireColorIso: 'Red-Yel (+12V) / Org-1..4 (Drive)',
      shieldSpec: 'ETFE Spec 55 (Fuel & Oil Resistant)',
      branchLengthM: 1.45,
      boardXMm: 540,
      boardYMm: 195,
      isOemSensorOrActuator: true,
      oemConnectorName: 'Bosch EV6 / USCAR (or EV1 JPT) 2-Way ×4',
      oemCrimpSpec: 'USCAR 1.5 mm / JPT 2.8 mm Sealed · 0.75–1.0 mm²',
      supersealConnectorName: 'TE AMP Superseal 1.5 · 2-Way (282080-1) ×4',
      supersealCrimpSpec: 'AMP 282110-1 + Yellow Seal',
      deutschConnectorName: 'Deutsch DTM06-2S (Size 20) ×4',
      deutschCrimpSpec: 'Solid Socket 0462-201-20141 · AFM8',
      notes: 'Use OEM EV6/EV1 plugs on injectors; splice common +12V via crimped open-barrel splice.',
    },
    {
      id: 'wideband-lsu49',
      subsystem: 'sensors',
      deviceName: 'Wideband Lambda Sensor (Bosch LSU 4.9)',
      ecuPinRef: 'ECU WB1 (APE/IPN/UN/VM/HTR)',
      pinList: '1: Ip, 2: Vm, 3: Htr-, 4: Htr+12V, 5: Rcal, 6: Vs',
      signalType: 'Nernst Pump Cell + 3 A PWM Heater',
      wireAreaMm2: 0.75,
      wireAwg: '18 AWG',
      wireColorIso: 'OEM Bosch 6-Core (Red/Yel/Wht/Gry/Blk/Grn)',
      shieldSpec: 'High-Temp Fibreglass + DR-25 Away From Exhaust',
      branchLengthM: 2.1,
      boardXMm: 610,
      boardYMm: 265,
      isOemSensorOrActuator: true,
      oemConnectorName: 'Bosch LSU 4.9 6-Way D-Keyed OEM Connector',
      oemCrimpSpec: 'Bosch Compact 1.1 (1 928 404 687) — NEVER cut off Rcal plug!',
      supersealConnectorName: 'Bosch LSU 4.9 OEM 6-Way (Mandatory Calibration Plug)',
      supersealCrimpSpec: 'Bosch Compact 1.1 · Keep OEM Laser-Trimmed Resistor Plug',
      deutschConnectorName: 'Bosch LSU 4.9 OEM 6-Way -> Deutsch DTM06-6S Sub-Loom',
      deutschCrimpSpec: 'Bosch Compact 1.1 at sensor + DTM Size 20 bulkhead',
      notes: 'Calibration trim resistor is molded inside the Bosch 6-pin connector; always mate OEM.',
    },
    {
      id: 'clt-iat-sensors',
      subsystem: 'sensors',
      deviceName: 'Coolant (CLT) & Intake Air Temp (IAT)',
      ecuPinRef: 'ECU AN_T1 / AN_T2 / SGND',
      pinList: '1: NTC Signal (5V Pull-up), 2: Sensor Gnd',
      signalType: 'NTC Thermistor 0–5 V',
      wireAreaMm2: 0.5,
      wireAwg: '20 AWG',
      wireColorIso: 'Grn-Wht (CLT) / Gry-Wht (IAT) / Blk-Wht',
      shieldSpec: 'Twisted Pair ETFE Spec 55',
      branchLengthM: 1.7,
      boardXMm: 490,
      boardYMm: 245,
      isOemSensorOrActuator: true,
      oemConnectorName: 'Bosch JPT 2-Way (EV1 / Standard NTC) ×2',
      oemCrimpSpec: 'JPT 2.8 mm F (0.5–1.0 mm²) + Silicone Wire Seal',
      supersealConnectorName: 'TE AMP Superseal 1.5 · 2-Way (282080-1) ×2',
      supersealCrimpSpec: 'AMP 282110-1 + Yellow Seal',
      deutschConnectorName: 'Deutsch DTM06-2S (Size 20) ×2',
      deutschCrimpSpec: 'Solid Socket 0462-201-20141',
      notes: 'Return both sensors strictly to ECU Sensor Ground (never chassis ground).',
    },
    {
      id: 'map-tps-sensors',
      subsystem: 'sensors',
      deviceName: '3-Bar MAP & Throttle Position (TPS)',
      ecuPinRef: 'ECU AN_V1 / AN_V2 / +5V / SGND',
      pinList: '1: +5V Ref, 2: Sensor Gnd, 3: 0.5–4.5 V Signal',
      signalType: 'Ratiometric 0–5 V Analog',
      wireAreaMm2: 0.5,
      wireAwg: '20 AWG',
      wireColorIso: 'Red-Wht (+5V) / Blk-Wht / Blu-Wht & Vio',
      shieldSpec: 'Twisted 3-Core ETFE Spec 55',
      branchLengthM: 1.6,
      boardXMm: 470,
      boardYMm: 295,
      isOemSensorOrActuator: true,
      oemConnectorName: 'Delphi Metri-Pack 150 / Bosch 3-Way ×2',
      oemCrimpSpec: 'Metri-Pack 150 Pull-to-Seat (0.5–0.85 mm²) + Green Seal',
      supersealConnectorName: 'TE AMP Superseal 1.5 · 3-Way (282087-1) ×2',
      supersealCrimpSpec: 'AMP 282110-1 + Yellow Seal',
      deutschConnectorName: 'Deutsch DTM06-3S (Size 20) ×2',
      deutschCrimpSpec: 'Solid Socket 0462-201-20141',
      notes: 'Share regulated +5 V reference cleanly via crimped splice inside engine trunk.',
    },
    {
      id: 'oil-fuel-pressure',
      subsystem: 'sensors',
      deviceName: 'Oil Pressure/Temp & Fuel Pressure Transducers',
      ecuPinRef: 'ECU AN_V3 / AN_V4 / +5V / SGND',
      pinList: '1: Gnd, 2: +5V, 3: Press Sig (0.5–4.5V), 4: Temp NTC',
      signalType: 'Linear 0–10 bar Piezo + NTC',
      wireAreaMm2: 0.5,
      wireAwg: '20 AWG',
      wireColorIso: 'Wht-Org (Oil) / Wht-Blu (Fuel)',
      shieldSpec: 'ETFE Spec 55 inside DR-25 Branch',
      branchLengthM: 1.9,
      boardXMm: 560,
      boardYMm: 325,
      isOemSensorOrActuator: true,
      oemConnectorName: 'Bosch PST-F1 Trapezoidal / Delphi Metri-Pack 150',
      oemCrimpSpec: 'Bosch 1.2 mm / Metri-Pack 150 Sealed (0.5 mm²)',
      supersealConnectorName: 'TE AMP Superseal 1.5 · 3/4-Way (282087-1)',
      supersealCrimpSpec: 'AMP 282110-1 + Yellow Seal',
      deutschConnectorName: 'Deutsch DTM06-4S (Size 20)',
      deutschCrimpSpec: 'Solid Socket 0462-201-20141',
      notes: 'Remote-mount pressure sensors via -3AN braided line off chassis to prevent vibration failure.',
    },
    {
      id: 'knock-sensor',
      subsystem: 'sensors',
      deviceName: 'Wideband Piezo Knock Sensor (Bosch)',
      ecuPinRef: 'ECU KNK1+ / KNK1- / SHLD',
      pinList: '1: Piezo (+), 2: Piezo (-), Drain: ECU Shield',
      signalType: 'Low-Level AC Piezo (5–15 kHz)',
      wireAreaMm2: 0.5,
      wireAwg: '20 AWG',
      wireColorIso: 'White / Black (2-Core Screened)',
      shieldSpec: '100% Foil + Braid Shield (ECU Grounded)',
      branchLengthM: 1.75,
      boardXMm: 505,
      boardYMm: 135,
      isOemSensorOrActuator: true,
      oemConnectorName: 'Bosch JPT 2-Way Knock Connector (IP67)',
      oemCrimpSpec: 'JPT 2.8 mm Gold-Plated Contact (0.5 mm²)',
      supersealConnectorName: 'TE AMP Superseal 1.5 · 2-Way (282080-1)',
      supersealCrimpSpec: 'AMP 282110-1 + Yellow Seal',
      deutschConnectorName: 'Deutsch DTM06-2S (Size 20)',
      deutschCrimpSpec: 'Solid Socket 0462-201-20141',
      notes: 'Torque Bosch donut knock sensor to exactly 20 N·m (ISO 898-1 M8) on clean block boss.',
    },
    {
      id: 'efi-fuel-pump',
      subsystem: 'fuel',
      deviceName: 'High-Pressure EFI Fuel Pump & Lift Pump',
      ecuPinRef: 'PDM OUT-01 / 25A Relay',
      pinList: '1: +12V Switched (20 A), 2: Dedicated Gnd Return',
      signalType: 'Continuous DC 14–18 A',
      wireAreaMm2: 2.5,
      wireAwg: '14 AWG',
      wireColorIso: 'Pink-Blk (+12V) / Black (Gnd)',
      shieldSpec: 'Unshielded FLRY-B / Spec 55 (2.5 mm²)',
      branchLengthM: 3.4,
      boardXMm: 140,
      boardYMm: 310,
      isOemSensorOrActuator: false,
      oemConnectorName: 'TE AMP Superseal 1.5 (Split Pair) / Metri-Pack 280 2-Way',
      oemCrimpSpec: 'Metri-Pack 280 (30 A, 2.5 mm²) + Blue Seal',
      supersealConnectorName: 'TE AMP Superseal 1.5 · 2-Way (Dual-Pin or 280 Sealed >14 A)',
      supersealCrimpSpec: 'Note: Superseal 1.5 max 14 A/pin — use Metri-Pack 280 / DTP for >14 A pump',
      deutschConnectorName: 'Deutsch DTP06-2S (Size 12 · 25 A)',
      deutschCrimpSpec: 'Solid Socket 0462-203-12141 · HDT-48-00',
      notes: 'Keep voltage drop < 0.35 V at pump terminals to maintain full flow at boost pressure.',
    },
    {
      id: 'rad-fan-branch',
      subsystem: 'power-can',
      deviceName: 'Spal Radiator Fan & Auxiliary Relay Branch',
      ecuPinRef: 'PDM OUT-02 / 30A Relay',
      pinList: '1: +12V Fan Feed (22 A), 2: Chassis Gnd',
      signalType: 'High-Inrush Inductive Motor',
      wireAreaMm2: 4.0,
      wireAwg: '12 AWG',
      wireColorIso: 'Blue-Red (+12V) / Black (Gnd)',
      shieldSpec: 'Unshielded XLPO / Spec 55 (4.0 mm²)',
      branchLengthM: 2.6,
      boardXMm: 650,
      boardYMm: 120,
      isOemSensorOrActuator: false,
      oemConnectorName: 'Delphi Metri-Pack 280 Sealed 2-Way (30 A)',
      oemCrimpSpec: 'Metri-Pack 280 (3.0–4.0 mm²) · Grey Seal',
      supersealConnectorName: 'Delphi Metri-Pack 280 Sealed 2-Way (High-Current Partner to Superseal)',
      supersealCrimpSpec: 'Metri-Pack 280 (30 A, 4.0 mm²) — exceeds Superseal 14 A limit',
      deutschConnectorName: 'Deutsch DTP06-2S (Size 12 · 25 A) / DTHD Size 8',
      deutschCrimpSpec: 'Solid Socket 0462-203-12141 / Hex Indenter',
      notes: 'Use soft-start PWM on PDM or 40 A Maxi-fuse to survive 45 A fan startup inrush.',
    },
    {
      id: 'chassis-lights-wipers',
      subsystem: 'power-can',
      deviceName: 'Chassis Lighting, Wipers & Rain Light Sub-Loom',
      ecuPinRef: 'PDM OUT-03..06 / Fusebox',
      pinList: '1: Side, 2: Dip, 3: Main, 4: FIA Rain, 5: Wiper, 6: Gnd',
      signalType: 'Switched +12 V (5–10 A per pin)',
      wireAreaMm2: 1.5,
      wireAwg: '16 AWG',
      wireColorIso: 'BS AU7 Multi-Colour (Blu/Wht, Red, Grn)',
      shieldSpec: 'Thin-Wall FLRY-B inside Braided PET / DR-25',
      branchLengthM: 2.8,
      boardXMm: 220,
      boardYMm: 115,
      isOemSensorOrActuator: false,
      oemConnectorName: 'TE AMP Superseal 1.5 · 6-Way (282090-1)',
      oemCrimpSpec: 'AMP 282110-1 (0.75–1.5 mm²) + Yellow Seal · AMP 58583-1',
      supersealConnectorName: 'TE AMP Superseal 1.5 · 6-Way (282090-1)',
      supersealCrimpSpec: 'AMP 282110-1 (0.75–1.5 mm²) + Yellow Seal · AMP 58583-1',
      deutschConnectorName: 'Deutsch DT06-6S (Size 16 · 13 A/pin)',
      deutschCrimpSpec: 'Solid Socket 0462-201-16141 · HDT-48-00',
      notes: 'Quick-disconnect nose/rear-clip connector for fast body removal.',
    },
    {
      id: 'can-bus-dash',
      subsystem: 'power-can',
      deviceName: 'CAN Bus (ECU ↔ Dash ↔ PDM ↔ GPS)',
      ecuPinRef: 'ECU CAN1H / CAN1L',
      pinList: '1: +12V Ign, 2: Gnd, 3: CAN-H, 4: CAN-L',
      signalType: 'ISO 11898-2 Differential 1 Mbps',
      wireAreaMm2: 0.5,
      wireAwg: '20 AWG',
      wireColorIso: 'Yellow (CAN-H) / Green (CAN-L) Twisted',
      shieldSpec: 'Twisted Pair 33 twists/m (120 Ω ends)',
      branchLengthM: 2.2,
      boardXMm: 185,
      boardYMm: 215,
      isOemSensorOrActuator: false,
      oemConnectorName: 'TE AMP Superseal 1.5 · 4-Way (282088-1)',
      oemCrimpSpec: 'AMP 282110-1 (0.5 mm²) + Yellow Seal',
      supersealConnectorName: 'TE AMP Superseal 1.5 · 4-Way (282088-1)',
      supersealCrimpSpec: 'AMP 282110-1 (0.5 mm²) + Yellow Seal',
      deutschConnectorName: 'Deutsch DTM06-4S (Size 20)',
      deutschCrimpSpec: 'Solid Socket 0462-201-20141 · AFM8',
      notes: 'Verify 60 Ω total bus resistance across CAN-H & CAN-L with power OFF (two 120 Ω resistors).',
    },
    {
      id: 'fia-kill-alternator',
      subsystem: 'power-can',
      deviceName: 'FIA 6-Pole Kill Switch & Alternator Dump Resistor',
      ecuPinRef: 'Battery Main / Ign Relay / 3 Ω 50 W Dump',
      pinList: 'Main B+/B-, Pin 1: Ign Cut, Pin 2: 3 Ω 50 W Alt Dump',
      signalType: 'Master Isolator + Load-Dump Protection',
      wireAreaMm2: 2.5,
      wireAwg: '14 AWG (Aux) + Main',
      wireColorIso: 'Red (B+) / White (Ign Cut) / Org (Dump)',
      shieldSpec: 'Heat-Resistant Silicone Sleeving on 3 Ω Resistor',
      branchLengthM: 1.9,
      boardXMm: 310,
      boardYMm: 205,
      isOemSensorOrActuator: false,
      oemConnectorName: 'M10 Tinned Cu Ring Lugs + 6.3 mm Locking Lucar',
      oemCrimpSpec: 'DIN 46234 Hydraulic Hex Crimp + Adhesive Heat-Shrink',
      supersealConnectorName: 'M10 Tinned Cu Ring Lugs + AMP Superseal 1.5 2-Way (Ign Cut)',
      supersealCrimpSpec: 'DIN 46234 Hex Crimp + AMP 282110-1',
      deutschConnectorName: 'M10 Tinned Cu Ring Lugs + Deutsch DT06-2S (Ign Cut)',
      deutschCrimpSpec: 'DIN 46234 Hex Crimp + Deutsch Size 16',
      notes: 'Mandatory FIA App. J Art. 253.13: kills engine AND dumps alternator spike to ground via 3 Ω resistor.',
    },
  ];
}

export function calculateMotorsportPinoutSheet(
  channels: MotorsportPinoutChannel[],
  architecture: ConnectorArchitectureId
): PinoutSheetResult {
  const SERVICE_LOOP_FACTOR = 1.12; // +12% for service loops, transitions & stripping
  const rows: ResolvedPinoutRow[] = channels.map((ch) => {
    let activeConnector = ch.deutschConnectorName;
    let activeCrimpToolAndContact = ch.deutschCrimpSpec;
    let connectorFamilyTag: ResolvedPinoutRow['connectorFamilyTag'] = 'Deutsch';

    if (ch.id === 'fia-kill-alternator') {
      connectorFamilyTag = 'Ring / Stud';
    }

    if (architecture === 'mixed-superseal-oem') {
      if (ch.isOemSensorOrActuator) {
        activeConnector = ch.oemConnectorName;
        activeCrimpToolAndContact = ch.oemCrimpSpec;
        connectorFamilyTag = 'OEM';
      } else {
        activeConnector = ch.supersealConnectorName;
        activeCrimpToolAndContact = ch.supersealCrimpSpec;
        connectorFamilyTag = ch.id === 'fia-kill-alternator' ? 'Ring / Stud' : 'Superseal 1.5';
      }
    } else if (architecture === 'deutsch-plus-oem-engine') {
      if (ch.isOemSensorOrActuator) {
        activeConnector = ch.oemConnectorName;
        activeCrimpToolAndContact = ch.oemCrimpSpec;
        connectorFamilyTag = 'OEM';
      } else {
        activeConnector = ch.deutschConnectorName;
        activeCrimpToolAndContact = ch.deutschCrimpSpec;
        connectorFamilyTag = ch.id === 'fia-kill-alternator' ? 'Ring / Stud' : 'Deutsch';
      }
    } else {
      activeConnector = ch.deutschConnectorName;
      activeCrimpToolAndContact = ch.deutschCrimpSpec;
      connectorFamilyTag = ch.id === 'fia-kill-alternator' ? 'Ring / Stud' : 'Deutsch';
    }

    const pinCount = Math.max(2, ch.pinList.split(',').length);
    const cutLengthMm = Math.round(ch.branchLengthM * 1000 * SERVICE_LOOP_FACTOR);
    // Approximate wire mass (Cu + ETFE insulation): ~11.5 g/m per mm^2
    const estimatedMassG =
      Math.round(pinCount * (cutLengthMm / 1000) * Math.max(0.35, ch.wireAreaMm2) * 11.5);

    return {
      ...ch,
      activeConnector,
      activeCrimpToolAndContact,
      connectorFamilyTag,
      cutLengthMm,
      estimatedMassG,
    };
  });

  // Aggregate Connector BOM
  const bomMap = new Map<string, ConnectorBomSummaryRow>();
  let totalWireLengthM = 0;
  let totalMassG = 0;
  let sumWireAreaInTrunkMm2 = 0;
  let oemCount = 0;
  let supersealCount = 0;
  let deutschCount = 0;

  for (const r of rows) {
    const pinCount = Math.max(2, r.pinList.split(',').length);
    totalWireLengthM += (r.cutLengthMm / 1000) * pinCount;
    totalMassG += r.estimatedMassG;
    // Approximate outer wire cross-sectional area including insulation (~2.8x Cu area)
    sumWireAreaInTrunkMm2 += pinCount * (Math.max(0.5, r.wireAreaMm2) * 2.8 + 0.6);

    if (r.connectorFamilyTag === 'OEM') oemCount += 1;
    else if (r.connectorFamilyTag === 'Superseal 1.5') supersealCount += 1;
    else if (r.connectorFamilyTag === 'Deutsch') deutschCount += 1;

    const existing = bomMap.get(r.activeConnector);
    if (existing) {
      existing.quantity += 1;
      existing.totalPins += pinCount;
    } else {
      bomMap.set(r.activeConnector, {
        connectorName: r.activeConnector,
        family: r.connectorFamilyTag,
        crimpSpec: r.activeCrimpToolAndContact,
        quantity: 1,
        totalPins: pinCount,
      });
    }
  }

  // Concentric twisting packing factor ~0.72 -> D = 2 * sqrt(A_total / (0.72 * pi))
  const trunkBundleDiaMm = Math.max(
    6,
    2 * Math.sqrt(sumWireAreaInTrunkMm2 / (0.72 * Math.PI))
  );
  const trunkMinBendRadiusMm = trunkBundleDiaMm * 8; // MIL-W-5088L / Spec 55 DR-25 trunk

  const dr25Options = [
    { label: 'DR-25-1/2 (12.7 mm exp / 6.4 mm rec)', maxDia: 10.5 },
    { label: 'DR-25-3/4 (19.1 mm exp / 9.5 mm rec)', maxDia: 16.0 },
    { label: 'DR-25-1 (25.4 mm exp / 12.7 mm rec)', maxDia: 21.5 },
    { label: 'DR-25-1-1/2 (38.1 mm exp / 19.1 mm rec)', maxDia: 32.5 },
    { label: 'DR-25-2 (50.8 mm exp / 25.4 mm rec)', maxDia: 44.0 },
  ];
  const recommendedDr25Sleeve =
    dr25Options.find((o) => trunkBundleDiaMm <= o.maxDia)?.label ??
    dr25Options[dr25Options.length - 1].label;

  return {
    rows,
    bom: Array.from(bomMap.values()),
    totalWireLengthM: Number(totalWireLengthM.toFixed(1)),
    totalLoomMassKg: Number((totalMassG / 1000).toFixed(2)),
    trunkBundleDiaMm: Number(trunkBundleDiaMm.toFixed(1)),
    trunkMinBendRadiusMm: Number(trunkMinBendRadiusMm.toFixed(0)),
    recommendedDr25Sleeve,
    oemCount,
    supersealCount,
    deutschCount,
  };
}

export function getColdCrankAssumptionRows(
  input: ColdCrankInput,
  verified = false
): EngineeringAssumptionRow[] {
  const src: 'verified' | 'assumed' = verified ? 'verified' : 'assumed';
  const insTempC = getInsulationMaxTempC(input.insulationClass);
  const archLabel =
    input.connectorArchitecture === 'mixed-superseal-oem'
      ? 'Mixed AMP Superseal 1.5 + OEM Sensors'
      : input.connectorArchitecture === 'deutsch-plus-oem-engine'
        ? 'Deutsch Chassis + OEM Engine Sensors'
        : 'Full Deutsch Motorsport (DTM/DT/DTP/AS)';

  return [
    {
      parameter: 'Conductor Material Grade',
      symbol: 'Cu-ETP',
      value: 'ρ₂₀ = 1.724×10⁻⁸ Ω·m',
      siUnit: 'Ω·m',
      standard: 'IEC 60228 / ISO 6722-1',
      source: 'constant',
    },
    {
      parameter: 'Cable Insulation Thermal Class',
      symbol: 'T_max',
      value: `${(insTempC + 273.15).toFixed(2)} (${insTempC} °C)`,
      siUnit: 'K',
      standard: 'ISO 6722-1 / SAE J1127',
      source: src,
    },
    {
      parameter: 'Cold-Crank Ambient Temperature',
      symbol: 'T_cold',
      value: `${(input.coldCrankAmbientTempC + 273.15).toFixed(2)} (${input.coldCrankAmbientTempC} °C)`,
      siUnit: 'K',
      standard: 'SAE J537 / EN 50342-1',
      source: src,
    },
    {
      parameter: 'Engine-Bay Continuous Ambient',
      symbol: 'T_bay',
      value: `${(input.engineBayAmbientTempC + 273.15).toFixed(2)} (${input.engineBayAmbientTempC} °C)`,
      siUnit: 'K',
      standard: 'ISO 6722-1 / SAE J1128',
      source: src,
    },
    {
      parameter: 'Max Starter / Alternator V-Drop',
      symbol: 'ΔV_max',
      value: `${input.systemNominalV === 24 ? '1.60 / 0.60' : '0.80 / 0.30'}`,
      siUnit: 'V',
      standard: 'SAE J541 / Bosch',
      source: 'constant',
    },
    {
      parameter: 'Min Bend Radius (Power / Trunk)',
      symbol: 'R_bend',
      value: '6×OD (Power) / 8×OD (DR-25)',
      siUnit: 'mm',
      standard: 'ISO 6722-1 / MIL-W-5088L',
      source: 'constant',
    },
    {
      parameter: 'Connector Architecture Profile',
      symbol: 'Conn',
      value: archLabel,
      siUnit: 'IP67',
      standard: 'IEC 60529 / SAE AS39029',
      source: src,
    },
  ];
}
