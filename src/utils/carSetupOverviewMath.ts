import { CarProfile } from './carProfileStorage';
import {
  BrakeBiasInput,
  BrakeBiasResult,
  calculateBrakeBias,
  calculateGearbox,
  calculateRideArbCorners,
  createDefaultRaceRallyRefState,
  GEARBOX_PRESETS,
  GearboxInput,
  GearboxResult,
  RaceRallyRefState,
  RideArbInput,
  RideArbResult,
} from './raceRallyRefMath';
import { TRANSMISSION_PRESETS } from './transmissionMath';

export const NMM_PER_LBIN = 0.175126835;

export function nmmToLbIn(nmm: number): number {
  return nmm / NMM_PER_LBIN;
}

export interface CarSetupOverviewSummary {
  carName: string;
  gearboxPresetName: string;
  gearboxInput: GearboxInput;
  gearbox: GearboxResult;
  maxShiftDropRpm: number | null;
  maxShiftDropPair: string | null;
  brakeInput: BrakeBiasInput;
  brakes: BrakeBiasResult;
  biasMarginPct: number;
  rideArbInput: RideArbInput;
  rideArb: RideArbResult;
  frontSpringLbIn: number;
  rearSpringLbIn: number;
}

export function buildSyncedCarSetupOverview(
  car: CarProfile,
  savedRaceRally?: Partial<RaceRallyRefState>
): CarSetupOverviewSummary {
  const defaults = createDefaultRaceRallyRefState();
  const baseGearbox = { ...defaults.gearbox, ...(savedRaceRally?.gearbox ?? {}) };
  const baseBrakes = { ...defaults.brakes, ...(savedRaceRally?.brakes ?? {}) };
  const baseRideArb = { ...defaults.rideArb, ...(savedRaceRally?.rideArb ?? {}) };

  const matchedBox = car.gearboxPresetId
    ? GEARBOX_PRESETS.find((p) => p.id === car.gearboxPresetId) ??
      TRANSMISSION_PRESETS.find((p) => p.id === car.gearboxPresetId)
    : GEARBOX_PRESETS.find((p) => p.id === baseGearbox.presetId);

  const shiftRpm = Math.max(3000, car.redlineRpm - 250);
  const gearboxInput: GearboxInput = {
    ...baseGearbox,
    ...(matchedBox
      ? { presetId: matchedBox.id, ratios: [...matchedBox.ratios] }
      : {}),
    finalDrive: car.finalDrive,
    tireWidthMm: car.tireWidthMm,
    tireAspectPct: car.tireAspectPct,
    rimDiaIn: car.wheelRimDiaIn,
    redlineRpm: car.redlineRpm,
    shiftRpm,
    engineTorqueNm: car.engineTorqueNm,
  };
  const gearbox = calculateGearbox(gearboxInput);

  let maxShiftDropRpm: number | null = null;
  let maxShiftDropPair: string | null = null;
  for (const row of gearbox.rows) {
    if (row.rpmDrop !== null && (maxShiftDropRpm === null || row.rpmDrop > maxShiftDropRpm)) {
      maxShiftDropRpm = row.rpmDrop;
      maxShiftDropPair = `${row.gear}→${row.gear + 1}`;
    }
  }

  const brakeInput: BrakeBiasInput = {
    ...baseBrakes,
    vehicleMassKg: car.vehicleMassKg,
    staticFrontPct: car.staticFrontPct,
    cgHeightMm: car.cgHeightMm,
    wheelbaseMm: car.wheelbaseMm,
    tireRadiusMm: car.tireRadiusMm,
    frontDiscDiaMm: car.frontDiscDiaMm,
    rearDiscDiaMm: car.rearDiscDiaMm,
    targetDecelG: car.targetDecelG,
  };
  const brakes = calculateBrakeBias(brakeInput);
  const biasMarginPct = brakes.actualFrontBiasPct - brakes.idealFrontBiasAtTargetG;

  const frontAxleKg = Math.round(car.vehicleMassKg * (car.staticFrontPct / 100));
  const rearAxleKg = Math.max(100, Math.round(car.vehicleMassKg - frontAxleKg));
  const flKg = Math.round(frontAxleKg / 2);
  const frKg = frontAxleKg - flKg;
  const rlKg = Math.round(rearAxleKg / 2);
  const rrKg = rearAxleKg - rlKg;

  const rideArbInput: RideArbInput = {
    ...baseRideArb,
    flWeightKg: flKg,
    frWeightKg: frKg,
    rlWeightKg: rlKg,
    rrWeightKg: rrKg,
    frontTrackMm: car.frontTrackMm,
    rearTrackMm: car.rearTrackMm,
  };
  const rideArb = calculateRideArbCorners(rideArbInput);

  return {
    carName: car.name,
    gearboxPresetName: matchedBox ? matchedBox.name : 'Custom Gear Ratios',
    gearboxInput,
    gearbox,
    maxShiftDropRpm,
    maxShiftDropPair,
    brakeInput,
    brakes,
    biasMarginPct,
    rideArbInput,
    rideArb,
    frontSpringLbIn: Math.round(nmmToLbIn(rideArbInput.frontSpringNmm)),
    rearSpringLbIn: Math.round(nmmToLbIn(rideArbInput.rearSpringNmm)),
  };
}
