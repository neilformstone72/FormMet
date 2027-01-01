import {
  CageAssemblyInput,
  EscortEnginePreset,
  SuspensionAnalysisInput,
} from '../types/engineering';
import { EngineeringRefState } from './engineeringRefMath';
import { GEARBOX_PRESETS, RaceRallyRefState } from './raceRallyRefMath';
import { ExtendedRaceRallyState } from './raceRallyExtendedMath';
import { Extended2State, FiringOrderType } from './raceRallyExtendedMath2';
import { TRANSMISSION_PRESETS, TransmissionWorkspaceInput } from './transmissionMath';
import { SavedProjectRecord } from './projectStorage';
import { safeStorageSet, safeStorageSetJson } from './safeStorage';
import { resolveCarCornerWeights } from './carCornerWeightMath';

export const CAR_PROFILES_STORAGE_KEY = 'formmet.carProfiles.v1';
export const ACTIVE_CAR_PROFILE_ID_KEY = 'formmet.activeCarProfileId.v1';

export type CarDriveType = 'rwd' | 'fwd' | 'awd';
export type CarFuelType = 'petrol-na' | 'petrol-turbo' | 'e85';

export interface CarQuoteSummary {
  quoteRef: string;
  jobTitle: string;
  grandTotal: number;
  currency: string;
  itemCount: number;
  updatedAt: string;
}

export interface CarProfile {
  id: string;
  name: string;
  customerOrDriver: string;
  classOrSeries: string;
  chassisNo: string;
  notes: string;
  updatedAt: string;

  // Chassis & Mass
  vehicleMassKg: number;
  staticFrontPct: number;
  wheelbaseMm: number;
  frontTrackMm: number;
  rearTrackMm: number;
  cgHeightMm: number;
  driveType: CarDriveType;

  // Optional Measured Scale Corner Weights (if omitted or mode='theoretical', derives 50/50 L/R)
  cornerWeightMode?: 'theoretical' | 'measured';
  cornerFlKg?: number;
  cornerFrKg?: number;
  cornerRlKg?: number;
  cornerRrKg?: number;
  targetCrossWeightPct?: number;

  // Wheels, Tires, Hub & Upright
  wheelRimDiaIn: number;
  wheelBarrelInnerDiaMm: number;
  wheelSpokeXClearanceMm: number;
  tireWidthMm: number;
  tireAspectPct: number;
  tireRadiusMm: number;
  hubPcdMm: number;
  hubNumStuds: number;
  hubSpigotDiaMm: number;
  hubFlangeDiaMm: number;
  hubStudHoleDiaMm: number;
  knuckleLugsCentersMm: number;
  knuckleBoltDiaMm: number;
  knuckleRadiusFromAxleMm: number;

  // Engine & Drivetrain
  engineDisplacementCc: number;
  cylinders: number;
  targetHp: number;
  engineTorqueNm: number;
  redlineRpm: number;
  peakTorqueRpm: number;
  finalDrive: number;
  gearboxPresetId?: string;
  escortEnginePreset?: EscortEnginePreset;
  firingOrder: FiringOrderType;
  fuelType: CarFuelType;

  // Brakes & Dynamics
  frontBrakeBiasPct: number;
  targetDecelG: number;
  frontDiscDiaMm: number;
  rearDiscDiaMm: number;

  // Linked Workshop Projects & Quote Summary
  linkedProjectIds?: string[];
  lastQuoteSummary?: CarQuoteSummary;
}

export interface CarProfilePreset {
  id: string;
  label: string;
  subtitle: string;
  profile: Omit<CarProfile, 'id' | 'updatedAt'>;
}

export function estimateTireRadiusMm(
  tireWidthMm: number,
  tireAspectPct: number,
  rimDiaIn: number
): number {
  const sidewall = tireWidthMm * (tireAspectPct / 100);
  const unloadedDia = rimDiaIn * 25.4 + 2 * sidewall;
  // ~97% loaded rolling radius
  return Math.round((unloadedDia / 2) * 0.97);
}

export function estimateBarrelInnerDiaMm(rimDiaIn: number): number {
  return Math.round(rimDiaIn * 25.4 - 28);
}

export const CAR_PROFILE_PRESETS: CarProfilePreset[] = [
  {
    id: 'escort-mk2-gr4-tarmac',
    label: 'Ford Escort Mk2 Gr.4 (Tarmac 15")',
    subtitle: '940 kg · 2.0L 245 HP · 4×108 · 15" Minilite/Compomotive',
    profile: {
      name: 'Escort Mk2 Gr.4 Tarmac',
      customerOrDriver: 'Workshop Build #14',
      classOrSeries: 'FIA Historic Gr.4 / Tarmac Rally',
      chassisNo: 'BBAT-GR4-014',
      notes: '4-link + Watts rear, Atlas axle 4.44 CWP, twin-MC floor pedal box, 2.0L BDG / Duratec dry-sump.',
      vehicleMassKg: 940,
      staticFrontPct: 53,
      wheelbaseMm: 2408,
      frontTrackMm: 1410,
      rearTrackMm: 1390,
      cgHeightMm: 455,
      driveType: 'rwd',
      wheelRimDiaIn: 15,
      wheelBarrelInnerDiaMm: 353,
      wheelSpokeXClearanceMm: 46,
      tireWidthMm: 205,
      tireAspectPct: 50,
      tireRadiusMm: 284,
      hubPcdMm: 108,
      hubNumStuds: 4,
      hubSpigotDiaMm: 63.5,
      hubFlangeDiaMm: 142,
      hubStudHoleDiaMm: 12.5,
      knuckleLugsCentersMm: 82.55,
      knuckleBoltDiaMm: 10,
      knuckleRadiusFromAxleMm: 128,
      engineDisplacementCc: 1998,
      cylinders: 4,
      targetHp: 245,
      engineTorqueNm: 235,
      redlineRpm: 8400,
      peakTorqueRpm: 6200,
      finalDrive: 4.44,
      gearboxPresetId: 'ford-type9-sccr',
      escortEnginePreset: 'ford-bda-zf',
      firingOrder: '1-3-4-2',
      fuelType: 'petrol-na',
      frontBrakeBiasPct: 68,
      targetDecelG: 1.15,
      frontDiscDiaMm: 304,
      rearDiscDiaMm: 260,
    },
  },
  {
    id: 'escort-mk2-fast-road-track',
    label: 'Ford Escort Mk2 Fast Road & Dry Track (Duratec · BGH · 195/50R15)',
    subtitle: '900 kg wet (860–940 opt.) · 2.0L Duratec · BGH Type 9 E8 · 4.11 · 195/50R15',
    profile: {
      name: 'Escort Mk2 Fast Road & Dry Track',
      customerOrDriver: 'Escort Mk2 Build',
      classOrSeries: 'Fast Road / Dry Track Day (FIA/MSUK Safety Cell)',
      chassisNo: 'BBAT-FRT-001',
      notes:
        'Duratec HE 2.0L, BGH Geartech Type 9 (E6/E7/E8 selectable), 3.77/3.89/4.11 diff options, 195/50R15 (279 mm loaded radius), twin-MC bias pedal box, 4-link + Watts.',
      vehicleMassKg: 900,
      staticFrontPct: 52,
      wheelbaseMm: 2400,
      frontTrackMm: 1400,
      rearTrackMm: 1385,
      cgHeightMm: 455,
      driveType: 'rwd',
      wheelRimDiaIn: 15,
      wheelBarrelInnerDiaMm: 353,
      wheelSpokeXClearanceMm: 44,
      tireWidthMm: 195,
      tireAspectPct: 50,
      tireRadiusMm: 279,
      hubPcdMm: 108,
      hubNumStuds: 4,
      hubSpigotDiaMm: 63.5,
      hubFlangeDiaMm: 142,
      hubStudHoleDiaMm: 12.5,
      knuckleLugsCentersMm: 82.55,
      knuckleBoltDiaMm: 10,
      knuckleRadiusFromAxleMm: 128,
      engineDisplacementCc: 1999,
      cylinders: 4,
      targetHp: 215,
      engineTorqueNm: 225,
      redlineRpm: 7500,
      peakTorqueRpm: 5800,
      finalDrive: 4.11,
      gearboxPresetId: 'bgh-type9-e8',
      escortEnginePreset: 'ford-duratec-20-t9',
      firingOrder: '1-3-4-2',
      fuelType: 'petrol-na',
      frontBrakeBiasPct: 74,
      targetDecelG: 1.1,
      frontDiscDiaMm: 285,
      rearDiscDiaMm: 247,
    },
  },
  {
    id: 'escort-mk2-forest-13',
    label: 'Ford Escort Mk2 Forest Rally (13")',
    subtitle: '965 kg · 2.0L 230 HP · 4×108 · 13" Gravel Spec',
    profile: {
      name: 'Escort Mk2 Forest Spec',
      customerOrDriver: 'Gravel Stage Build',
      classOrSeries: 'Historic Gravel Rally (13" Wheels)',
      chassisNo: 'BBAT-GRV-008',
      notes: 'Long-travel gravel Bilsteins, 13" rim brake packaging, 4.63 CWP, heavy sump guard.',
      vehicleMassKg: 965,
      staticFrontPct: 54,
      wheelbaseMm: 2408,
      frontTrackMm: 1390,
      rearTrackMm: 1370,
      cgHeightMm: 485,
      driveType: 'rwd',
      wheelRimDiaIn: 13,
      wheelBarrelInnerDiaMm: 302,
      wheelSpokeXClearanceMm: 38,
      tireWidthMm: 205,
      tireAspectPct: 60,
      tireRadiusMm: 280,
      hubPcdMm: 108,
      hubNumStuds: 4,
      hubSpigotDiaMm: 63.5,
      hubFlangeDiaMm: 142,
      hubStudHoleDiaMm: 12.5,
      knuckleLugsCentersMm: 82.55,
      knuckleBoltDiaMm: 10,
      knuckleRadiusFromAxleMm: 128,
      engineDisplacementCc: 1998,
      cylinders: 4,
      targetHp: 230,
      engineTorqueNm: 225,
      redlineRpm: 8000,
      peakTorqueRpm: 5800,
      finalDrive: 4.63,
      firingOrder: '1-3-4-2',
      fuelType: 'petrol-na',
      frontBrakeBiasPct: 65,
      targetDecelG: 0.95,
      frontDiscDiaMm: 267,
      rearDiscDiaMm: 248,
    },
  },
  {
    id: 'bmw-e36-clubsport',
    label: 'BMW E36 / E46 Track & Endurance',
    subtitle: '1220 kg · 3.0L I6 320 HP · 5×120 · 17" Wheels',
    profile: {
      name: 'BMW E36 3.0 Clubsport',
      customerOrDriver: 'Track / Endurance #42',
      classOrSeries: 'Clubsport / 24H Endurance',
      chassisNo: 'WBABF-E36-042',
      notes: 'Seam-welded shell, FIA 6-pt weld-in cage, AP/Brembo 17" front big-brake kit, 3.64 LSD.',
      vehicleMassKg: 1220,
      staticFrontPct: 51,
      wheelbaseMm: 2700,
      frontTrackMm: 1485,
      rearTrackMm: 1495,
      cgHeightMm: 470,
      driveType: 'rwd',
      wheelRimDiaIn: 17,
      wheelBarrelInnerDiaMm: 404,
      wheelSpokeXClearanceMm: 52,
      tireWidthMm: 245,
      tireAspectPct: 40,
      tireRadiusMm: 304,
      hubPcdMm: 120,
      hubNumStuds: 5,
      hubSpigotDiaMm: 72.56,
      hubFlangeDiaMm: 152,
      hubStudHoleDiaMm: 14.2,
      knuckleLugsCentersMm: 122,
      knuckleBoltDiaMm: 12,
      knuckleRadiusFromAxleMm: 138,
      engineDisplacementCc: 2990,
      cylinders: 6,
      targetHp: 320,
      engineTorqueNm: 345,
      redlineRpm: 7800,
      peakTorqueRpm: 5500,
      finalDrive: 3.64,
      firingOrder: '1-5-3-6-2-4',
      fuelType: 'petrol-na',
      frontBrakeBiasPct: 67,
      targetDecelG: 1.25,
      frontDiscDiaMm: 330,
      rearDiscDiaMm: 300,
    },
  },
  {
    id: 'mx5-spec-race',
    label: 'Mazda MX-5 / Miata NA-NB Race',
    subtitle: '980 kg · 1.8L 165 HP · 4×100 · 15" Wheels',
    profile: {
      name: 'MX-5 NB Club Racer',
      customerOrDriver: 'Sprint / Circuit #77',
      classOrSeries: 'Production / Spec Miata',
      chassisNo: 'JMZNB-077',
      notes: 'Double-wishbone F/R, lightweight 15×8 wheels, 4.30 Torsen diff, baffled sump.',
      vehicleMassKg: 980,
      staticFrontPct: 52,
      wheelbaseMm: 2265,
      frontTrackMm: 1445,
      rearTrackMm: 1460,
      cgHeightMm: 430,
      driveType: 'rwd',
      wheelRimDiaIn: 15,
      wheelBarrelInnerDiaMm: 353,
      wheelSpokeXClearanceMm: 44,
      tireWidthMm: 205,
      tireAspectPct: 50,
      tireRadiusMm: 284,
      hubPcdMm: 100,
      hubNumStuds: 4,
      hubSpigotDiaMm: 54.1,
      hubFlangeDiaMm: 136,
      hubStudHoleDiaMm: 12.5,
      knuckleLugsCentersMm: 104,
      knuckleBoltDiaMm: 10,
      knuckleRadiusFromAxleMm: 124,
      engineDisplacementCc: 1839,
      cylinders: 4,
      targetHp: 165,
      engineTorqueNm: 175,
      redlineRpm: 7400,
      peakTorqueRpm: 5500,
      finalDrive: 4.3,
      firingOrder: '1-3-4-2',
      fuelType: 'petrol-na',
      frontBrakeBiasPct: 66,
      targetDecelG: 1.15,
      frontDiscDiaMm: 280,
      rearDiscDiaMm: 251,
    },
  },
  {
    id: 'awd-tarmac-rally',
    label: 'Subaru / Evo AWD Tarmac Rally',
    subtitle: '1280 kg · 2.0T 340 HP · 5×114.3 · 17" Wheels',
    profile: {
      name: 'AWD Turbo Tarmac Rally',
      customerOrDriver: 'Stage Rally #9',
      classOrSeries: 'Group N / Open 4WD Rally',
      chassisNo: 'GDB-RALLY-009',
      notes: 'Turbo restrictor / ALS map, 355mm front / 315mm rear tarmac brakes, hydraulic handbrake.',
      vehicleMassKg: 1280,
      staticFrontPct: 58,
      wheelbaseMm: 2540,
      frontTrackMm: 1510,
      rearTrackMm: 1500,
      cgHeightMm: 495,
      driveType: 'awd',
      wheelRimDiaIn: 17,
      wheelBarrelInnerDiaMm: 404,
      wheelSpokeXClearanceMm: 54,
      tireWidthMm: 225,
      tireAspectPct: 45,
      tireRadiusMm: 307,
      hubPcdMm: 114.3,
      hubNumStuds: 5,
      hubSpigotDiaMm: 56.1,
      hubFlangeDiaMm: 148,
      hubStudHoleDiaMm: 12.5,
      knuckleLugsCentersMm: 130,
      knuckleBoltDiaMm: 12,
      knuckleRadiusFromAxleMm: 140,
      engineDisplacementCc: 1994,
      cylinders: 4,
      targetHp: 340,
      engineTorqueNm: 460,
      redlineRpm: 7600,
      peakTorqueRpm: 4500,
      finalDrive: 4.44,
      firingOrder: '1-3-4-2',
      fuelType: 'petrol-turbo',
      frontBrakeBiasPct: 70,
      targetDecelG: 1.25,
      frontDiscDiaMm: 355,
      rearDiscDiaMm: 315,
    },
  },
  {
    id: 'locost-seven-spaceframe',
    label: 'Locost / Haynes Seven Spaceframe',
    subtitle: '580 kg · 2.0L 210 HP · 4×108 · 13" Wheels',
    profile: {
      name: 'Haynes Seven Track Special',
      customerOrDriver: 'Spaceframe Build #3',
      classOrSeries: '750MC / Hillclimb & Sprint',
      chassisNo: 'LOC-SF-003',
      notes: '25×25 RHS spaceframe, Sierra uprights, 4×108 hubs, ultralight 4-pot brakes, dry-sump.',
      vehicleMassKg: 580,
      staticFrontPct: 48,
      wheelbaseMm: 2340,
      frontTrackMm: 1370,
      rearTrackMm: 1400,
      cgHeightMm: 360,
      driveType: 'rwd',
      wheelRimDiaIn: 13,
      wheelBarrelInnerDiaMm: 302,
      wheelSpokeXClearanceMm: 40,
      tireWidthMm: 185,
      tireAspectPct: 60,
      tireRadiusMm: 268,
      hubPcdMm: 108,
      hubNumStuds: 4,
      hubSpigotDiaMm: 63.4,
      hubFlangeDiaMm: 138,
      hubStudHoleDiaMm: 12.5,
      knuckleLugsCentersMm: 89,
      knuckleBoltDiaMm: 10,
      knuckleRadiusFromAxleMm: 120,
      engineDisplacementCc: 1998,
      cylinders: 4,
      targetHp: 210,
      engineTorqueNm: 215,
      redlineRpm: 8200,
      peakTorqueRpm: 6200,
      finalDrive: 3.92,
      firingOrder: '1-3-4-2',
      fuelType: 'petrol-na',
      frontBrakeBiasPct: 64,
      targetDecelG: 1.3,
      frontDiscDiaMm: 260,
      rearDiscDiaMm: 240,
    },
  },
  {
    id: 'rs200-mid-engine',
    label: 'RS200 Group B Mid-Engine Spaceframe (Path 1)',
    subtitle: '960 kg · 2.0L Turbo 300 HP · 2,530 mm WB · 17" Wheels',
    profile: {
      name: 'RS200 Mid-Engine Spaceframe (Path 1)',
      customerOrDriver: 'Group-B Inspired IVA/Track Build',
      classOrSeries: 'UK IVA M1 / Trackday & Sprint',
      chassisNo: 'RS200-SF-001',
      notes:
        'Path 1 transverse FWD engine+transaxle mounted mid-rear RWD, 45×2.5 CDS safety cell, 25.4 mm spaceframe & locked rear toe links.',
      vehicleMassKg: 960,
      staticFrontPct: 42,
      wheelbaseMm: 2530,
      frontTrackMm: 1502,
      rearTrackMm: 1497,
      cgHeightMm: 385,
      driveType: 'rwd',
      wheelRimDiaIn: 17,
      wheelBarrelInnerDiaMm: 396,
      wheelSpokeXClearanceMm: 46,
      tireWidthMm: 235,
      tireAspectPct: 40,
      tireRadiusMm: 315,
      hubPcdMm: 108,
      hubNumStuds: 4,
      hubSpigotDiaMm: 63.4,
      hubFlangeDiaMm: 142,
      hubStudHoleDiaMm: 12.5,
      knuckleLugsCentersMm: 130,
      knuckleBoltDiaMm: 12,
      knuckleRadiusFromAxleMm: 138,
      engineDisplacementCc: 1998,
      cylinders: 4,
      targetHp: 300,
      engineTorqueNm: 400,
      redlineRpm: 7800,
      peakTorqueRpm: 4800,
      finalDrive: 4.11,
      firingOrder: '1-3-4-2',
      fuelType: 'petrol-turbo',
      frontBrakeBiasPct: 60,
      targetDecelG: 1.35,
      frontDiscDiaMm: 330,
      rearDiscDiaMm: 300,
    },
  },
];

export function generateCarProfileId(): string {
  return `car_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createDefaultCarProfile(): CarProfile {
  const base = CAR_PROFILE_PRESETS[0].profile;
  return {
    ...base,
    id: generateCarProfileId(),
    updatedAt: new Date().toISOString(),
  };
}

export function createCarProfileFromPreset(presetId: string): CarProfile {
  const found =
    CAR_PROFILE_PRESETS.find((p) => p.id === presetId) ?? CAR_PROFILE_PRESETS[0];
  return {
    ...found.profile,
    id: generateCarProfileId(),
    updatedAt: new Date().toISOString(),
  };
}

export function loadCarProfileLibrary(): CarProfile[] {
  try {
    const raw = window.localStorage.getItem(CAR_PROFILES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const fallback = CAR_PROFILE_PRESETS[0].profile;
    return parsed
      .filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
      .map((item) => ({
        ...fallback,
        ...item,
        escortEnginePreset: item.escortEnginePreset,
        id: String(item.id),
        name: typeof item.name === 'string' && item.name.trim() ? item.name : fallback.name,
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

export function saveCarProfileLibrary(profiles: CarProfile[]): void {
  safeStorageSetJson(CAR_PROFILES_STORAGE_KEY, profiles, 'car profiles');
}

export function loadActiveCarProfileId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_CAR_PROFILE_ID_KEY);
  } catch {
    return null;
  }
}

export function saveActiveCarProfileId(id: string): void {
  safeStorageSet(ACTIVE_CAR_PROFILE_ID_KEY, id, 'active car profile selection');
}

export function bootstrapCarProfilesState(): {
  profiles: CarProfile[];
  activeId: string;
} {
  const existing = loadCarProfileLibrary();
  if (existing.length > 0) {
    const savedActive = loadActiveCarProfileId();
    const validActive =
      existing.find((p) => p.id === savedActive)?.id ?? existing[0].id;
    return { profiles: existing, activeId: validActive };
  }
  const initial = createDefaultCarProfile();
  saveCarProfileLibrary([initial]);
  saveActiveCarProfileId(initial.id);
  return { profiles: [initial], activeId: initial.id };
}

export function downloadCarProfileFile(profile: CarProfile): void {
  const envelope = {
    format: 'formmetal-car-profile',
    version: 1,
    exportedAt: new Date().toISOString(),
    profile,
  };
  const slug =
    profile.name
      .trim()
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'FormMetal-Car';
  const blob = new Blob([JSON.stringify(envelope, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}.car.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseUploadedCarProfile(rawJson: string): CarProfile | null {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') return null;
    const candidate =
      parsed.format === 'formmetal-car-profile' && parsed.profile
        ? parsed.profile
        : parsed;
    if (typeof candidate.name !== 'string' || typeof candidate.vehicleMassKg !== 'number') {
      return null;
    }
    const base = CAR_PROFILE_PRESETS[0].profile;
    return {
      ...base,
      ...candidate,
      escortEnginePreset: candidate.escortEnginePreset,
      id: generateCarProfileId(),
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

// ============================================================================
// ONE-CLICK SYNC ENGINE: PUSH ACTIVE CAR PROFILE INTO WORKSPACES & CALCULATORS
// ============================================================================

export function applyCarProfileToSuspension(
  car: CarProfile,
  prev: SuspensionAnalysisInput
): SuspensionAnalysisInput {
  return {
    ...prev,
    presetName: car.name,
    wheelbaseMm: car.wheelbaseMm,
    cgHeightMm: car.cgHeightMm,
    vehicleMassKg: car.vehicleMassKg,
    frontWeightPct: car.staticFrontPct,
    tireRadiusMm: car.tireRadiusMm,
    driveType: car.driveType,
    brakeDecelG: car.targetDecelG,
    frontBrakeBiasPct: car.frontBrakeBiasPct,
  };
}

export function applyCarProfileToTransmission(
  car: CarProfile,
  prev: TransmissionWorkspaceInput
): TransmissionWorkspaceInput {
  const lossPct =
    car.driveType === 'awd' ? 18 : car.driveType === 'fwd' ? 10 : 12;
  const shiftRpm = Math.max(3000, car.redlineRpm - 250);
  const floorRpm = Math.max(2500, Math.round(car.peakTorqueRpm * 0.72));
  const matchedBox = car.gearboxPresetId
    ? TRANSMISSION_PRESETS.find((p) => p.id === car.gearboxPresetId)
    : undefined;
  return {
    ...prev,
    vehicleMassKg: car.vehicleMassKg,
    setupA: {
      ...prev.setupA,
      label: `${car.name} (Synced)`,
      ...(matchedBox
        ? { presetId: matchedBox.id, ratios: [...matchedBox.ratios] }
        : {}),
      finalDrive: car.finalDrive,
      tireWidthMm: car.tireWidthMm,
      tireAspectPct: car.tireAspectPct,
      rimDiaIn: car.wheelRimDiaIn,
      redlineRpm: car.redlineRpm,
      shiftRpm,
      powerbandFloorRpm: floorRpm,
      peakTorqueNm: car.engineTorqueNm,
      drivetrainLossPct: lossPct,
    },
  };
}

export interface CombinedEngineeringRefSlice {
  handbook: EngineeringRefState;
  raceRally: RaceRallyRefState;
  extended: ExtendedRaceRallyState;
  extended2: Extended2State;
}

export function applyCarProfileToEngineeringRefs<T extends CombinedEngineeringRefSlice>(
  car: CarProfile,
  prev: T
): T {
  const resolvedCorners = resolveCarCornerWeights(car);
  const flKg = Math.round(resolvedCorners.flKg);
  const frKg = Math.round(resolvedCorners.frKg);
  const rlKg = Math.round(resolvedCorners.rlKg);
  const rrKg = Math.round(resolvedCorners.rrKg);
  const frontAxleKg = flKg + frKg;
  const rearAxleKg = Math.max(100, rlKg + rrKg);

  const shiftRpm = Math.max(3000, car.redlineRpm - 250);
  const surgeFuel: 'gasoline' | 'e85' = car.fuelType === 'e85' ? 'e85' : 'gasoline';
  const kingpinTrackMm = Math.max(900, Math.round(car.frontTrackMm - 90));
  const matchedRefBox = car.gearboxPresetId
    ? GEARBOX_PRESETS.find((p) => p.id === car.gearboxPresetId) ??
      TRANSMISSION_PRESETS.find((p) => p.id === car.gearboxPresetId)
    : undefined;

  return {
    ...prev,
    handbook: {
      ...prev.handbook,
      pcd: {
        ...prev.handbook.pcd,
        pcdMm: car.hubPcdMm,
        holeCount: car.hubNumStuds,
        holeDiaMm: car.hubStudHoleDiaMm,
      },
    },
    raceRally: {
      ...prev.raceRally,
      gearbox: {
        ...prev.raceRally.gearbox,
        ...(matchedRefBox
          ? { presetId: matchedRefBox.id, ratios: [...matchedRefBox.ratios] }
          : {}),
        finalDrive: car.finalDrive,
        tireWidthMm: car.tireWidthMm,
        tireAspectPct: car.tireAspectPct,
        rimDiaIn: car.wheelRimDiaIn,
        redlineRpm: car.redlineRpm,
        shiftRpm,
        engineTorqueNm: car.engineTorqueNm,
      },
      brakes: {
        ...prev.raceRally.brakes,
        vehicleMassKg: car.vehicleMassKg,
        staticFrontPct: car.staticFrontPct,
        cgHeightMm: car.cgHeightMm,
        wheelbaseMm: car.wheelbaseMm,
        tireRadiusMm: car.tireRadiusMm,
        frontDiscDiaMm: car.frontDiscDiaMm,
        rearDiscDiaMm: car.rearDiscDiaMm,
        targetDecelG: car.targetDecelG,
      },
      rideArb: {
        ...prev.raceRally.rideArb,
        flWeightKg: flKg,
        frWeightKg: frKg,
        rlWeightKg: rlKg,
        rrWeightKg: rrKg,
        frontTrackMm: car.frontTrackMm,
        rearTrackMm: car.rearTrackMm,
      },
      steering: {
        ...prev.raceRally.steering,
        wheelbaseMm: car.wheelbaseMm,
        kingpinTrackMm,
      },
      cg: {
        ...prev.raceRally.cg,
        wheelbaseMm: car.wheelbaseMm,
        tireRadiusMm: car.tireRadiusMm,
        levelFrontWeightKg: frontAxleKg,
        levelRearWeightKg: rearAxleKg,
        testBrakeG: car.targetDecelG,
      },
      fuelExhaust: {
        ...prev.raceRally.fuelExhaust,
        targetHp: car.targetHp,
        cylinders: car.cylinders,
        fuelType: car.fuelType,
        displacementCc: car.engineDisplacementCc,
        peakRpm: car.redlineRpm,
      },
    },
    extended: {
      ...prev.extended,
      shafts: {
        ...prev.extended.shafts,
        engineTorqueNm: car.engineTorqueNm,
        finalDriveRatio: car.finalDrive,
        maxEngineRpm: car.redlineRpm,
      },
      wheelOffset: {
        ...prev.extended.wheelOffset,
        newWheel: {
          ...prev.extended.wheelOffset.newWheel,
          rimDiaIn: car.wheelRimDiaIn,
          tireWidthMm: car.tireWidthMm,
          tireAspectPct: car.tireAspectPct,
        },
      },
      aero: {
        ...prev.extended.aero,
        wheelbaseMm: car.wheelbaseMm,
      },
    },
    extended2: {
      ...prev.extended2,
      pieCuts: {
        ...prev.extended2.pieCuts,
        firingOrder: car.firingOrder,
        targetPeakTorqueRpm: car.peakTorqueRpm,
      },
      brakeThermal: {
        ...prev.extended2.brakeThermal,
        vehicleMassKg: car.vehicleMassKg,
        frontBrakeBiasPct: car.frontBrakeBiasPct,
        frontRotorDiaMm: car.frontDiscDiaMm,
        decelerationG: car.targetDecelG,
      },
      surgeTanks: {
        ...prev.extended2.surgeTanks,
        engineHp: car.targetHp,
        fuelType: surgeFuel,
      },
      brakeBells: {
        ...prev.extended2.brakeBells,
        hubPcdMm: car.hubPcdMm,
        hubNumStuds: car.hubNumStuds,
        hubSpigotDiaMm: car.hubSpigotDiaMm,
        hubFlangeDiaMm: car.hubFlangeDiaMm,
        hubStudHoleDiaMm: car.hubStudHoleDiaMm,
        knuckleLugsCentersMm: car.knuckleLugsCentersMm,
        knuckleBoltDiaMm: car.knuckleBoltDiaMm,
        knuckleRadiusFromAxleMm: car.knuckleRadiusFromAxleMm,
        wheelRimDiaIn: car.wheelRimDiaIn,
        wheelBarrelInnerDiaMm: car.wheelBarrelInnerDiaMm,
        wheelSpokeXClearanceMm: car.wheelSpokeXClearanceMm,
      },
      radialAdapters: {
        ...prev.extended2.radialAdapters,
        knuckleLugsCentersMm: car.knuckleLugsCentersMm,
        knuckleBoltDiaMm: car.knuckleBoltDiaMm,
        knuckleRadiusFromAxleMm: car.knuckleRadiusFromAxleMm,
        targetRotorDiaMm: car.frontDiscDiaMm,
      },
      drySumpTank: {
        ...prev.extended2.drySumpTank,
        engineDisplacementCc: car.engineDisplacementCc,
        maxRpm: car.redlineRpm,
      },
    },
  };
}

export function applyCarProfileToCage(
  car: CarProfile,
  prev: CageAssemblyInput,
  unit: 'mm' | 'in' = 'mm'
): CageAssemblyInput {
  let next = prev;
  if (prev.templateId === 'escort-gr4' && car.escortEnginePreset) {
    next = {
      ...next,
      escortEnginePreset: car.escortEnginePreset,
    };
  }
  if (!next.kitSpec) return next;
  const sc = unit === 'in' ? 1 / 25.4 : 1;
  const dec = unit === 'in' ? 2 : 0;
  return {
    ...next,
    kitSpec: {
      ...next.kitSpec,
      frontTrack: Number((car.frontTrackMm * sc).toFixed(dec)),
      rearTrack: Number((car.rearTrackMm * sc).toFixed(dec)),
    },
  };
}

export function downloadCarPackFile(
  car: CarProfile,
  linkedProjects: SavedProjectRecord[]
): void {
  const envelope = {
    format: 'formmetal-car-pack',
    version: 1,
    exportedAt: new Date().toISOString(),
    carProfile: car,
    linkedProjects,
  };
  const blob = new Blob([JSON.stringify(envelope, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName =
    car.name.trim().replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'Car-Pack';
  a.href = url;
  a.download = `${safeName}.carpack.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
