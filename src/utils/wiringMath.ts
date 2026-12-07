import {
  WireCircuitId,
  WireCircuitSpec,
  WireEnvironmentZone,
  WireGaugeMatrixRow,
  WireGaugeSpec,
  WireInsulationStandard,
  WireSpecInput,
  WireSpecResult,
} from '../types/engineering';

export const WIRE_GAUGES: WireGaugeSpec[] = [
  {
    id: '24awg',
    awgLabel: '24 AWG',
    metricMm2: 0.22,
    actualAreaMm2: 0.205,
    stranding: '19/36',
    nominalOdMm: 1.09,
    baseAmpacity105C: 3.5,
    baseAmpacity150C: 5.0,
    massGramsPerM: 3.4,
    deutschContact: 'Deutsch Size 22D / 20',
  },
  {
    id: '22awg',
    awgLabel: '22 AWG',
    metricMm2: 0.35,
    actualAreaMm2: 0.326,
    stranding: '19/34',
    nominalOdMm: 1.24,
    baseAmpacity105C: 5.5,
    baseAmpacity150C: 7.5,
    massGramsPerM: 5.0,
    deutschContact: 'Deutsch Size 20 (DTM/AS)',
  },
  {
    id: '20awg',
    awgLabel: '20 AWG',
    metricMm2: 0.5,
    actualAreaMm2: 0.518,
    stranding: '19/32',
    nominalOdMm: 1.45,
    baseAmpacity105C: 8.5,
    baseAmpacity150C: 11.5,
    massGramsPerM: 7.4,
    deutschContact: 'Deutsch Size 20 / Size 16',
  },
  {
    id: '18awg',
    awgLabel: '18 AWG',
    metricMm2: 0.75,
    actualAreaMm2: 0.823,
    stranding: '19/30',
    nominalOdMm: 1.75,
    baseAmpacity105C: 12.0,
    baseAmpacity150C: 16.0,
    massGramsPerM: 11.2,
    deutschContact: 'Deutsch Size 16 (DT)',
  },
  {
    id: '16awg',
    awgLabel: '16 AWG',
    metricMm2: 1.25,
    actualAreaMm2: 1.31,
    stranding: '19/29',
    nominalOdMm: 2.05,
    baseAmpacity105C: 17.0,
    baseAmpacity150C: 22.0,
    massGramsPerM: 16.8,
    deutschContact: 'Deutsch Size 16 (DT/DTP)',
  },
  {
    id: '14awg',
    awgLabel: '14 AWG',
    metricMm2: 2.0,
    actualAreaMm2: 2.08,
    stranding: '19/27',
    nominalOdMm: 2.55,
    baseAmpacity105C: 24.0,
    baseAmpacity150C: 31.0,
    massGramsPerM: 25.4,
    deutschContact: 'Deutsch Size 16 / 12 (DTP)',
  },
  {
    id: '12awg',
    awgLabel: '12 AWG',
    metricMm2: 3.0,
    actualAreaMm2: 3.31,
    stranding: '37/28',
    nominalOdMm: 3.15,
    baseAmpacity105C: 34.0,
    baseAmpacity150C: 44.0,
    massGramsPerM: 38.6,
    deutschContact: 'Deutsch Size 12 (DTP) / Size 8',
  },
  {
    id: '10awg',
    awgLabel: '10 AWG',
    metricMm2: 5.0,
    actualAreaMm2: 5.26,
    stranding: '37/26',
    nominalOdMm: 3.9,
    baseAmpacity105C: 48.0,
    baseAmpacity150C: 62.0,
    massGramsPerM: 60.5,
    deutschContact: 'Deutsch Size 8 (DTHD) / M6 Lug',
  },
  {
    id: '8awg',
    awgLabel: '8 AWG',
    metricMm2: 8.5,
    actualAreaMm2: 8.37,
    stranding: '133/29',
    nominalOdMm: 5.4,
    baseAmpacity105C: 70.0,
    baseAmpacity150C: 88.0,
    massGramsPerM: 94.0,
    deutschContact: 'Deutsch Size 4 / M8 Ring Lug',
  },
  {
    id: '6awg',
    awgLabel: '6 AWG',
    metricMm2: 13.5,
    actualAreaMm2: 13.3,
    stranding: '133/27',
    nominalOdMm: 6.9,
    baseAmpacity105C: 96.0,
    baseAmpacity150C: 120.0,
    massGramsPerM: 148.0,
    deutschContact: 'M8 / M10 Hydraulic Crimp Lug',
  },
  {
    id: '4awg',
    awgLabel: '4 AWG',
    metricMm2: 21.2,
    actualAreaMm2: 21.15,
    stranding: '133/25',
    nominalOdMm: 8.8,
    baseAmpacity105C: 135.0,
    baseAmpacity150C: 165.0,
    massGramsPerM: 228.0,
    deutschContact: 'M8 / M10 Heavy Copper Lug',
  },
  {
    id: '2awg',
    awgLabel: '2 AWG',
    metricMm2: 33.6,
    actualAreaMm2: 33.62,
    stranding: '665/30',
    nominalOdMm: 11.2,
    baseAmpacity105C: 185.0,
    baseAmpacity150C: 220.0,
    massGramsPerM: 355.0,
    deutschContact: 'M10 / 3/8" Starter Battery Lug',
  },
  {
    id: '1-0awg',
    awgLabel: '1/0 AWG',
    metricMm2: 53.5,
    actualAreaMm2: 53.49,
    stranding: '1045/30',
    nominalOdMm: 13.8,
    baseAmpacity105C: 245.0,
    baseAmpacity150C: 290.0,
    massGramsPerM: 560.0,
    deutschContact: 'M10 / M12 Bulkhead Stud & Lug',
  },
  {
    id: '2-0awg',
    awgLabel: '2/0 AWG',
    metricMm2: 67.4,
    actualAreaMm2: 67.43,
    stranding: '1330/30',
    nominalOdMm: 15.6,
    baseAmpacity105C: 285.0,
    baseAmpacity150C: 340.0,
    massGramsPerM: 710.0,
    deutschContact: 'M10 / M12 Heavy Starter Lug',
  },
];

export const WIRE_INSULATION_SPECS: Array<{
  id: Exclude<WireInsulationStandard, 'auto'>;
  label: string;
  shortLabel: string;
  tempRatingC: number;
  jacketMaterial: string;
  notes: string;
}> = [
  {
    id: 'm22759-32-tefzel',
    label: 'MIL-W-22759/32 (ETFE Tefzel 150°C)',
    shortLabel: 'M22759/32 Tefzel',
    tempRatingC: 150,
    jacketMaterial: 'Cross-linked ETFE fluoropolymer over tin/silver-plated Cu',
    notes: 'Motorsport standard: ultra-thin tough wall, fuel/oil/coolant immune, zero cold-flow under DR-25.',
  },
  {
    id: 'm27500-shielded',
    label: 'M27500-22TE2T14 (Shielded Twisted ETFE 150°C)',
    shortLabel: 'M27500 Shielded ETFE',
    tempRatingC: 150,
    jacketMaterial: 'Twisted pair/triple + tin/silver copper braid shield (≥85%) + white ETFE jacket',
    notes: 'Mandatory for VR magnetic crank/cam, knock sensors, and noisy high-gain sensor runs.',
  },
  {
    id: 'txl-sae',
    label: 'SAE J1128 TXL (Cross-Linked PE Thin-Wall 125°C)',
    shortLabel: 'SAE TXL 125°C',
    tempRatingC: 125,
    jacketMaterial: 'Chemically cross-linked polyethylene (XLPE), thin automotive wall',
    notes: 'Best value OEM/track street-car wire; easy to strip and fits sealed Metri-Pack / Deutsch cavities.',
  },
  {
    id: 'gxl-sae',
    label: 'SAE J1128 GXL (Cross-Linked Abrasion Wall 125°C)',
    shortLabel: 'SAE GXL 125°C',
    tempRatingC: 125,
    jacketMaterial: 'Heavier cross-linked polyethylene jacket for chassis/underbody abrasion resistance',
    notes: 'Choose over TXL where exposed to gravel, chassis rub, or wheelhouse routing.',
  },
  {
    id: 'flry-din',
    label: 'DIN 72551 FLRY (European Thin-Wall PVC 105°C)',
    shortLabel: 'DIN FLRY 105°C',
    tempRatingC: 105,
    jacketMaterial: 'Soft thin-wall metric PVC (0.35 / 0.50 / 1.0 / 2.5 mm²)',
    notes: 'Compact European OEM harness wire; reserve for cabin/dry zones away from headers.',
  },
  {
    id: 'sgx-battery',
    label: 'SAE SGX / EPDM Extra-Flex Battery & Starter (105–125°C)',
    shortLabel: 'SGX / EPDM Battery',
    tempRatingC: 125,
    jacketMaterial: 'Fine-strand copper + heavy oil-resistant EPDM/XLPE high-current jacket',
    notes: 'High-strand flexibility for starter motor, rear-mount battery trunk runs, and 150 A alternator charging.',
  },
];

export const WIRE_CIRCUITS: WireCircuitSpec[] = [
  {
    id: 'vr-crank-cam',
    category: 'sensor-signal',
    label: 'Magnetic Induction (VR) Crank / Cam Sensor',
    shortLabel: 'VR Crank / Cam',
    defaultVoltageV: 5,
    defaultCurrentA: 0.1,
    maxVoltageDropPct: 1.0,
    conductorCount: 2,
    shieldType: 'twisted-foil-braid',
    shieldLabel: '2-Core Twisted + Braid/Foil Shielded (M27500)',
    groundingRule:
      'Terminate shield braid/drain wire to ECU Shield Pin / Sensor 0V at ECU END ONLY. Cut shield flush and seal with adhesive heatshrink at the VR sensor plug — never ground both ends!',
    recommendedStandard: 'm27500-shielded',
    minAreaMm2: 0.32,
    signalNature: 'Bipolar AC sine wave (0.3 V cranking to >60 V high RPM); zero-crossing critical.',
    sleeveRecommendation: 'Raychem DR-25 Heatshrink (with booted breakout)',
    routingRule: 'Route ≥100 mm clear of alternator B+, starter cable, and smart ignition coil triggers.',
    pinoutSummary: 'Pin 1: VR+ (White) · Pin 2: VR- / Return (Blue) · Drain: ECU Shield Ground Only',
  },
  {
    id: 'hall-crank-cam',
    category: 'sensor-signal',
    label: 'Hall-Effect / Optical Crank & Cam Sensor',
    shortLabel: 'Hall Crank / Cam',
    defaultVoltageV: 5,
    defaultCurrentA: 0.25,
    maxVoltageDropPct: 1.5,
    conductorCount: 3,
    shieldType: 'twisted-foil-braid',
    shieldLabel: '3-Core Twisted + Braid Shielded (M27500-22TE3T14)',
    groundingRule:
      'Bind 3-core shield drain to ECU Sensor Ground / Shield Pin ONLY; keep floating and booted at the sensor connector.',
    recommendedStandard: 'm27500-shielded',
    minAreaMm2: 0.32,
    signalNature: 'Digital 0–5V / 0–12V square wave with internal pull-up resistor.',
    sleeveRecommendation: 'Raychem DR-25 Heatshrink or PEEK Expandable Loom',
    routingRule: 'Dedicated ECU Sensor Ground return required; do not share ground with cylinder head.',
    pinoutSummary: 'Pin 1: +5V / +12V Supply · Pin 2: Hall Signal · Pin 3: Sensor 0V · Drain: ECU Side',
  },
  {
    id: 'knock-sensor',
    category: 'sensor-signal',
    label: 'Piezo Knock / Detonation Acoustic Sensor',
    shortLabel: 'Knock Sensor',
    defaultVoltageV: 5,
    defaultCurrentA: 0.05,
    maxVoltageDropPct: 0.5,
    conductorCount: 2,
    shieldType: 'twisted-foil-braid',
    shieldLabel: '2-Core Low-Capacitance Twisted + Braid Shielded (M27500)',
    groundingRule:
      'CRITICAL: Piezo output is millivolt acoustic resonance (5–15 kHz). Connect shield ONLY to ECU Knock Shield pin; isolate shield cleanly at sensor Bosch EV1/DTM plug.',
    recommendedStandard: 'm27500-shielded',
    minAreaMm2: 0.32,
    signalNature: 'High-impedance millivolt piezo resonance signal; extremely sensitive to ignition EMI.',
    sleeveRecommendation: 'Raychem DR-25 + Fiberglass Heat Sleeve near block',
    routingRule: 'Never zip-tie parallel to coil high-tension leads or fuel injector switching harnesses.',
    pinoutSummary: 'Pin 1: Knock Signal (+) · Pin 2: Knock Return (-) · Shield: ECU End Only',
  },
  {
    id: 'can-bus',
    category: 'sensor-signal',
    label: 'CAN Bus High / Low Twisted Data Pair (500k–1M bps)',
    shortLabel: 'CAN Bus H/L',
    defaultVoltageV: 5,
    defaultCurrentA: 0.15,
    maxVoltageDropPct: 1.5,
    conductorCount: 2,
    shieldType: 'twisted-unshielded',
    shieldLabel: '120 Ω Twisted Pair (1.5–2 twists/inch, ~35–40 mm lay)',
    groundingRule:
      'Unshielded precision twisted pair works for most motorsport CAN (use shielded twisted pair only near noisy inverter/brush motors). Maintain ≤50 mm untwisted length at stubs.',
    recommendedStandard: 'm22759-32-tefzel',
    minAreaMm2: 0.2,
    signalNature: 'Differential 2.5V ± 1.0V high-speed telemetry; requires 120 Ω termination at bus ends.',
    sleeveRecommendation: 'Raychem DR-25 or Split Braided Sleeving',
    routingRule: 'Daisy-chain backbone with short (<300 mm) drops; verify 60 Ω resistance across CAN_H/CAN_L off.',
    pinoutSummary: 'CAN_H (Yellow / White-Stripe) + CAN_L (Green / Blue-Stripe) Twisted Pair',
  },
  {
    id: 'wideband-o2',
    category: 'sensor-signal',
    label: 'Wideband Lambda O2 Sensor (Bosch LSU 4.9)',
    shortLabel: 'Wideband LSU 4.9',
    defaultVoltageV: 12,
    defaultCurrentA: 4.0,
    maxVoltageDropPct: 2.0,
    conductorCount: 6,
    shieldType: 'twisted-unshielded',
    shieldLabel: '6-Wire Twisted Heater Pair (18 AWG) + Signal Quartet (20–22 AWG)',
    groundingRule:
      'Keep Heater 12V / Heater PWM Return twisted together and isolated from Pump/Nernst cells. Never splice before the Bosch trim resistor connector!',
    recommendedStandard: 'm22759-32-tefzel',
    minAreaMm2: 0.75,
    signalNature: 'PWM heater (~1.8–4.0 A cold surge) + microamp pump-cell current; extreme heat near downpipe.',
    sleeveRecommendation: 'Silicone-Coated Fiberglass Heat Sleeve (550°C) over DR-25',
    routingRule: 'Maintain 50 mm air gap from exhaust header; leave slack loop for engine rock.',
    pinoutSummary: 'Heater (+12V / PWM GND): 18 AWG · Ip / Vs / Trim / Rcal Signals: 20–22 AWG',
  },
  {
    id: 'analog-5v-sensor',
    category: 'sensor-signal',
    label: '0–5V Analog Sensors (TPS / MAP / Pressure / Temp)',
    shortLabel: '0–5V Sensors',
    defaultVoltageV: 5,
    defaultCurrentA: 0.1,
    maxVoltageDropPct: 1.0,
    conductorCount: 3,
    shieldType: 'none',
    shieldLabel: 'Unshielded Thin-Wall ETFE / TXL (Dedicated Sensor 0V Return)',
    groundingRule:
      'All 0–5V sensor grounds MUST return exclusively to ECU Analog Sensor Ground — never bolt to chassis or block ground, or cranking current skews AFR/MAP!',
    recommendedStandard: 'm22759-32-tefzel',
    minAreaMm2: 0.32,
    signalNature: 'Low-current ratiometric 0–5V DC voltage or NTC thermistor resistance.',
    sleeveRecommendation: 'Raychem DR-25 Heatshrink',
    routingRule: 'Bundle analog sensors into a clean sensor branch separate from high-current alternator/fan feeds.',
    pinoutSummary: 'Pin A: +5V Ref · Pin B: Sensor 0V Return · Pin C: 0–5V Signal (2-wire for NTC temp)',
  },
  {
    id: 'egt-thermocouple',
    category: 'sensor-signal',
    label: 'EGT Exhaust Gas Temp Probe (Type-K Thermocouple)',
    shortLabel: 'Type-K EGT',
    defaultVoltageV: 5,
    defaultCurrentA: 0.02,
    maxVoltageDropPct: 0.5,
    conductorCount: 2,
    shieldType: 'thermocouple-shielded',
    shieldLabel: 'Type-K Compensated Alloy Pair (Chromel+ / Alumel-) Shielded',
    groundingRule:
      'NEVER splice with standard copper wire! Use continuous Type-K wire & mini K-Type connectors to the ECU cold-junction amplifier; ground shield at ECU only.',
    recommendedStandard: 'm27500-shielded',
    minAreaMm2: 0.5,
    signalNature: 'Microvolt Seebeck thermal EMF (~41 µV/°C). Copper splices create false thermocouple junctions!',
    sleeveRecommendation: 'PFA Teflon + Fiberglass / Stainless Overbraid near turbo',
    routingRule: 'Route straight to cold-junction CAN EGT box or ECU pins with matched K-Type contacts.',
    pinoutSummary: 'Positive (+): Yellow Chromel (Non-Magnetic) · Negative (-): Red Alumel (Slightly Magnetic)',
  },
  {
    id: 'dbw-throttle',
    category: 'actuator-efi',
    label: 'Electronic Drive-By-Wire Throttle Body (DBW)',
    shortLabel: 'DBW E-Throttle',
    defaultVoltageV: 12,
    defaultCurrentA: 8.5,
    maxVoltageDropPct: 2.0,
    conductorCount: 6,
    shieldType: 'twisted-foil-braid',
    shieldLabel: 'Twisted 16–18 AWG H-Bridge Motor Pair + Shielded TPS1/TPS2',
    groundingRule:
      'Twist DBW Motor+ and Motor- tightly (high-frequency PWM EMI source!) and separate or shield dual TPS1/TPS2 feedback tracks.',
    recommendedStandard: 'm22759-32-tefzel',
    minAreaMm2: 1.25,
    signalNature: 'Bi-directional PWM H-bridge motor (up to 8–10 A stall) + redundant 0–5V / 5–0V TPS tracks.',
    sleeveRecommendation: 'Raychem DR-25 Heatshrink',
    routingRule: 'Critical safety system: keep redundant TPS tracks electrically clean and strain-relieved.',
    pinoutSummary: 'Motor +/-: 16–18 AWG Twisted · +5V, Sensor 0V, TPS1, TPS2: 22 AWG',
  },
  {
    id: 'injectors-coils',
    category: 'actuator-efi',
    label: 'Fuel Injectors & Smart Ignition Coils (COP)',
    shortLabel: 'Injectors & Coils',
    defaultVoltageV: 12,
    defaultCurrentA: 12.0,
    maxVoltageDropPct: 2.5,
    conductorCount: 3,
    shieldType: 'twisted-unshielded',
    shieldLabel: 'Twisted Signal/Ground Trigger + Sized 12V & Cylinder Head GND',
    groundingRule:
      'Smart coils require heavy Engine/Cylinder-Head Secondary Ground separate from ECU Logic Ground so 15 A spark primary flyback never upsets crank sync!',
    recommendedStandard: 'm22759-32-tefzel',
    minAreaMm2: 0.82,
    signalNature: 'High-dI/dt inductive switching pulses (2–15 A per coil dwell; 1–4 A per injector).',
    sleeveRecommendation: 'Raychem DR-25 + High-Temp Coil Loom Boots',
    routingRule: 'Twist each coil trigger with its ECU reference ground; size shared 12V rail for total bank current.',
    pinoutSummary: '12V Ignition Relay Power (14–16 AWG bus) · Head GND · Logic Trigger (20 AWG)',
  },
  {
    id: 'fuel-pump-fan',
    category: 'power-chassis',
    label: 'High-Flow Fuel Pump / Cooling Fan / Water Pump',
    shortLabel: 'Fuel Pump / Fan',
    defaultVoltageV: 13.8,
    defaultCurrentA: 20.0,
    maxVoltageDropPct: 3.0,
    conductorCount: 2,
    shieldType: 'none',
    shieldLabel: 'Unshielded Single-Core Heavy TXL / M22759 Power & Ground',
    groundingRule:
      'Run dedicated ground wire of EQUAL gauge back to chassis ground stud or battery/PDM return — thin factory bulkhead grounds starve high-pressure fuel pumps!',
    recommendedStandard: 'txl-sae',
    minAreaMm2: 2.0,
    signalNature: 'Continuous inductive DC motor load (inrush 2–2.5× steady current); sensitive to voltage drop.',
    sleeveRecommendation: 'Raychem DR-25 or Split Nylon F6 Braided Loom',
    routingRule: 'Protect with relay/PDM output near battery; pass through firewall via bulkhead Deutsch/Grommet.',
    pinoutSummary: 'Pin 1: Fused +12V Switched · Pin 2: Equal-Gauge Chassis / Battery Ground',
  },
  {
    id: 'lighting-pdm',
    category: 'power-chassis',
    label: 'Headlights, Auxiliary Lamps & PDM Chassis Circuits',
    shortLabel: 'Lighting / PDM',
    defaultVoltageV: 13.8,
    defaultCurrentA: 12.0,
    maxVoltageDropPct: 3.0,
    conductorCount: 2,
    shieldType: 'none',
    shieldLabel: 'Unshielded Single-Core FLRY / TXL / GXL',
    groundingRule:
      'Size for continuous duty with loom bundle derating; halogen lamps lose ~25% lumen output with just a 7% voltage drop.',
    recommendedStandard: 'txl-sae',
    minAreaMm2: 1.25,
    signalNature: 'Continuous resistive/LED driver DC current.',
    sleeveRecommendation: 'Split Braided F6 Sleeving or GXL abrasion wrap',
    routingRule: 'Clip every 200–250 mm with cushioned Adel P-clamps; add drip loop at lamp housings.',
    pinoutSummary: 'Fused PDM / Relay Feed -> Lamp(+) -> Chassis Star Ground(-)',
  },
  {
    id: 'starter-alternator',
    category: 'power-chassis',
    label: 'Starter Main Cable / Rear Battery / Alternator B+ Charge',
    shortLabel: 'Starter / Battery B+',
    defaultVoltageV: 12.6,
    defaultCurrentA: 180.0,
    maxVoltageDropPct: 4.0,
    conductorCount: 1,
    shieldType: 'none',
    shieldLabel: 'Unshielded Extra-Flex SGX / EPDM Battery Cable + Heat Abrasion Guard',
    groundingRule:
      'Match battery negative engine-block strap cross-section to positive starter cable! Add an extra chassis-to-block braided earth strap.',
    recommendedStandard: 'sgx-battery',
    minAreaMm2: 21.0,
    signalNature: 'Extreme cranking current surge (150–400 A intermittent) or 90–160 A continuous alternator charge.',
    sleeveRecommendation: 'Heavy Adhesive Polyolefin Heatshrink at lugs + Convoluted Conduit / P-Clamps',
    routingRule: 'Fuse rear-mounted battery trunks with Mega/ANL fuse within 300 mm of battery positive post!',
    pinoutSummary: 'Battery (+) -> FIA Kill Switch / ANL Fuse -> Starter Solenoid / Alternator B+',
  },
];

export interface WirePresetItem {
  id: string;
  label: string;
  subtitle: string;
  input: Partial<WireSpecInput>;
}

export const WIRE_PRESETS: WirePresetItem[] = [
  {
    id: 'preset-vr-crank',
    label: 'VR Magnetic Crank Sensor',
    subtitle: '22 AWG M27500 Twisted Shielded · ECU GND Only',
    input: {
      circuitId: 'vr-crank-cam',
      systemVoltageV: 5,
      loadCurrentA: 0.1,
      oneWayLengthM: 2.2,
      includeGroundReturnInCalc: true,
      maxVoltageDropPct: 1.0,
      insulationStandard: 'auto',
      environmentZone: 'engine-bay',
      bundleWireCount: 12,
    },
  },
  {
    id: 'preset-wideband',
    label: 'Bosch LSU 4.9 Wideband O2',
    subtitle: '4.0 A Heater + Signals · 2.5 m Exhaust Zone',
    input: {
      circuitId: 'wideband-o2',
      systemVoltageV: 13.8,
      loadCurrentA: 4.0,
      oneWayLengthM: 2.5,
      includeGroundReturnInCalc: true,
      maxVoltageDropPct: 2.0,
      insulationStandard: 'auto',
      environmentZone: 'exhaust-turbo',
      bundleWireCount: 6,
    },
  },
  {
    id: 'preset-canbus',
    label: 'CAN Bus Telemetry Backbone',
    subtitle: '120 Ω Twisted Pair · 22 AWG Tefzel · 3.5 m',
    input: {
      circuitId: 'can-bus',
      systemVoltageV: 5,
      loadCurrentA: 0.15,
      oneWayLengthM: 3.5,
      includeGroundReturnInCalc: true,
      maxVoltageDropPct: 1.5,
      insulationStandard: 'm22759-32-tefzel',
      environmentZone: 'cockpit-dash',
      bundleWireCount: 8,
    },
  },
  {
    id: 'preset-fuel-pump',
    label: '255/450 LPH EFI Fuel Pump',
    subtitle: '18 A @ 13.8V · 4.5 m Round-Trip <3% Drop',
    input: {
      circuitId: 'fuel-pump-fan',
      systemVoltageV: 13.8,
      loadCurrentA: 18.0,
      oneWayLengthM: 4.5,
      includeGroundReturnInCalc: true,
      maxVoltageDropPct: 3.0,
      insulationStandard: 'txl-sae',
      environmentZone: 'underbody-chassis',
      bundleWireCount: 4,
    },
  },
  {
    id: 'preset-cooling-fans',
    label: 'Twin 12" Radiator Fans (28 A)',
    subtitle: '28 A Continuous · 2.2 m Run · Engine Bay',
    input: {
      circuitId: 'fuel-pump-fan',
      systemVoltageV: 13.8,
      loadCurrentA: 28.0,
      oneWayLengthM: 2.2,
      includeGroundReturnInCalc: true,
      maxVoltageDropPct: 3.0,
      insulationStandard: 'm22759-32-tefzel',
      environmentZone: 'engine-bay',
      bundleWireCount: 5,
    },
  },
  {
    id: 'preset-rear-starter',
    label: 'Rear Trunk Battery to Starter',
    subtitle: '220 A Crank Surge · 3.8 m Run · <4% Drop',
    input: {
      circuitId: 'starter-alternator',
      systemVoltageV: 12.6,
      loadCurrentA: 220.0,
      oneWayLengthM: 3.8,
      includeGroundReturnInCalc: false,
      maxVoltageDropPct: 4.0,
      insulationStandard: 'sgx-battery',
      environmentZone: 'underbody-chassis',
      bundleWireCount: 1,
    },
  },
];

export function createDefaultWireInput(): WireSpecInput {
  return {
    circuitId: 'vr-crank-cam',
    systemVoltageV: 5,
    loadCurrentA: 0.1,
    oneWayLengthM: 2.2,
    includeGroundReturnInCalc: true,
    maxVoltageDropPct: 1.0,
    insulationStandard: 'auto',
    environmentZone: 'engine-bay',
    bundleWireCount: 12,
  };
}

export function getWireCircuitSpec(id: WireCircuitId): WireCircuitSpec {
  return WIRE_CIRCUITS.find((c) => c.id === id) ?? WIRE_CIRCUITS[0];
}

function getZoneAmbientTempC(zone: WireEnvironmentZone): number {
  switch (zone) {
    case 'exhaust-turbo':
      return 120;
    case 'engine-bay':
      return 85;
    case 'underbody-chassis':
      return 55;
    case 'cockpit-dash':
    default:
      return 45;
  }
}

function getBundleDerating(bundleWireCount: number): number {
  if (bundleWireCount <= 1) return 1.0;
  if (bundleWireCount <= 3) return 0.88;
  if (bundleWireCount <= 6) return 0.78;
  if (bundleWireCount <= 12) return 0.68;
  return 0.58;
}

function getEffectiveStandard(
  requested: WireInsulationStandard,
  circuit: WireCircuitSpec
) {
  const stdId = requested === 'auto' ? circuit.recommendedStandard : requested;
  return (
    WIRE_INSULATION_SPECS.find((s) => s.id === stdId) ?? WIRE_INSULATION_SPECS[0]
  );
}

function getDeratedAmpacity(
  gauge: WireGaugeSpec,
  insulTempC: number,
  ambientTempC: number,
  bundleFactor: number
): number {
  const baseAmp =
    insulTempC >= 150
      ? gauge.baseAmpacity150C
      : insulTempC >= 125
        ? Math.round((gauge.baseAmpacity105C + gauge.baseAmpacity150C) * 0.52)
        : gauge.baseAmpacity105C;

  // Ambient thermal margin correction relative to 40C reference
  const denom = Math.max(25, insulTempC - 40);
  const availDelta = Math.max(12, insulTempC - ambientTempC);
  const ambientFactor = Math.min(1.05, Math.sqrt(availDelta / denom));
  return Number((baseAmp * ambientFactor * bundleFactor).toFixed(1));
}

function pickRecommendedFuse(loadCurrentA: number, wireAmpacityA: number): number {
  const standardFuses = [2, 3, 5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 125, 150, 200, 250, 300];
  const minSafe = Math.max(2, loadCurrentA * 1.25);
  const maxSafe = Math.max(minSafe, wireAmpacityA * 1.15);
  for (const f of standardFuses) {
    if (f >= minSafe && f <= maxSafe) return f;
  }
  const fallback = standardFuses.find((f) => f >= minSafe);
  return fallback ?? 300;
}

export function calculateWireSpec(input: WireSpecInput): WireSpecResult {
  const circuit = getWireCircuitSpec(input.circuitId);
  const stdSpec = getEffectiveStandard(input.insulationStandard, circuit);
  const ambientTempC = getZoneAmbientTempC(input.environmentZone);
  const bundleFactor = getBundleDerating(Math.max(1, input.bundleWireCount));

  const voltageV = Math.max(3.3, Math.min(60, input.systemVoltageV));
  const currentA = Math.max(0.01, Math.min(450, input.loadCurrentA));
  const oneWayM = Math.max(0.2, Math.min(30, input.oneWayLengthM));
  const loopLengthM = Number((oneWayM * (input.includeGroundReturnInCalc ? 2 : 1)).toFixed(2));
  const maxDropPct = Math.max(0.3, Math.min(12, input.maxVoltageDropPct));
  const maxDropV = voltageV * (maxDropPct / 100);

  // Temperature-adjusted copper resistivity (Ohm*mm^2/m)
  const rhoCopper = 0.01724 * (1 + 0.00393 * (ambientTempC - 20));
  const requiredAreaVdropMm2 = Number(
    ((currentA * rhoCopper * loopLengthM) / maxDropV).toFixed(3)
  );

  // Determine starter surge allowance: starter cables carry cranking current for 3-10s bursts (~2.2x continuous rating ok)
  const thermalLoadA =
    circuit.id === 'starter-alternator' ? currentA * 0.48 : currentA * 1.15;

  let chosenIdx = WIRE_GAUGES.length - 1;
  let governingConstraint: WireSpecResult['governingConstraint'] = 'Sensor Mechanical Floor';

  for (let i = 0; i < WIRE_GAUGES.length; i++) {
    const g = WIRE_GAUGES[i];
    const ampCap = getDeratedAmpacity(g, stdSpec.tempRatingC, ambientTempC, bundleFactor);
    const passesFloor = g.actualAreaMm2 >= circuit.minAreaMm2 * 0.92;
    const passesVdrop = g.actualAreaMm2 >= requiredAreaVdropMm2;
    const passesAmp = ampCap >= thermalLoadA;

    if (passesFloor && passesVdrop && passesAmp) {
      chosenIdx = i;
      if (requiredAreaVdropMm2 >= circuit.minAreaMm2 && requiredAreaVdropMm2 >= g.actualAreaMm2 * 0.45) {
        governingConstraint = 'Voltage Drop';
      } else if (thermalLoadA > ampCap * 0.45 && currentA >= 2.0) {
        governingConstraint = 'Thermal Ampacity';
      } else {
        governingConstraint = 'Sensor Mechanical Floor';
      }
      break;
    }
  }

  // Refine governing constraint label explicitly
  const prevGauge = chosenIdx > 0 ? WIRE_GAUGES[chosenIdx - 1] : null;
  if (prevGauge) {
    const prevAmp = getDeratedAmpacity(prevGauge, stdSpec.tempRatingC, ambientTempC, bundleFactor);
    const prevDropFail = prevGauge.actualAreaMm2 < requiredAreaVdropMm2;
    const prevAmpFail = prevAmp < thermalLoadA;
    if (prevDropFail && !prevAmpFail) {
      governingConstraint = 'Voltage Drop';
    } else if (prevAmpFail) {
      governingConstraint = 'Thermal Ampacity';
    } else {
      governingConstraint = 'Sensor Mechanical Floor';
    }
  }

  const chosen = WIRE_GAUGES[chosenIdx];
  const nextSizeUpGauge = chosenIdx < WIRE_GAUGES.length - 1 ? WIRE_GAUGES[chosenIdx + 1] : null;
  const effectiveAmpacityA = getDeratedAmpacity(
    chosen,
    stdSpec.tempRatingC,
    ambientTempC,
    bundleFactor
  );

  const wireResistanceOhm = (rhoCopper * loopLengthM) / chosen.actualAreaMm2;
  const actualVoltageDropV = Number((currentA * wireResistanceOhm).toFixed(3));
  const actualVoltageDropPct = Number(((actualVoltageDropV / voltageV) * 100).toFixed(2));
  const voltageAtLoadV = Number(Math.max(0, voltageV - actualVoltageDropV).toFixed(2));
  const powerLossW = Number((currentA * currentA * wireResistanceOhm).toFixed(2));
  const recommendedFuseA =
    circuit.category === 'sensor-signal' && currentA < 1
      ? 2
      : pickRecommendedFuse(currentA, effectiveAmpacityA);

  const shieldMultiplier =
    circuit.shieldType === 'twisted-foil-braid' || circuit.shieldType === 'thermocouple-shielded'
      ? circuit.conductorCount * 1.35
      : circuit.conductorCount;
  const harnessWeightGrams = Number(
    (chosen.massGramsPerM * oneWayM * shieldMultiplier).toFixed(1)
  );

  const conductorLayoutLabel =
    circuit.conductorCount === 1
      ? `1-Core Single Conductor`
      : circuit.shieldType === 'twisted-foil-braid'
        ? `${circuit.conductorCount}-Core Twisted + Braid Shield + Drain`
        : circuit.shieldType === 'twisted-unshielded'
          ? `${circuit.conductorCount}-Core Twisted Pair (1.5–2 twists/in)`
          : circuit.shieldType === 'thermocouple-shielded'
            ? `2-Core Type-K Compensated Alloy Shielded`
            : `${circuit.conductorCount}-Wire Harness Branch`;

  const warnings: string[] = [];
  if (
    (circuit.id === 'vr-crank-cam' || circuit.id === 'knock-sensor') &&
    input.insulationStandard !== 'auto' &&
    input.insulationStandard !== 'm27500-shielded'
  ) {
    warnings.push(
      `${circuit.shortLabel} requires a foil/braid shielded twisted cable (M27500) to prevent ignition EMI sync loss — single-core ${stdSpec.shortLabel} is NOT shielded!`
    );
  }
  if (circuit.id === 'egt-thermocouple') {
    warnings.push(
      `EGT Thermocouples CANNOT use standard copper wire — run continuous Type-K Chromel (+Yellow) / Alumel (-Red) cable directly to cold-junction pins.`
    );
  }
  if (input.environmentZone === 'exhaust-turbo' && stdSpec.tempRatingC < 150) {
    warnings.push(
      `Exhaust/Turbo zone reaches 120–200°C+. ${stdSpec.shortLabel} (${stdSpec.tempRatingC}°C) can melt — upgrade to M22759/32 Tefzel (150–200°C) + fiberglass heat sleeve.`
    );
  }
  if (actualVoltageDropPct > maxDropPct) {
    warnings.push(
      `Calculated voltage drop (${actualVoltageDropPct}%) still exceeds ${maxDropPct}% target even at ${chosen.awgLabel} (${chosen.metricMm2} mm²). Shorten run or parallel two feed cables.`
    );
  }
  if (circuit.id === 'starter-alternator' && currentA >= 120 && input.oneWayLengthM >= 2.5) {
    warnings.push(
      `Long battery relocation run (${oneWayM.toFixed(1)} m): install an ANL/Mega fuse within 300 mm of the battery positive post and match block ground strap area.`
    );
  }

  const shopNotes: string[] = [
    circuit.groundingRule,
    circuit.routingRule,
    `Pinout: ${circuit.pinoutSummary}`,
    `Insulation: ${stdSpec.notes}`,
  ];

  return {
    circuitSpec: circuit,
    recommendedGauge: chosen,
    nextSizeUpGauge,
    governingConstraint,
    effectiveStandardLabel: stdSpec.shortLabel,
    effectiveTempRatingC: stdSpec.tempRatingC,
    ambientTempC,
    effectiveAmpacityA,
    bundleDeratingFactor: bundleFactor,
    requiredAreaVdropMm2,
    loopLengthM,
    actualVoltageDropV,
    actualVoltageDropPct,
    voltageAtLoadV,
    powerLossW,
    recommendedFuseA,
    shieldRequirementLabel: circuit.shieldLabel,
    shieldTerminationRule: circuit.groundingRule,
    conductorLayoutLabel,
    sleeveSpec: circuit.sleeveRecommendation,
    connectorFamily: chosen.deutschContact,
    harnessWeightGrams,
    warnings,
    shopNotes,
  };
}

export function buildWireGaugeMatrix(input: WireSpecInput, result: WireSpecResult): WireGaugeMatrixRow[] {
  const stdSpec = getEffectiveStandard(input.insulationStandard, result.circuitSpec);
  const rhoCopper = 0.01724 * (1 + 0.00393 * (result.ambientTempC - 20));
  const voltageV = Math.max(3.3, input.systemVoltageV);
  const currentA = Math.max(0.01, input.loadCurrentA);
  const maxDropV = voltageV * (Math.max(0.3, input.maxVoltageDropPct) / 100);
  const roundTripMult = input.includeGroundReturnInCalc ? 2 : 1;

  return WIRE_GAUGES.map((gauge) => {
    const deratedAmpacityA = getDeratedAmpacity(
      gauge,
      stdSpec.tempRatingC,
      result.ambientTempC,
      result.bundleDeratingFactor
    );
    const rOhm = (rhoCopper * result.loopLengthM) / gauge.actualAreaMm2;
    const voltageDropV = Number((currentA * rOhm).toFixed(3));
    const voltageDropPct = Number(((voltageDropV / voltageV) * 100).toFixed(2));
    const maxLoopM = (maxDropV * gauge.actualAreaMm2) / (currentA * rhoCopper);
    const maxLengthForDropM = Number(Math.min(99.9, maxLoopM / roundTripMult).toFixed(2));

    const thermalNeeded = result.circuitSpec.id === 'starter-alternator' ? currentA * 0.48 : currentA * 1.15;
    const passesCurrentAndDrop =
      deratedAmpacityA >= thermalNeeded && voltageDropPct <= input.maxVoltageDropPct;

    return {
      gauge,
      deratedAmpacityA,
      voltageDropV,
      voltageDropPct,
      maxLengthForDropM,
      isRecommended: gauge.id === result.recommendedGauge.id,
      passesCurrentAndDrop,
    };
  });
}
