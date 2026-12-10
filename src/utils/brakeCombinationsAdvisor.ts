import {
  BrakeBellInput,
  FloatingBobbinInput,
  RadialAdapterInput,
  WILWOOD_CALIPER_CATALOG,
  WILWOOD_ROTOR_CATALOG,
  WilwoodCaliperSpec,
  WilwoodRotorSpec,
} from './raceRallyExtendedMath2';

export type CompetitionDiscipline =
  | 'gravel-rally'
  | 'tarmac-rally'
  | 'circuit-racing'
  | 'trackday-fastroad'
  | 'hillclimb-sprint';

export interface VehiclePlatformPreset {
  id: string;
  name: string;
  category: string;
  typicalWeightKg: number;
  hubPcdMm: number;
  hubNumStuds: number;
  hubSpigotDiaMm: number;
  hubFlangeDiaMm: number;
  hubStudHoleDiaMm: number;
  knuckleLugsCentersMm: number;
  knuckleBoltDiaMm: number;
  knuckleRadiusFromAxleMm: number;
  defaultRotorCenterOffsetMm: number;
  defaultWheelRimDiaIn: number;
  defaultSpokeXClearanceMm: number;
  defaultFrontBiasPct: number;
  notes: string;
}

export const VEHICLE_PLATFORMS: VehiclePlatformPreset[] = [
  {
    id: 'ford-escort-mk2',
    name: 'Ford Escort Mk1 / Mk2',
    category: 'Historic RWD Rally & Touring',
    typicalWeightKg: 940,
    hubPcdMm: 108.0, // 4x108 (4x4.25")
    hubNumStuds: 4,
    hubSpigotDiaMm: 63.5,
    hubFlangeDiaMm: 142.0,
    hubStudHoleDiaMm: 12.5,
    knuckleLugsCentersMm: 82.55, // 3.25" Group 4 / RS knuckle lugs
    knuckleBoltDiaMm: 10.0,
    knuckleRadiusFromAxleMm: 128.0,
    defaultRotorCenterOffsetMm: 36.0,
    defaultWheelRimDiaIn: 13,
    defaultSpokeXClearanceMm: 44.0,
    defaultFrontBiasPct: 68,
    notes: 'Legendary RWD rally car. Uses 13" Minilites for gravel stages and 15" for tarmac stages.',
  },
  {
    id: 'sierra-cosworth',
    name: 'Ford Sierra RS Cosworth 3-Door / Sapphire',
    category: 'Group A Rally & Touring Car',
    typicalWeightKg: 1220,
    hubPcdMm: 108.0,
    hubNumStuds: 4,
    hubSpigotDiaMm: 63.5,
    hubFlangeDiaMm: 148.0,
    hubStudHoleDiaMm: 12.5,
    knuckleLugsCentersMm: 89.0, // Sierra OEM axial lugs
    knuckleBoltDiaMm: 12.0,
    knuckleRadiusFromAxleMm: 136.0,
    defaultRotorCenterOffsetMm: 38.0,
    defaultWheelRimDiaIn: 15,
    defaultSpokeXClearanceMm: 46.0,
    defaultFrontBiasPct: 66,
    notes: 'High speed turbo touring car. Typically runs 15" rally rims or 17" BBS touring car wheels.',
  },
  {
    id: 'bmw-e36-e46',
    name: 'BMW 3-Series (E36 / E46 M3)',
    category: 'Track Day, Cup & Time Attack',
    typicalWeightKg: 1340,
    hubPcdMm: 120.0, // 5x120
    hubNumStuds: 5,
    hubSpigotDiaMm: 72.6,
    hubFlangeDiaMm: 155.0,
    hubStudHoleDiaMm: 12.5,
    knuckleLugsCentersMm: 122.0, // OEM upright mounting centers
    knuckleBoltDiaMm: 12.0,
    knuckleRadiusFromAxleMm: 142.0,
    defaultRotorCenterOffsetMm: 42.0,
    defaultWheelRimDiaIn: 17,
    defaultSpokeXClearanceMm: 48.0,
    defaultFrontBiasPct: 67,
    notes: 'Popular track chassis. Minimum 17" wheels required for 330mm–355mm rotor big brake packages.',
  },
  {
    id: 'mazda-miata-na-nb',
    name: 'Mazda Miata / MX-5 (NA / NB)',
    category: 'Lightweight Roadster & Track',
    typicalWeightKg: 980,
    hubPcdMm: 100.0, // 4x100
    hubNumStuds: 4,
    hubSpigotDiaMm: 54.1,
    hubFlangeDiaMm: 138.0,
    hubStudHoleDiaMm: 12.5,
    knuckleLugsCentersMm: 130.0,
    knuckleBoltDiaMm: 10.0,
    knuckleRadiusFromAxleMm: 122.0,
    defaultRotorCenterOffsetMm: 32.0,
    defaultWheelRimDiaIn: 15,
    defaultSpokeXClearanceMm: 42.0,
    defaultFrontBiasPct: 64,
    notes: 'Lightweight roadster. 15" 6UL / RPF1 wheels run 11.75" (298.5mm) or 12.19" (309mm) rotors.',
  },
  {
    id: 'classic-mini',
    name: 'Classic Mini Cooper S (Rally/Sprint)',
    category: 'Ultralight Historic Motorsport',
    typicalWeightKg: 680,
    hubPcdMm: 101.6, // 4x4"
    hubNumStuds: 4,
    hubSpigotDiaMm: 57.1,
    hubFlangeDiaMm: 130.0,
    hubStudHoleDiaMm: 10.5,
    knuckleLugsCentersMm: 76.2, // 3.0" lugs
    knuckleBoltDiaMm: 9.52, // 3/8"
    knuckleRadiusFromAxleMm: 110.0,
    defaultRotorCenterOffsetMm: 28.0,
    defaultWheelRimDiaIn: 13,
    defaultSpokeXClearanceMm: 38.0,
    defaultFrontBiasPct: 70,
    notes: 'Ultra compact packaging. Requires compact 4-pot calipers like Wilwood Powerlite under 13" rims.',
  },
  {
    id: 'honda-civic-eg-ek',
    name: 'Honda Civic (EG / EK / DC2 Integra)',
    category: 'FF Clubman Racing & Time Attack',
    typicalWeightKg: 1050,
    hubPcdMm: 100.0,
    hubNumStuds: 4,
    hubSpigotDiaMm: 56.1,
    hubFlangeDiaMm: 140.0,
    hubStudHoleDiaMm: 12.5,
    knuckleLugsCentersMm: 140.0,
    knuckleBoltDiaMm: 12.0,
    knuckleRadiusFromAxleMm: 126.0,
    defaultRotorCenterOffsetMm: 34.0,
    defaultWheelRimDiaIn: 15,
    defaultSpokeXClearanceMm: 44.0,
    defaultFrontBiasPct: 72,
    notes: 'Front heavy FWD circuit car. Requires high thermal front disc capacity (298mm or 310mm x 1.25").',
  },
  {
    id: 'subaru-impreza-wrx',
    name: 'Subaru Impreza WRX STI / Mitsubishi Evo',
    category: '4WD Turbo Rally & Time Attack',
    typicalWeightKg: 1380,
    hubPcdMm: 114.3, // 5x114.3
    hubNumStuds: 5,
    hubSpigotDiaMm: 56.1,
    hubFlangeDiaMm: 150.0,
    hubStudHoleDiaMm: 12.5,
    knuckleLugsCentersMm: 145.0,
    knuckleBoltDiaMm: 12.0,
    knuckleRadiusFromAxleMm: 145.0,
    defaultRotorCenterOffsetMm: 44.0,
    defaultWheelRimDiaIn: 17,
    defaultSpokeXClearanceMm: 48.0,
    defaultFrontBiasPct: 65,
    notes: 'High torque AWD. Typically runs 17" or 18" wheels with 330mm–355mm rotor rings and 4/6-pot calipers.',
  },
];

export interface SuggestedBrakeCombination {
  id: string;
  name: string;
  badge: 'Recommended' | 'Maximum Disc Fit' | 'Ultralight Sprint' | 'Budget Track';
  wheelSizeIn: number;
  discipline: CompetitionDiscipline;
  targetVehicleIds: string[]; // ['all'] or specific IDs
  // Rotor & Caliper
  rotorPresetId: string;
  rotorName: string;
  rotorDiaMm: number;
  rotorDiaIn: number;
  rotorThicknessMm: number;
  rotorBoltPcdMm: number;
  numRotorBolts: number;
  mountingType: 'bolted' | 'floating-bobbins';
  caliperPresetId: string;
  caliperName: string;
  caliperType: 'lug' | 'radial';
  pistonCount: number;
  // Packaging Clearances inside target wheel
  estimatedBarrelClearanceMm: number;
  estimatedSpokeClearanceMm: number;
  barrelStatus: 'Clear (>18mm)' | 'Optimal (12-18mm)' | 'Tight (6-12mm)';
  spokeStatus: 'Generous (>8mm)' | 'Clear (4-8mm)' | 'Tight (2-4mm)';
  // Thermal & Duty Rating
  thermalEnvelopeNote: string;
  packageTotalMassKg: number; // rotor ring + caliper + bell + bracket
  description: string;
  keyAdvantages: string[];
}

export const SUGGESTED_BRAKE_PACKAGES: SuggestedBrakeCombination[] = [
  // ==========================================
  // 13" WHEEL COMBINATIONS
  // ==========================================
  {
    id: 'pkg-13in-gravel-powerlite',
    name: '13" Wheel Forest Rally Ultralight Spec (Powerlite 4-Pot + 10.25" Disc)',
    badge: 'Recommended',
    wheelSizeIn: 13,
    discipline: 'gravel-rally',
    targetVehicleIds: ['ford-escort-mk2', 'classic-mini', 'all'],
    rotorPresetId: 'wilwood-1025-081',
    rotorName: 'Wilwood Ultralite 10.25" × 0.81" (260.4mm)',
    rotorDiaMm: 260.4,
    rotorDiaIn: 10.25,
    rotorThicknessMm: 20.6,
    rotorBoltPcdMm: 139.7,
    numRotorBolts: 6,
    mountingType: 'bolted',
    caliperPresetId: 'powerlite-4pot',
    caliperName: 'Wilwood Powerlite 4-Pot (Lug 3.50")',
    caliperType: 'lug',
    pistonCount: 4,
    estimatedBarrelClearanceMm: 12.3,
    estimatedSpokeClearanceMm: 44.0,
    barrelStatus: 'Optimal (12-18mm)',
    spokeStatus: 'Generous (>8mm)',
    thermalEnvelopeNote: 'Rally Forest Stage Duty (rated to 550°C). Curved vane friction face handles repeated hairpins.',
    packageTotalMassKg: 5.6,
    keyAdvantages: [
      'Fits inside genuine 13" Minilite, Compomotive & Revolution rally rims with generous barrel clearance.',
      'Ultralight 4-piston caliper reduces unsprung mass for faster suspension response over gravel ruts.',
      'Extremely compact caliper outer profile clears tight spokes on classic period rally wheels.',
    ],
    description:
      'The benchmark competition package for Mk1/Mk2 Escorts, Talbot Sunbeams, and historic rally cars running 13" wheels on gravel stages.',
  },
  {
    id: 'pkg-13in-tarmac-maxfit',
    name: '13" Wheel Tarmac Sprint Spec (Powerlite 4-Pot + 10.75" Max Fit Disc)',
    badge: 'Maximum Disc Fit',
    wheelSizeIn: 13,
    discipline: 'tarmac-rally',
    targetVehicleIds: ['ford-escort-mk2', 'all'],
    rotorPresetId: 'wilwood-1075-081',
    rotorName: 'Wilwood Ultralite 10.75" × 0.81" (273.0mm)',
    rotorDiaMm: 273.0,
    rotorDiaIn: 10.75,
    rotorThicknessMm: 20.6,
    rotorBoltPcdMm: 177.8,
    numRotorBolts: 8,
    mountingType: 'bolted',
    caliperPresetId: 'powerlite-4pot',
    caliperName: 'Wilwood Powerlite 4-Pot (Lug 3.50")',
    caliperType: 'lug',
    pistonCount: 4,
    estimatedBarrelClearanceMm: 6.0,
    estimatedSpokeClearanceMm: 42.0,
    barrelStatus: 'Tight (6-12mm)',
    spokeStatus: 'Generous (>8mm)',
    thermalEnvelopeNote: 'Maximum rotor diameter possible under 13" motorsport wheels. Place balance tape weights inboard.',
    packageTotalMassKg: 6.2,
    keyAdvantages: [
      'Pushes rotor diameter to 273mm for maximum braking torque inside 13" rims.',
      'Standard 8-on-7.00" bolt circle matches wide Wilwood rotor catalogue.',
      'Proven tarmac rally setup on Compomotive CXR & ML 13" wheels.',
    ],
    description:
      'Provides maximum clamping leverage and pad surface area for 13" wheels, ideal for tarmac sprints, hillclimbs, and club rallies.',
  },

  // ==========================================
  // 14" WHEEL COMBINATIONS
  // ==========================================
  {
    id: 'pkg-14in-gt-powerlite',
    name: '14" Wheel Clubman Spec (Powerlite 4-Pot + 11.00" × 0.81" Disc)',
    badge: 'Recommended',
    wheelSizeIn: 14,
    discipline: 'tarmac-rally',
    targetVehicleIds: ['ford-escort-mk2', 'classic-mini', 'all'],
    rotorPresetId: 'wilwood-1100-081',
    rotorName: 'Wilwood GT 11.00" × 0.81" (279.4mm)',
    rotorDiaMm: 279.4,
    rotorDiaIn: 11.00,
    rotorThicknessMm: 20.6,
    rotorBoltPcdMm: 177.8,
    numRotorBolts: 8,
    mountingType: 'bolted',
    caliperPresetId: 'powerlite-4pot',
    caliperName: 'Wilwood Powerlite 4-Pot (Lug 3.50")',
    caliperType: 'lug',
    pistonCount: 4,
    estimatedBarrelClearanceMm: 15.8,
    estimatedSpokeClearanceMm: 44.0,
    barrelStatus: 'Optimal (12-18mm)',
    spokeStatus: 'Generous (>8mm)',
    thermalEnvelopeNote: 'Optimal cooling airflow through 14" wheel barrel. Ideal for sub-1100kg track cars.',
    packageTotalMassKg: 6.5,
    keyAdvantages: [
      'Generous 15.8mm barrel margin provides ample clearance for wheel balance weights.',
      '279.4mm (11.00") rotor provides strong stopping power without excessive rotating inertia.',
    ],
    description:
      'The sweet-spot package for classic cars with 14" wheels such as Datsun 510, AE86, and Peugeot 205 GTI.',
  },

  // ==========================================
  // 15" WHEEL COMBINATIONS
  // ==========================================
  {
    id: 'pkg-15in-tarmac-dynapro',
    name: '15" Wheel Tarmac Rally & Track Benchmark (Dynapro Radial + 12.19" × 0.81" Disc)',
    badge: 'Recommended',
    wheelSizeIn: 15,
    discipline: 'tarmac-rally',
    targetVehicleIds: ['ford-escort-mk2', 'sierra-cosworth', 'mazda-miata-na-nb', 'honda-civic-eg-ek', 'all'],
    rotorPresetId: 'wilwood-1219-081',
    rotorName: 'Wilwood GT 12.19" × 0.81" (309.6mm)',
    rotorDiaMm: 309.6,
    rotorDiaIn: 12.19,
    rotorThicknessMm: 20.6,
    rotorBoltPcdMm: 177.8,
    numRotorBolts: 8,
    mountingType: 'bolted',
    caliperPresetId: 'dynapro-radial',
    caliperName: 'Wilwood Dynapro Radial (Radial 130mm)',
    caliperType: 'radial',
    pistonCount: 4,
    estimatedBarrelClearanceMm: 9.7,
    estimatedSpokeClearanceMm: 8.5,
    barrelStatus: 'Optimal (12-18mm)',
    spokeStatus: 'Generous (>8mm)',
    thermalEnvelopeNote: 'Track and closed-road stage rated to 620°C. Curved vanes pump 25% more cooling airflow.',
    packageTotalMassKg: 8.2,
    keyAdvantages: [
      'Radial mounting allows millimeter-precise caliper centering and shimming.',
      '9.7mm rim barrel clearance easily accommodates stick-on wheel balance weights.',
      'Slim caliper outer profile clears tight wheel spokes on classic rally wheels (Compomotive MO / Revolution).',
    ],
    description:
      'The most versatile, proven setup for 15" wheels across Escort Mk2, Sierra, Miata, and Civic platforms.',
  },
  {
    id: 'pkg-15in-heavy-superlite',
    name: '15" Wheel Severe Endurance Spec (Superlite 4R + 11.75" × 1.25" Heavy Duty Disc)',
    badge: 'Maximum Disc Fit',
    wheelSizeIn: 15,
    discipline: 'circuit-racing',
    targetVehicleIds: ['sierra-cosworth', 'honda-civic-eg-ek', 'all'],
    rotorPresetId: 'wilwood-1175-125',
    rotorName: 'Wilwood HD 11.75" × 1.25" (298.5mm)',
    rotorDiaMm: 298.5,
    rotorDiaIn: 11.75,
    rotorThicknessMm: 31.8,
    rotorBoltPcdMm: 177.8,
    numRotorBolts: 8,
    mountingType: 'bolted',
    caliperPresetId: 'superlite-4r-radial',
    caliperName: 'Wilwood Forged Superlite 4R (Radial 180mm)',
    caliperType: 'radial',
    pistonCount: 4,
    estimatedBarrelClearanceMm: 12.8,
    estimatedSpokeClearanceMm: 4.5,
    barrelStatus: 'Optimal (12-18mm)',
    spokeStatus: 'Clear (4-8mm)',
    thermalEnvelopeNote: 'Heavy 32mm thick rotor ring absorbs enormous heat sinks without fade up to 720°C.',
    packageTotalMassKg: 10.4,
    keyAdvantages: [
      'Huge 31.8mm (1.25") rotor thickness resists thermal cracking during 30+ minute circuit race stints.',
      'Forged Superlite caliper body provides extreme beam stiffness for zero pad taper.',
      'Thick 20mm race pads offer 3× the wear life of thinner clubman pads.',
    ],
    description:
      'Engineered for turbocharged or heavy vehicles racing on 15" wheels that suffer from brake fade on standard width discs.',
  },
  {
    id: 'pkg-15in-miata-ultralight',
    name: '15" Wheel Lightweight Sprint (Dynalite + 11.75" × 0.81" Ultralite Disc)',
    badge: 'Ultralight Sprint',
    wheelSizeIn: 15,
    discipline: 'hillclimb-sprint',
    targetVehicleIds: ['mazda-miata-na-nb', 'classic-mini', 'all'],
    rotorPresetId: 'wilwood-1175-081',
    rotorName: 'Wilwood Ultralite 11.75" × 0.81" (298.5mm)',
    rotorDiaMm: 298.5,
    rotorDiaIn: 11.75,
    rotorThicknessMm: 20.6,
    rotorBoltPcdMm: 177.8,
    numRotorBolts: 8,
    mountingType: 'bolted',
    caliperPresetId: 'forged-dynalite',
    caliperName: 'Wilwood Forged Dynalite (Lug 5.25")',
    caliperType: 'lug',
    pistonCount: 4,
    estimatedBarrelClearanceMm: 16.3,
    estimatedSpokeClearanceMm: 9.0,
    barrelStatus: 'Optimal (12-18mm)',
    spokeStatus: 'Generous (>8mm)',
    thermalEnvelopeNote: 'Perfect for sub-1050kg sprint cars. Extremely low rotational inertia and unsprung mass.',
    packageTotalMassKg: 7.2,
    keyAdvantages: [
      'Cuts over 3.2 kg of unsprung mass per front corner compared to OEM brakes.',
      'Unrestricted airflow through 15" barrel prevents heat soaking into ball joints.',
      'Budget friendly consumables with widely available replacement rings and pads.',
    ],
    description:
      'The ultimate lightweight roadster and sprint package for NA/NB Miatas, Lotuses, and hillclimb specials.',
  },

  // ==========================================
  // 17" WHEEL COMBINATIONS
  // ==========================================
  {
    id: 'pkg-17in-track-superlite',
    name: '17" Wheel Track & Time Attack Benchmark (Superlite 4R + 12.88" × 1.25" Floating Disc)',
    badge: 'Recommended',
    wheelSizeIn: 17,
    discipline: 'circuit-racing',
    targetVehicleIds: ['bmw-e36-e46', 'sierra-cosworth', 'subaru-impreza-wrx', 'all'],
    rotorPresetId: 'wilwood-1288-125',
    rotorName: 'Wilwood Spec 37 12.88" × 1.25" (327.2mm)',
    rotorDiaMm: 327.2,
    rotorDiaIn: 12.88,
    rotorThicknessMm: 31.8,
    rotorBoltPcdMm: 222.25,
    numRotorBolts: 12,
    mountingType: 'floating-bobbins',
    caliperPresetId: 'superlite-4r-radial',
    caliperName: 'Wilwood Forged Superlite 4R (Radial 180mm)',
    caliperType: 'radial',
    pistonCount: 4,
    estimatedBarrelClearanceMm: 23.9,
    estimatedSpokeClearanceMm: 7.5,
    barrelStatus: 'Clear (>18mm)',
    spokeStatus: 'Clear (4-8mm)',
    thermalEnvelopeNote: 'Spec 37 proprietary iron alloy withstands sustained 720°C race conditions without distortion.',
    packageTotalMassKg: 11.2,
    keyAdvantages: [
      '12-bolt 8.75" PCD allows floating bobbin hardware to eliminate disc coning.',
      '327mm diameter offers 22% higher braking torque than 300mm discs for the same pedal pressure.',
      'Radial 180mm caliper bracket is easily fabricated and provides rock solid caliper positioning.',
    ],
    description:
      'The definitive competition package for BMW E36/E46, Sierra Cosworth, and Japanese turbo platforms running 17" track wheels.',
  },
  {
    id: 'pkg-17in-max-rotor-gt',
    name: '17" Wheel Maximum Diameter Fit (Superlite 4R + 13.06" × 1.25" Disc)',
    badge: 'Maximum Disc Fit',
    wheelSizeIn: 17,
    discipline: 'circuit-racing',
    targetVehicleIds: ['bmw-e36-e46', 'subaru-impreza-wrx', 'all'],
    rotorPresetId: 'wilwood-1306-125',
    rotorName: 'Wilwood GT 13.06" × 1.25" (331.7mm)',
    rotorDiaMm: 331.7,
    rotorDiaIn: 13.06,
    rotorThicknessMm: 31.8,
    rotorBoltPcdMm: 222.25,
    numRotorBolts: 12,
    mountingType: 'floating-bobbins',
    caliperPresetId: 'superlite-4r-radial',
    caliperName: 'Wilwood Forged Superlite 4R (Radial 180mm)',
    caliperType: 'radial',
    pistonCount: 4,
    estimatedBarrelClearanceMm: 21.7,
    estimatedSpokeClearanceMm: 6.5,
    barrelStatus: 'Clear (>18mm)',
    spokeStatus: 'Clear (4-8mm)',
    thermalEnvelopeNote: 'Maximum thermal mass and torque leverage possible under 17" competition wheels.',
    packageTotalMassKg: 11.8,
    keyAdvantages: [
      'Pushes rotor diameter to 331.7mm for maximum stopping leverage.',
      '48 curved directional vanes provide maximum heat dissipation.',
      'Compatible with floating bobbins or fixed 12-bolt NAS hardware.',
    ],
    description:
      'Ideal for heavy, fast touring and GT cars on 17" wheels where maximum thermal capacity is mandatory.',
  },

  // ==========================================
  // 18" WHEEL COMBINATIONS
  // ==========================================
  {
    id: 'pkg-18in-endurance-1400',
    name: '18" Wheel Pro Endurance Spec (Superlite 4R + 14.00" × 1.25" / 355mm Disc)',
    badge: 'Recommended',
    wheelSizeIn: 18,
    discipline: 'circuit-racing',
    targetVehicleIds: ['bmw-e36-e46', 'subaru-impreza-wrx', 'all'],
    rotorPresetId: 'wilwood-1400-125',
    rotorName: 'Wilwood Super+ 14.00" × 1.25" (355.6mm)',
    rotorDiaMm: 355.6,
    rotorDiaIn: 14.0,
    rotorThicknessMm: 31.8,
    rotorBoltPcdMm: 222.25,
    numRotorBolts: 12,
    mountingType: 'floating-bobbins',
    caliperPresetId: 'superlite-4r-radial',
    caliperName: 'Wilwood Forged Superlite 4R (Radial 180mm)',
    caliperType: 'radial',
    pistonCount: 4,
    estimatedBarrelClearanceMm: 22.2,
    estimatedSpokeClearanceMm: 7.0,
    barrelStatus: 'Clear (>18mm)',
    spokeStatus: 'Clear (4-8mm)',
    thermalEnvelopeNote: 'GT Endurance rated to 750°C. Massive 355mm diameter disc provides unstoppable braking power.',
    packageTotalMassKg: 13.5,
    keyAdvantages: [
      'Full 14.00" (355.6mm) floating disc diameter fills 18" rim with commanding presence.',
      'Floating bobbin drive accommodates 0.75mm thermal expansion without rotor distortion.',
      'Ample 32mm barrel clearance accommodates motorsport tire pressure sensors and cooling ducts.',
    ],
    description:
      'The premier high-horsepower circuit and GT racing package for 18" wheels on M3, Evo, STI, and Skyline GT-R platforms.',
  },
];

export function findSuggestedBrakeCombinations(
  wheelSizeIn: number,
  platformId?: string,
  discipline?: CompetitionDiscipline
): SuggestedBrakeCombination[] {
  const targetDia = wheelSizeIn || 15;

  let matches = SUGGESTED_BRAKE_PACKAGES.filter((pkg) => {
    // Check if rim size matches
    return pkg.wheelSizeIn === targetDia;
  });

  // If no exact match for this rim size, fallback to closest available
  if (matches.length === 0) {
    if (targetDia <= 13) {
      matches = SUGGESTED_BRAKE_PACKAGES.filter((p) => p.wheelSizeIn === 13);
    } else if (targetDia === 14) {
      // 14" wheels can run 13" setups with extra barrel clearance
      matches = SUGGESTED_BRAKE_PACKAGES.filter((p) => p.wheelSizeIn === 13);
    } else if (targetDia === 16) {
      // 16" wheels can comfortably run 15" setups
      matches = SUGGESTED_BRAKE_PACKAGES.filter((p) => p.wheelSizeIn === 15);
    } else {
      matches = SUGGESTED_BRAKE_PACKAGES.filter((p) => p.wheelSizeIn === 17);
    }
  }

  // Sort: platform matches first, then discipline matches, then 'Recommended' badge
  return matches.sort((a, b) => {
    const aPlat = platformId && (a.targetVehicleIds.includes(platformId) || a.targetVehicleIds.includes('all')) ? 1 : 0;
    const bPlat = platformId && (b.targetVehicleIds.includes(platformId) || b.targetVehicleIds.includes('all')) ? 1 : 0;
    if (aPlat !== bPlat) return bPlat - aPlat;

    const aDisc = discipline && a.discipline === discipline ? 1 : 0;
    const bDisc = discipline && b.discipline === discipline ? 1 : 0;
    if (aDisc !== bDisc) return bDisc - aDisc;

    if (a.badge === 'Recommended' && b.badge !== 'Recommended') return -1;
    if (b.badge === 'Recommended' && a.badge !== 'Recommended') return 1;

    return 0;
  });
}
