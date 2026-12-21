import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type PlasmaUnitPresetId = 'gys-45-ct' | 'rtech-p50cnc' | 'custom-blowback';

export type FixtureTableGridId =
  | '16mm-50grid'
  | '16mm-100grid'
  | '5-8in-2in-grid'
  | 'flat-clamp';

export type GantryBeamSectionId =
  | 'alu-40x80'
  | 'alu-45x90'
  | 'steel-50x50x2'
  | 'steel-60x40x2';

export type BeltDriveSpecId = 'htd-5m-20t-15mm' | 'gt2-3m-20t-15mm';

export type CncControllerArchId =
  | 'ethernet-linuxcnc-mesa'
  | 'ethernet-fluidnc'
  | 'offline-24v-standalone';

export type PlasmaTrayMaterialId = 'ss304-1.5mm' | 'galv-1.6mm' | 'mild-2.0mm';

export interface PlasmaCutterSpec {
  id: PlasmaUnitPresetId;
  brand: string;
  model: string;
  shortName: string;
  ignitionType: 'Non-HF Blowback Pilot Arc' | 'HF Start (Shielding Required)';
  isNonHf: boolean;
  supplySpec: string;
  ampsMin: number;
  ampsMax: number;
  dutyCycleNote: string;
  airFlowMinLpm: number;
  airFlowMaxLpm: number;
  airPressureMinBar: number;
  airPressureMaxBar: number;
  cleanCutMildMm: number;
  pierceMaxMildMm: number;
  cncInterfaceNote: string;
  recommendedTorch: string;
  torchBarrelDiaMm: number;
  voltageDividerRatio: number;
}

export const PLASMA_UNIT_PRESETS: Record<PlasmaUnitPresetId, PlasmaCutterSpec> = {
  'gys-45-ct': {
    id: 'gys-45-ct',
    brand: 'GYS',
    model: 'GYS Cutter 45 CT (with Analog CNC Kit Ref. 039988)',
    shortName: 'GYS Cutter 45 CT',
    ignitionType: 'Non-HF Blowback Pilot Arc',
    isNonHf: true,
    supplySpec: '230 V 1-Phase (FV 85–265 V, 16 A–32 A)',
    ampsMin: 15,
    ampsMax: 45,
    dutyCycleNote: '41 A @ 60% duty cycle (40 °C, 230 V)',
    airFlowMinLpm: 115,
    airFlowMaxLpm: 185,
    airPressureMinBar: 5.5,
    airPressureMaxBar: 7.0,
    cleanCutMildMm: 15,
    pierceMaxMildMm: 12,
    cncInterfaceNote:
      'Pre-wired rear hatch for optional GYS Analog CNC Kit (Ref. 039988): Torch Start, Arc Transfer OK & divided voltage.',
    recommendedTorch: 'Straight Machine Torch (MT-45 / IPTM-compatible central connector)',
    torchBarrelDiaMm: 35,
    voltageDividerRatio: 50,
  },
  'rtech-p50cnc': {
    id: 'rtech-p50cnc',
    brand: 'R-Tech',
    model: 'R-Tech P50CNC (Dedicated UK CNC Package)',
    shortName: 'R-Tech P50CNC',
    ignitionType: 'Non-HF Blowback Pilot Arc',
    isNonHf: true,
    supplySpec: '230 V 1-Phase (32 A Commando for full 50 A output)',
    ampsMin: 15,
    ampsMax: 50,
    dutyCycleNote: '50 A @ 60% duty cycle (40 °C)',
    airFlowMinLpm: 100,
    airFlowMaxLpm: 120,
    airPressureMinBar: 4.1,
    airPressureMaxBar: 4.8,
    cleanCutMildMm: 15,
    pierceMaxMildMm: 12,
    cncInterfaceNote:
      'Built-in rear aviation socket: Pins 1–2 Torch Start, Pins 9–10 Arc OK, Pins 6(+)/4(-) 50:1 Divided Arc Voltage.',
    recommendedTorch: 'UPM-105 / IPTM-60 Straight Machine Torch',
    torchBarrelDiaMm: 35,
    voltageDividerRatio: 50,
  },
  'custom-blowback': {
    id: 'custom-blowback',
    brand: 'Generic',
    model: 'Custom 40–60 A Non-HF Blowback CNC Unit',
    shortName: 'Custom Blowback',
    ignitionType: 'Non-HF Blowback Pilot Arc',
    isNonHf: true,
    supplySpec: '230 V 1-Phase',
    ampsMin: 15,
    ampsMax: 50,
    dutyCycleNote: 'Check unit manual @ 40 °C',
    airFlowMinLpm: 110,
    airFlowMaxLpm: 160,
    airPressureMinBar: 4.5,
    airPressureMaxBar: 6.0,
    cleanCutMildMm: 12,
    pierceMaxMildMm: 10,
    cncInterfaceNote: 'Use dry-contact Torch Start, Arc OK feedback, and 50:1 isolated divider if adding THC.',
    recommendedTorch: 'IPTM-60 / Straight Machine Torch',
    torchBarrelDiaMm: 35,
    voltageDividerRatio: 50,
  },
};

export interface FixtureGridSpec {
  id: FixtureTableGridId;
  label: string;
  holeDiaMm: number;
  pinDiaMm: number;
  pitchMm: number;
}

export const FIXTURE_GRIDS: Record<FixtureTableGridId, FixtureGridSpec> = {
  '16mm-50grid': {
    id: '16mm-50grid',
    label: 'System 16 (Ø16 mm on 50 mm Grid)',
    holeDiaMm: 16.0,
    pinDiaMm: 15.85,
    pitchMm: 50.0,
  },
  '16mm-100grid': {
    id: '16mm-100grid',
    label: 'System 16 Economy (Ø16 mm on 100 mm Grid)',
    holeDiaMm: 16.0,
    pinDiaMm: 15.85,
    pitchMm: 100.0,
  },
  '5-8in-2in-grid': {
    id: '5-8in-2in-grid',
    label: 'Imperial 5/8" (Ø15.88 mm on 2" / 50.8 mm Grid)',
    holeDiaMm: 15.88,
    pinDiaMm: 15.72,
    pitchMm: 50.8,
  },
  'flat-clamp': {
    id: 'flat-clamp',
    label: 'Flat Bench / Edge-Clamp Feet (No Pins)',
    holeDiaMm: 12.0,
    pinDiaMm: 0,
    pitchMm: 50.0,
  },
};

export interface GantryBeamSpec {
  id: GantryBeamSectionId;
  label: string;
  material: 'Aluminium 6063-T5' | 'Mild Steel S235';
  eMpa: number;
  widthMm: number;
  heightMm: number;
  ixMm4: number;
  massPerMeterKg: number;
}

export const GANTRY_BEAM_SECTIONS: Record<GantryBeamSectionId, GantryBeamSpec> = {
  'alu-40x80': {
    id: 'alu-40x80',
    label: '40 × 80 mm Heavy T-Slot Aluminium (Vertical)',
    material: 'Aluminium 6063-T5',
    eMpa: 69000,
    widthMm: 40,
    heightMm: 80,
    ixMm4: 660000,
    massPerMeterKg: 2.85,
  },
  'alu-45x90': {
    id: 'alu-45x90',
    label: '45 × 90 mm Heavy T-Slot Aluminium (Vertical)',
    material: 'Aluminium 6063-T5',
    eMpa: 69000,
    widthMm: 45,
    heightMm: 90,
    ixMm4: 1120000,
    massPerMeterKg: 3.72,
  },
  'steel-50x50x2': {
    id: 'steel-50x50x2',
    label: '50 × 50 × 2.0 mm Steel RHS Box',
    material: 'Mild Steel S235',
    eMpa: 200000,
    widthMm: 50,
    heightMm: 50,
    ixMm4: 147968,
    massPerMeterKg: 2.95,
  },
  'steel-60x40x2': {
    id: 'steel-60x40x2',
    label: '60 × 40 × 2.0 mm Steel RHS (60 mm Vertical)',
    material: 'Mild Steel S235',
    eMpa: 200000,
    widthMm: 40,
    heightMm: 60,
    ixMm4: 184800,
    massPerMeterKg: 2.95,
  },
};

export interface BeltDriveSpec {
  id: BeltDriveSpecId;
  label: string;
  pitchMm: number;
  pulleyTeeth: number;
  beltWidthMm: number;
  maxWorkingTensionN: number;
}

export const BELT_DRIVE_SPECS: Record<BeltDriveSpecId, BeltDriveSpec> = {
  'htd-5m-20t-15mm': {
    id: 'htd-5m-20t-15mm',
    label: 'HTD 5M · 15 mm Wide Polyurethane/Steel · 20T Pulley',
    pitchMm: 5.0,
    pulleyTeeth: 20,
    beltWidthMm: 15,
    maxWorkingTensionN: 320,
  },
  'gt2-3m-20t-15mm': {
    id: 'gt2-3m-20t-15mm',
    label: 'GT2 3M · 15 mm Wide Fiberglass/Neoprene · 20T Pulley',
    pitchMm: 3.0,
    pulleyTeeth: 20,
    beltWidthMm: 15,
    maxWorkingTensionN: 210,
  },
};

export interface CncControllerSpec {
  id: CncControllerArchId;
  label: string;
  isolationNote: string;
}

export const CNC_CONTROLLER_SPECS: Record<CncControllerArchId, CncControllerSpec> = {
  'ethernet-linuxcnc-mesa': {
    id: 'ethernet-linuxcnc-mesa',
    label: 'Ethernet Mesa 7i96S + LinuxCNC QtPlasmaC (24 V Inputs)',
    isolationNote: 'Transformer-isolated Ethernet + 24 V opto inputs + ready for Mesa THCAD arc-voltage THC.',
  },
  'ethernet-fluidnc': {
    id: 'ethernet-fluidnc',
    label: 'Ethernet / Wi-Fi FluidNC + 24 V Opto-Isolated Breakout',
    isolationNote: 'Compact DIN-rail enclosed controller; pair with isolated Arc OK + Torch Start relay.',
  },
  'offline-24v-standalone': {
    id: 'offline-24v-standalone',
    label: 'Standalone SD-Card Plasma Controller (No Garage Laptop Needed)',
    isolationNote: 'Self-contained pendant in steel box; zero USB cable drop risk.',
  },
};

export interface CncPlasmaTableInput {
  plasmaUnitId: PlasmaUnitPresetId;
  cutWidthMm: number;
  cutDepthMm: number;
  zTravelMm: number;
  fixtureTableLengthMm: number;
  fixtureTableWidthMm: number;
  fixtureGridId: FixtureTableGridId;
  beamSectionId: GantryBeamSectionId;
  beltDriveId: BeltDriveSpecId;
  controllerId: CncControllerArchId;
  trayMaterialId: PlasmaTrayMaterialId;
  waterFillDepthMm: number;
  slatPitchMm: number;
  slatHeightMm: number;
  slatThickMm: number;
  torchBarrelDiaMm: number;
  rapidSpeedMmMin: number;
  targetCutSpeedMmMin: number;
  compressorFadLpm: number;
  compressorTankL: number;
  microstepDiv: 8 | 16;
  dualYSyncMode: 'rear-cross-shaft' | 'dual-nema23-autosquare';
  includeThcHardware: boolean;
}

export interface CncPlasmaCutItem {
  itemNo: number;
  partName: string;
  qty: number;
  material: string;
  dimensionsMm: string;
  notes: string;
}

export interface CncPlasmaTableResult {
  plasmaSpec: PlasmaCutterSpec;
  gridSpec: FixtureGridSpec;
  beamSpec: GantryBeamSpec;
  beltSpec: BeltDriveSpec;
  controllerSpec: CncControllerSpec;
  // Envelope & Drop-On Geometry
  waterTrayInnerWidthMm: number;
  waterTrayInnerDepthMm: number;
  waterTrayOuterWidthMm: number;
  waterTrayOuterDepthMm: number;
  waterTrayHeightMm: number;
  gantryRailSpanXMm: number;
  gantryRailLengthYMm: number;
  gantryOuterFootprintXMm: number;
  gantryOuterFootprintYMm: number;
  locatorPinSpanXMm: number;
  locatorPinSpanYMm: number;
  fitsOnWeldingTable: boolean;
  tableMarginXMm: number;
  tableMarginYMm: number;
  // Water Tray & Slats
  slatCount: number;
  waterVolumeLitres: number;
  waterMassKg: number;
  trayDryMassKg: number;
  gantryLiftMassKg: number;
  // Motion & Structural Math
  travelPerRevMm: number;
  stepResolutionMm: number;
  stepperRpmAtRapid: number;
  stepperRpmAtCut: number;
  accelForceN: number;
  requiredPulleyTorqueNm: number;
  beltTensionUtilPct: number;
  bridgeDeflectionMm: number;
  // Air & Power Sizing
  airHeadroomPct: number;
  continuousCutSecondsPerTank: number;
  warnings: string[];
  cutList: CncPlasmaCutItem[];
  buildSteps: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultCncPlasmaTableInput(): CncPlasmaTableInput {
  return {
    plasmaUnitId: 'rtech-p50cnc',
    cutWidthMm: 600,
    cutDepthMm: 600,
    zTravelMm: 100,
    fixtureTableLengthMm: 1200,
    fixtureTableWidthMm: 800,
    fixtureGridId: '16mm-50grid',
    beamSectionId: 'alu-40x80',
    beltDriveId: 'htd-5m-20t-15mm',
    controllerId: 'ethernet-linuxcnc-mesa',
    trayMaterialId: 'ss304-1.5mm',
    waterFillDepthMm: 35,
    slatPitchMm: 50,
    slatHeightMm: 45,
    slatThickMm: 2.0,
    torchBarrelDiaMm: 35,
    rapidSpeedMmMin: 6000,
    targetCutSpeedMmMin: 2400,
    compressorFadLpm: 240,
    compressorTankL: 100,
    microstepDiv: 16,
    dualYSyncMode: 'dual-nema23-autosquare',
    includeThcHardware: false,
  };
}

function snapSpanToGrid(minRequiredMm: number, pitchMm: number): number {
  return Math.ceil(minRequiredMm / pitchMm) * pitchMm;
}

export function calculateCncPlasmaTable(
  input: CncPlasmaTableInput,
  _unit: UnitSystem = 'mm'
): CncPlasmaTableResult {
  const plasmaSpec = PLASMA_UNIT_PRESETS[input.plasmaUnitId];
  const gridSpec = FIXTURE_GRIDS[input.fixtureGridId];
  const beamSpec = GANTRY_BEAM_SECTIONS[input.beamSectionId];
  const beltSpec = BELT_DRIVE_SPECS[input.beltDriveId];
  const controllerSpec = CNC_CONTROLLER_SPECS[input.controllerId];

  const cutW = Math.max(350, Math.min(1000, input.cutWidthMm));
  const cutD = Math.max(350, Math.min(1000, input.cutDepthMm));
  const zTravel = Math.max(60, Math.min(160, input.zTravelMm));

  // Water tray: +25 mm per side clearance past active torch cut travel
  const traySideClearanceMm = 25;
  const waterTrayInnerWidthMm = cutW + 2 * traySideClearanceMm;
  const waterTrayInnerDepthMm = cutD + 2 * traySideClearanceMm;
  const trayWallThickMm = input.trayMaterialId === 'mild-2.0mm' ? 2.0 : input.trayMaterialId === 'galv-1.6mm' ? 1.6 : 1.5;
  const trayLipMm = 18;
  const waterTrayOuterWidthMm = Math.round(waterTrayInnerWidthMm + 2 * trayWallThickMm + 2 * trayLipMm);
  const waterTrayOuterDepthMm = Math.round(waterTrayInnerDepthMm + 2 * trayWallThickMm + 2 * trayLipMm);

  const slatH = Math.max(30, Math.min(75, input.slatHeightMm));
  const waterFill = Math.max(20, Math.min(slatH - 5, input.waterFillDepthMm));
  const waterTrayHeightMm = slatH + 22;

  // Gantry rail geometry: carriage width 110 mm + endstop/bearing margin 40 mm
  const carriageEnvelopeMm = 110;
  const endClearanceMm = 40;
  const minRailSpanX = cutW + carriageEnvelopeMm + endClearanceMm;
  const minRailLenY = cutD + carriageEnvelopeMm + endClearanceMm;

  // Snap locator pin span to fixture table grid pitch so Ø16 mm pins drop cleanly into holes
  const pitch = gridSpec.pitchMm;
  const locatorPinSpanXMm = Number(snapSpanToGrid(minRailSpanX, pitch).toFixed(1));
  const locatorPinSpanYMm = Number(snapSpanToGrid(minRailLenY, pitch).toFixed(1));

  const gantryRailSpanXMm = locatorPinSpanXMm;
  const gantryRailLengthYMm = locatorPinSpanYMm;
  const footMarginMm = 36;
  const gantryOuterFootprintXMm = Math.round(locatorPinSpanXMm + footMarginMm);
  const gantryOuterFootprintYMm = Math.round(locatorPinSpanYMm + footMarginMm);

  // Check welding table fit (can rotate 90° if length/width swapped)
  const tblL = Math.max(600, input.fixtureTableLengthMm);
  const tblW = Math.max(500, input.fixtureTableWidthMm);
  const fitNormal = gantryOuterFootprintXMm <= tblL && gantryOuterFootprintYMm <= tblW;
  const fitRotated = gantryOuterFootprintYMm <= tblL && gantryOuterFootprintXMm <= tblW;
  const fitsOnWeldingTable = fitNormal || fitRotated;
  const tableMarginXMm = Number((Math.max(tblL, tblW) - Math.max(gantryOuterFootprintXMm, gantryOuterFootprintYMm)).toFixed(0));
  const tableMarginYMm = Number((Math.min(tblL, tblW) - Math.min(gantryOuterFootprintXMm, gantryOuterFootprintYMm)).toFixed(0));

  // Slats & Water Mass
  const slatPitch = Math.max(35, Math.min(100, input.slatPitchMm));
  const slatThick = Math.max(1.5, Math.min(4.0, input.slatThickMm));
  const slatCount = Math.max(5, Math.floor(waterTrayInnerDepthMm / slatPitch) - 1);
  const slatMetalVolMm3 = slatCount * waterTrayInnerWidthMm * slatH * slatThick;

  const rhoSteelKgMm3 = 7.85e-6;
  const trayFloorAndWallsAreaMm2 =
    waterTrayInnerWidthMm * waterTrayInnerDepthMm +
    2 * (waterTrayInnerWidthMm + waterTrayInnerDepthMm) * waterTrayHeightMm +
    2 * (waterTrayInnerWidthMm + waterTrayInnerDepthMm) * trayLipMm;
  const trayDryMassKg =
    trayFloorAndWallsAreaMm2 * trayWallThickMm * rhoSteelKgMm3 + slatMetalVolMm3 * rhoSteelKgMm3;

  const waterVolumeLitres = (waterTrayInnerWidthMm * waterTrayInnerDepthMm * waterFill) / 1e6;
  const waterMassKg = waterVolumeLitres * 1.0;

  // Moving gantry & lift weight estimate
  const bridgeMassKg = (gantryRailSpanXMm / 1000) * beamSpec.massPerMeterKg;
  const sideRailMassKg = 2 * (gantryRailLengthYMm / 1000) * 2.85; // 40x80 or rail base frames
  const zAxisAndCarriageKg = 4.6; // Z leadscrew stage + floating head + magnetic breakaway + machine torch head
  const hardwareAndSteppersKg = 5.4; // 3x NEMA 23 (~1.05 kg ea) + brackets + pins + drag chain
  const gantryLiftMassKg = bridgeMassKg + sideRailMassKg + zAxisAndCarriageKg + hardwareAndSteppersKg;

  // X-Bridge deflection under carriage load + beam self-weight
  const F_carN = zAxisAndCarriageKg * 9.80665;
  const wNPerMm = (beamSpec.massPerMeterKg * 9.80665) / 1000;
  const bridgeDeflectionMm =
    (F_carN * Math.pow(gantryRailSpanXMm, 3)) / (48 * beamSpec.eMpa * beamSpec.ixMm4) +
    (5 * wNPerMm * Math.pow(gantryRailSpanXMm, 4)) / (384 * beamSpec.eMpa * beamSpec.ixMm4);

  // Belt Drive Kinematics
  const travelPerRevMm = beltSpec.pitchMm * beltSpec.pulleyTeeth;
  const stepsPerRev = 200 * input.microstepDiv;
  const stepResolutionMm = travelPerRevMm / stepsPerRev;
  const stepperRpmAtRapid = input.rapidSpeedMmMin / travelPerRevMm;
  const stepperRpmAtCut = input.targetCutSpeedMmMin / travelPerRevMm;

  // Dynamic Y acceleration check (worst-case moving bridge mass = bridge + carriage + 1 Y stepper)
  const movedYMassKg = bridgeMassKg + zAxisAndCarriageKg + 1.2;
  const targetAccelMmS2 = 2000; // 2.0 m/s^2 crisp plasma cornering accel (~0.2g)
  const frictionAllowanceN = movedYMassKg * 9.80665 * 0.08;
  const accelForceN = movedYMassKg * (targetAccelMmS2 / 1000) + frictionAllowanceN;
  const pulleyRadiusM = travelPerRevMm / (2 * Math.PI * 1000);
  const perMotorForceN = input.dualYSyncMode === 'dual-nema23-autosquare' ? accelForceN / 2 : accelForceN;
  const requiredPulleyTorqueNm = (perMotorForceN * pulleyRadiusM) / 0.9;
  const beltTensionUtilPct = (perMotorForceN / beltSpec.maxWorkingTensionN) * 100;

  // Air Compressor Sizing Check (FAD & tank drawdown reserve at 6-7 bar -> 4.5 bar cut)
  const avgRequiredAirLpm = (plasmaSpec.airFlowMinLpm + plasmaSpec.airFlowMaxLpm) / 2;
  const airHeadroomPct = ((input.compressorFadLpm - plasmaSpec.airFlowMaxLpm) / plasmaSpec.airFlowMaxLpm) * 100;
  // Tank buffer from 8 bar cut-in down to 5.5 bar (approx 2.5 bar usable storage)
  const usableTankLitresAtAtm = Math.max(20, input.compressorTankL) * 2.5;
  const netDeficitLpm = Math.max(0, plasmaSpec.airFlowMaxLpm - input.compressorFadLpm);
  const continuousCutSecondsPerTank =
    netDeficitLpm > 0 ? (usableTankLitresAtAtm / netDeficitLpm) * 60 : 600;

  // Warnings
  const warnings: string[] = [];
  if (!fitsOnWeldingTable) {
    warnings.push(
      `Drop-on footprint (${gantryOuterFootprintXMm} × ${gantryOuterFootprintYMm} mm) exceeds welding table top (${tblL} × ${tblW} mm) — add outrigger clamping tabs or reduce cut envelope.`
    );
  }
  if (input.compressorFadLpm < plasmaSpec.airFlowMaxLpm) {
    warnings.push(
      `Compressor FAD (${input.compressorFadLpm} L/min) is below ${plasmaSpec.shortName} peak air demand (${plasmaSpec.airFlowMaxLpm} L/min) — pressure will sag during long cuts (~${Math.round(continuousCutSecondsPerTank)} s tank reserve).`
    );
  }
  if (bridgeDeflectionMm > 0.15) {
    warnings.push(
      `X-bridge mid-span deflection (${bridgeDeflectionMm.toFixed(3)} mm) exceeds 0.15 mm — step up to 45×90 mm extrusion or 60×40×2 mm steel RHS.`
    );
  }
  if (waterFill > slatH - 8) {
    warnings.push(
      `Water fill (${waterFill} mm) is very close to slat top (${slatH} mm) — leave ≥ 10 mm air gap below sheet underside to prevent nozzle splash-back.`
    );
  }
  if (!plasmaSpec.isNonHf) {
    warnings.push(
      `Selected unit uses HF Start — route torch lead on overhead boom completely isolated from stepper/limit cables and use 24 V opto-isolated inputs.`
    );
  }

  const cutList: CncPlasmaCutItem[] = [
    {
      itemNo: 1,
      partName: 'Drop-On Gantry Side Base Rails (Y-Axis)',
      qty: 2,
      material: '40 × 80 mm Aluminium Extrusion or 50 × 50 × 2 RHS',
      dimensionsMm: `${gantryRailLengthYMm} mm long`,
      notes: 'Bolt-on locator pin feet spaced at exact ' + locatorPinSpanYMm + ' mm Y-grid pitch.',
    },
    {
      itemNo: 2,
      partName: 'X-Axis Moving Bridge Beam',
      qty: 1,
      material: beamSpec.label,
      dimensionsMm: `${gantryRailSpanXMm} mm long`,
      notes: `Mid-span flex ${bridgeDeflectionMm.toFixed(3)} mm under Z-carriage.`,
    },
    {
      itemNo: 3,
      partName: 'End-Truck & Drop-On Locator Feet',
      qty: 4,
      material: '6 mm Mild Steel or 8 mm 6082-T6 Plate',
      dimensionsMm: `90 × 90 × 6 mm corner pads`,
      notes:
        input.fixtureGridId === 'flat-clamp'
          ? 'Edge-clamp tabs for flat welding bench.'
          : `Fit Ø${gridSpec.pinDiaMm.toFixed(2)} mm shoulder locator pins on ${locatorPinSpanXMm} × ${locatorPinSpanYMm} mm span.`,
    },
    {
      itemNo: 4,
      partName: 'Shallow Lift-Out Water Tray Pan',
      qty: 1,
      material:
        input.trayMaterialId === 'ss304-1.5mm'
          ? '1.5 mm 304 Stainless Sheet (TIG welded corners)'
          : input.trayMaterialId === 'galv-1.6mm'
            ? '1.6 mm Galvanised / Zintec (sealed corners)'
            : '2.0 mm Mild Steel (painted + plasma-green)',
      dimensionsMm: `${waterTrayInnerWidthMm} × ${waterTrayInnerDepthMm} × ${waterTrayHeightMm} mm (outer ${waterTrayOuterWidthMm} × ${waterTrayOuterDepthMm} mm)`,
      notes: `Holds ${waterVolumeLitres.toFixed(1)} L water; fit 1/2" BSP corner ball valve for 30 s drain into jerrycan.`,
    },
    {
      itemNo: 5,
      partName: 'Toothed Drop-In Slat Comb Strips',
      qty: 2,
      material: '3.0 mm Mild Steel (DXF exported)',
      dimensionsMm: `${waterTrayInnerDepthMm - 6} × ${slatH} × 3 mm`,
      notes: `Notched every ${slatPitch} mm to hold ${slatCount} replaceable slats upright without welding.`,
    },
    {
      itemNo: 6,
      partName: 'Consumable Water-Bed Steel Slats',
      qty: slatCount,
      material: `${slatThick} mm Mild Steel Flat Bar`,
      dimensionsMm: `${waterTrayInnerWidthMm - 8} × ${slatH} × ${slatThick} mm`,
      notes: 'Drop loose into slat combs; lift out easily to shovel dross.',
    },
    {
      itemNo: 7,
      partName: 'Linear Motion & Belt Drive Kit',
      qty: 1,
      material: `MGN15H Rails + ${beltSpec.label}`,
      dimensionsMm: `3× rails (${gantryRailSpanXMm} / ${gantryRailLengthYMm} mm) + ~${((gantryRailSpanXMm + 2 * gantryRailLengthYMm + 1200) / 1000).toFixed(1)} m belt`,
      notes: 'Mount belts tucked behind folded 1.5 mm spark shields; add 3× NEMA 23 (~2.0–2.8 N·m).',
    },
    {
      itemNo: 8,
      partName: 'Floating-Head Z-Axis & Magnetic Breakaway Torch Clamp',
      qty: 1,
      material: '100 mm T8/SFU1204 Z Stage + 6 mm Plate + 3× Ball/Magnet Breakaway',
      dimensionsMm: `Bored Ø${input.torchBarrelDiaMm.toFixed(1)} mm for ${plasmaSpec.recommendedTorch}`,
      notes: '10 mm linear-rail float onto sealed IP67 microswitch (IHS) + breakaway NC microswitch on E-stop.',
    },
  ];

  const buildSteps: string[] = [
    `Laser/fold the ${waterTrayInnerWidthMm}×${waterTrayInnerDepthMm}×${waterTrayHeightMm} mm shallow water pan, weld water-tight corners, fit a 1/2" BSP corner drain ball valve, and drop in the two ${slatPitch} mm-pitch slat combs + ${slatCount} loose mild-steel slats (fill with ${waterFill} mm water + rust inhibitor).`,
    `Cut and drill the 4× drop-on locator feet for ${locatorPinSpanXMm} × ${locatorPinSpanYMm} mm pin span (${gridSpec.label}) and bolt/weld the two Y-rails + ${beamSpec.label} X-bridge squarely (check corner-to-corner diagonals within ≤ 0.5 mm).`,
    `Mount shielded MGN15H linear rails and ${beltSpec.label} drives tucked under folded sheet spark skirts, plus the ${zTravel} mm floating-head Z-axis with Ø${input.torchBarrelDiaMm.toFixed(1)} mm magnetic breakaway holder.`,
    `Wire a grounded steel enclosure for ${controllerSpec.label}, running 24 V opto-isolated limits/probe and keeping the ${plasmaSpec.shortName} machine torch cable strictly on an overhead swing-arm boom separate from motor cables.`,
    `Connect the ${plasmaSpec.shortName} CNC port (${plasmaSpec.cncInterfaceNote}) and clamp the plasma work lead directly onto the water-tray slat frame (never through gantry stepper bearings).`,
    `Set dry compressed air (${plasmaSpec.airPressureMinBar}–${plasmaSpec.airPressureMaxBar} bar, oil/water trap + coalescing filter) and calibrate Z floating-head switch offset before test-piercing a bracket DXF exported from FormMet.`,
  ];

  const equations: VerifiedEquationItem[] = [
    {
      id: 'cnc-pin-fit',
      name: 'Drop-On Pin Grid & Envelope Alignment',
      formula: 'Span_pin = ceil((Cut + W_carriage + 2·C_end) / P_grid) × P_grid',
      substitution: `ceil((${cutW} + 110 + 40) / ${pitch}) × ${pitch} mm`,
      resultDisplay: `${locatorPinSpanXMm} × ${locatorPinSpanYMm} mm pins (outer ${gantryOuterFootprintXMm} × ${gantryOuterFootprintYMm} mm)`,
      standard: 'Fixture Table Modular Grid Alignment',
      classification: 'analytical',
    },
    {
      id: 'cnc-bridge-defl',
      name: 'X-Bridge Simply-Supported Bending Deflection',
      formula: 'δ = F_car·L³/(48·E·I) + 5·w·L⁴/(384·E·I)',
      substitution: `L = ${gantryRailSpanXMm} mm, E = ${beamSpec.eMpa} MPa, I = ${(beamSpec.ixMm4 / 1e4).toFixed(1)} cm⁴`,
      resultDisplay: `${bridgeDeflectionMm.toFixed(4)} mm mid-span flex`,
      standard: 'Euler-Bernoulli Bridge Beam Statics',
      classification: 'analytical',
    },
    {
      id: 'cnc-belt-kin',
      name: 'Belt Drive Resolution, RPM & Acceleration Torque',
      formula: 'Δx = (N_t·p)/(200·μ),  RPM = v / (N_t·p),  τ = (m·a + F_f)·r / η',
      substitution: `C = ${travelPerRevMm} mm/rev, μ = ${input.microstepDiv}×, m_moved = ${movedYMassKg.toFixed(1)} kg`,
      resultDisplay: `${stepResolutionMm.toFixed(4)} mm/step · ${Math.round(stepperRpmAtRapid)} RPM @ rapid · ${requiredPulleyTorqueNm.toFixed(3)} N·m`,
      standard: 'Rigid-Body Belt Drive Kinematics',
      classification: 'analytical',
    },
    {
      id: 'cnc-water-tray',
      name: 'Water Tray Capacity & Single-Person Lift Mass',
      formula: 'V_L = W_in × D_in × h_fill / 10⁶',
      substitution: `${waterTrayInnerWidthMm} × ${waterTrayInnerDepthMm} × ${waterFill} mm`,
      resultDisplay: `${waterVolumeLitres.toFixed(1)} L (${waterMassKg.toFixed(1)} kg water) · Tray ${trayDryMassKg.toFixed(1)} kg · Gantry ${gantryLiftMassKg.toFixed(1)} kg`,
      standard: 'Volumetric & Mass Balance',
      classification: 'analytical',
    },
    {
      id: 'cnc-air-budget',
      name: 'Compressed Air FAD Margin vs. Plasma Peak Demand',
      formula: 'Margin % = (FAD_comp − Q_plasma,max) / Q_plasma,max × 100',
      substitution: `(${input.compressorFadLpm} − ${plasmaSpec.airFlowMaxLpm}) / ${plasmaSpec.airFlowMaxLpm}`,
      resultDisplay: `${airHeadroomPct >= 0 ? '+' : ''}${airHeadroomPct.toFixed(0)}% FAD margin (${avgRequiredAirLpm.toFixed(0)} L/min nominal)`,
      standard: 'Manufacturer Air Spec + Tank Drawdown Balance',
      classification: 'standard',
    },
  ];

  return {
    plasmaSpec,
    gridSpec,
    beamSpec,
    beltSpec,
    controllerSpec,
    waterTrayInnerWidthMm,
    waterTrayInnerDepthMm,
    waterTrayOuterWidthMm,
    waterTrayOuterDepthMm,
    waterTrayHeightMm,
    gantryRailSpanXMm,
    gantryRailLengthYMm,
    gantryOuterFootprintXMm,
    gantryOuterFootprintYMm,
    locatorPinSpanXMm,
    locatorPinSpanYMm,
    fitsOnWeldingTable,
    tableMarginXMm,
    tableMarginYMm,
    slatCount,
    waterVolumeLitres: Number(waterVolumeLitres.toFixed(1)),
    waterMassKg: Number(waterMassKg.toFixed(1)),
    trayDryMassKg: Number(trayDryMassKg.toFixed(1)),
    gantryLiftMassKg: Number(gantryLiftMassKg.toFixed(1)),
    travelPerRevMm,
    stepResolutionMm,
    stepperRpmAtRapid: Math.round(stepperRpmAtRapid),
    stepperRpmAtCut: Math.round(stepperRpmAtCut),
    accelForceN: Number(accelForceN.toFixed(1)),
    requiredPulleyTorqueNm: Number(requiredPulleyTorqueNm.toFixed(3)),
    beltTensionUtilPct: Number(beltTensionUtilPct.toFixed(1)),
    bridgeDeflectionMm: Number(bridgeDeflectionMm.toFixed(4)),
    airHeadroomPct: Number(airHeadroomPct.toFixed(0)),
    continuousCutSecondsPerTank: Math.round(continuousCutSecondsPerTank),
    warnings,
    cutList,
    buildSteps,
    equations,
  };
}

// ============================================================================
// 1:1 CAM DXF & PRINTABLE HTML TEMPLATE EXPORTERS FOR DROP-ON CNC PARTS
// ============================================================================

export type CncPlasmaDxfPartKind = 'locator-foot' | 'torch-breakaway-plate' | 'slat-comb';

interface PlasmaExportGeom {
  title: string;
  widthMm: number;
  heightMm: number;
  holes: Array<{ x: number; y: number; diaMm: number; label: string; layer: string }>;
  notches?: Array<{ x0: number; y0: number; w: number; h: number }>;
}

function getPlasmaExportPartGeometry(
  input: CncPlasmaTableInput,
  res: CncPlasmaTableResult,
  kind: CncPlasmaDxfPartKind
): PlasmaExportGeom {
  if (kind === 'locator-foot') {
    const w = 90;
    const h = 90;
    const pinHole = res.gridSpec.pinDiaMm > 0 ? res.gridSpec.pinDiaMm : 12.5;
    return {
      title: `Drop-On Gantry Corner Foot Plate (${w}×${h}×6 mm, ${res.gridSpec.label})`,
      widthMm: w,
      heightMm: h,
      holes: [
        { x: w / 2, y: h / 2, diaMm: pinHole, label: res.gridSpec.pinDiaMm > 0 ? 'LOC_PIN' : 'CLAMP', layer: 'LOCATOR_PIN' },
        { x: 16, y: 16, diaMm: 6.5, label: 'M6_RAIL', layer: 'MOUNT_HOLES' },
        { x: w - 16, y: 16, diaMm: 6.5, label: 'M6_RAIL', layer: 'MOUNT_HOLES' },
        { x: w - 16, y: h - 16, diaMm: 6.5, label: 'M6_RAIL', layer: 'MOUNT_HOLES' },
        { x: 16, y: h - 16, diaMm: 6.5, label: 'M6_RAIL', layer: 'MOUNT_HOLES' },
      ],
    };
  }

  if (kind === 'torch-breakaway-plate') {
    const w = 110;
    const h = 135;
    const barrel = Math.max(24, Math.min(48, input.torchBarrelDiaMm));
    return {
      title: `Magnetic Breakaway & Machine Torch Mount (${w}×${h}×6 mm, Ø${barrel} mm ${res.plasmaSpec.shortName})`,
      widthMm: w,
      heightMm: h,
      holes: [
        { x: w / 2, y: h / 2 + 12, diaMm: barrel + 0.5, label: 'TORCH_BORE', layer: 'TORCH_CLAMP' },
        // 3x kinematic ball-detent / magnet pockets (120 deg triangle)
        { x: w / 2, y: 24, diaMm: 12.0, label: 'MAG_1', layer: 'BREAKAWAY_MAGNETS' },
        { x: 24, y: h - 24, diaMm: 12.0, label: 'MAG_2', layer: 'BREAKAWAY_MAGNETS' },
        { x: w - 24, y: h - 24, diaMm: 12.0, label: 'MAG_3', layer: 'BREAKAWAY_MAGNETS' },
        // 4x M5 Z-carriage mounting holes
        { x: 20, y: 24, diaMm: 5.5, label: 'Z_M5', layer: 'MOUNT_HOLES' },
        { x: w - 20, y: 24, diaMm: 5.5, label: 'Z_M5', layer: 'MOUNT_HOLES' },
      ],
    };
  }

  // Slat Comb Notch Strip
  const len = res.waterTrayInnerDepthMm - 6;
  const h = Math.max(30, input.slatHeightMm);
  const slotW = Number((input.slatThickMm + 0.6).toFixed(2));
  const slotDepth = Math.round(h * 0.52);
  const pitch = Math.max(35, input.slatPitchMm);
  const notches: Array<{ x0: number; y0: number; w: number; h: number }> = [];
  for (let x = pitch; x <= len - pitch * 0.6; x += pitch) {
    notches.push({
      x0: Number((x - slotW / 2).toFixed(2)),
      y0: h - slotDepth,
      w: slotW,
      h: slotDepth,
    });
  }
  return {
    title: `Toothed Water-Tray Slat Comb (${len}×${h}×3 mm, ${notches.length} slots @ ${pitch} mm)`,
    widthMm: len,
    heightMm: h,
    holes: [],
    notches,
  };
}

export function buildCncPlasmaPartDxf(
  input: CncPlasmaTableInput,
  res: CncPlasmaTableResult,
  kind: CncPlasmaDxfPartKind
): string {
  const g = getPlasmaExportPartGeometry(input, res, kind);
  let dxf = `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n`;
  const addLine = (x1: number, y1: number, x2: number, y2: number, layer: string) => {
    dxf += `0\nLINE\n8\n${layer}\n10\n${x1.toFixed(4)}\n20\n${y1.toFixed(4)}\n30\n0.0\n11\n${x2.toFixed(4)}\n21\n${y2.toFixed(4)}\n31\n0.0\n`;
  };

  if (g.notches && g.notches.length > 0) {
    // Bottom, left, right edges
    addLine(0, 0, g.widthMm, 0, 'OUTLINE');
    addLine(g.widthMm, 0, g.widthMm, g.heightMm, 'OUTLINE');
    addLine(0, g.heightMm, 0, 0, 'OUTLINE');
    // Top notched edge
    let curX = 0;
    for (const n of g.notches) {
      addLine(curX, g.heightMm, n.x0, g.heightMm, 'OUTLINE');
      addLine(n.x0, g.heightMm, n.x0, n.y0, 'SLAT_SLOTS');
      addLine(n.x0, n.y0, n.x0 + n.w, n.y0, 'SLAT_SLOTS');
      addLine(n.x0 + n.w, n.y0, n.x0 + n.w, g.heightMm, 'SLAT_SLOTS');
      curX = n.x0 + n.w;
    }
    addLine(curX, g.heightMm, g.widthMm, g.heightMm, 'OUTLINE');
  } else {
    addLine(0, 0, g.widthMm, 0, 'OUTLINE');
    addLine(g.widthMm, 0, g.widthMm, g.heightMm, 'OUTLINE');
    addLine(g.widthMm, g.heightMm, 0, g.heightMm, 'OUTLINE');
    addLine(0, g.heightMm, 0, 0, 'OUTLINE');
  }

  for (const h of g.holes) {
    dxf += `0\nCIRCLE\n8\n${h.layer}\n10\n${h.x.toFixed(4)}\n20\n${h.y.toFixed(4)}\n30\n0.0\n40\n${(h.diaMm / 2).toFixed(4)}\n`;
  }

  dxf += `0\nENDSEC\n0\nEOF\n`;
  return dxf;
}

export function buildCncPlasmaPartHtml(
  input: CncPlasmaTableInput,
  res: CncPlasmaTableResult,
  kind: 'locator-foot' | 'torch-breakaway-plate'
): string {
  const g = getPlasmaExportPartGeometry(input, res, kind);
  const pad = 12;
  const svgW = g.widthMm + 2 * pad;
  const svgH = g.heightMm + 2 * pad + 20;

  const holesSvg = g.holes
    .map((h) => {
      const color = h.layer === 'TORCH_CLAMP' || h.layer === 'LOCATOR_PIN' ? '#dc2626' : '#2563eb';
      return `<circle cx="${(h.x + pad).toFixed(2)}" cy="${(h.y + pad).toFixed(2)}" r="${(h.diaMm / 2).toFixed(2)}" fill="none" stroke="${color}" stroke-width="0.4"/>
<line x1="${(h.x + pad - 3).toFixed(2)}" y1="${(h.y + pad).toFixed(2)}" x2="${(h.x + pad + 3).toFixed(2)}" y2="${(h.y + pad).toFixed(2)}" stroke="${color}" stroke-width="0.25"/>
<line x1="${(h.x + pad).toFixed(2)}" y1="${(h.y + pad - 3).toFixed(2)}" x2="${(h.x + pad).toFixed(2)}" y2="${(h.y + pad + 3).toFixed(2)}" stroke="${color}" stroke-width="0.25"/>
<text x="${(h.x + pad + h.diaMm / 2 + 1.5).toFixed(2)}" y="${(h.y + pad + 1).toFixed(2)}" font-size="2.8" fill="${color}">${h.label} Ø${h.diaMm.toFixed(1)}</text>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><title>${g.title}</title>
<style>@page{margin:10mm;}body{font-family:system-ui,sans-serif;margin:0;padding:10mm;}@media print{.no-print{display:none;}}</style></head>
<body>
<div class="no-print" style="margin-bottom:10px;"><button onclick="window.print()" style="padding:8px 14px;background:#0f172a;color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;">Print 1:1 Scale (100% / Actual Size)</button></div>
<h2 style="margin:0 0 4px;font-size:15px;">${g.title}</h2>
<p style="margin:0 0 8px;font-size:11px;color:#475569;">Verify 50.0 mm scale bar with steel rule before punching or cutting.</p>
<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}mm" height="${svgH}mm" viewBox="0 0 ${svgW} ${svgH}" style="border:0.5pt dashed #94a3b8;">
  <rect x="${pad}" y="${pad}" width="${g.widthMm}" height="${g.heightMm}" fill="#f8fafc" stroke="#0f172a" stroke-width="0.5"/>
  ${holesSvg}
  <g transform="translate(${pad},${g.heightMm + pad + 9})">
    <line x1="0" y1="0" x2="50" y2="0" stroke="#0f172a" stroke-width="0.5"/>
    <line x1="0" y1="-2" x2="0" y2="2" stroke="#0f172a" stroke-width="0.5"/>
    <line x1="50" y1="-2" x2="50" y2="2" stroke="#0f172a" stroke-width="0.5"/>
    <text x="0" y="5.2" font-size="3.0" font-weight="700" font-family="monospace">SCALE CHECK: 50.0 mm EXACT</text>
  </g>
</svg></body></html>`;
}
