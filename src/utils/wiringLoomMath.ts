export type LoomDutyType = 'continuous' | 'intermittent' | 'cranking';
export type LoomFeedType = 'pdm' | 'relay-fuse' | 'direct-fused' | 'kill-switched';

export interface LoomCircuitRow {
  id: string;
  name: string;
  enabled: boolean;
  amps: number;
  duty: LoomDutyType;
  runLengthM: number;
  feedType: LoomFeedType;
  wireColor: string;
  channelNote: string;
}

export interface WiringLoomState {
  presetId: 'rally-pdm' | 'restomod-efi' | 'clubman-minimal';
  systemVoltageV: number;
  alternatorRatingA: number;
  starterDrawA: number;
  batteryCableLengthM: number;
  batteryLocation: 'engine-bay' | 'boot-rear';
  hasFiaKillSwitch: boolean;
  circuits: LoomCircuitRow[];
}

export interface CalculatedLoomCircuit extends LoomCircuitRow {
  recommendedAwg: string;
  recommendedMm2: number;
  recommendedFuseA: number;
  voltageDropV: number;
  voltageDropPct: number;
  outerDiaMm: number;
}

export interface WiringLoomResult {
  circuits: CalculatedLoomCircuit[];
  continuousAmps: number;
  intermittentAmps: number;
  peakSimultaneousAmps: number;
  recommendedAlternatorA: number;
  alternatorUtilizationPct: number;
  recommendedBatteryCca: number;
  starterCableAwg: string;
  starterCableMm2: number;
  starterVoltageDropV: number;
  starterVoltageDropPct: number;
  trunkWireCount: number;
  trunkBundleDiaMm: number;
  recommendedDr25Sleeve: string;
  totalWireLengthM: number;
  warnings: string[];
}

interface AwgTableEntry {
  awg: string;
  mm2: number;
  ohmPerKm: number;
  maxAmps: number;
  odMm: number;
}

const AWG_SIZING_TABLE: AwgTableEntry[] = [
  { awg: '22 AWG', mm2: 0.35, ohmPerKm: 52.9, maxAmps: 5, odMm: 1.45 },
  { awg: '20 AWG', mm2: 0.5, ohmPerKm: 33.3, maxAmps: 8, odMm: 1.65 },
  { awg: '18 AWG', mm2: 0.85, ohmPerKm: 21.0, maxAmps: 12, odMm: 1.95 },
  { awg: '16 AWG', mm2: 1.25, ohmPerKm: 13.2, maxAmps: 18, odMm: 2.25 },
  { awg: '14 AWG', mm2: 2.0, ohmPerKm: 8.29, maxAmps: 25, odMm: 2.7 },
  { awg: '12 AWG', mm2: 3.3, ohmPerKm: 5.21, maxAmps: 35, odMm: 3.3 },
  { awg: '10 AWG', mm2: 5.3, ohmPerKm: 3.28, maxAmps: 50, odMm: 4.1 },
  { awg: '8 AWG', mm2: 8.4, ohmPerKm: 2.06, maxAmps: 75, odMm: 5.2 },
  { awg: '6 AWG', mm2: 13.3, ohmPerKm: 1.3, maxAmps: 110, odMm: 6.6 },
  { awg: '4 AWG', mm2: 21.2, ohmPerKm: 0.815, maxAmps: 150, odMm: 8.4 },
  { awg: '2 AWG', mm2: 33.6, ohmPerKm: 0.513, maxAmps: 210, odMm: 10.6 },
  { awg: '1/0 AWG', mm2: 53.5, ohmPerKm: 0.323, maxAmps: 300, odMm: 13.5 },
  { awg: '2/0 AWG', mm2: 67.4, ohmPerKm: 0.256, maxAmps: 360, odMm: 15.2 },
];

const STANDARD_FUSES = [3, 5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100];

const DR25_SLEEVES = [
  { label: 'DR-25-3/8 (9.5 mm exp / 4.8 mm rec)', maxBundleMm: 7.8 },
  { label: 'DR-25-1/2 (12.7 mm exp / 6.4 mm rec)', maxBundleMm: 10.8 },
  { label: 'DR-25-3/4 (19.1 mm exp / 9.5 mm rec)', maxBundleMm: 16.5 },
  { label: 'DR-25-1 (25.4 mm exp / 12.7 mm rec)', maxBundleMm: 22.0 },
  { label: 'DR-25-1-1/2 (38.1 mm exp / 19.1 mm rec)', maxBundleMm: 33.5 },
  { label: 'DR-25-2 (50.8 mm exp / 25.4 mm rec)', maxBundleMm: 45.0 },
];

export const DEUTSCH_CONNECTOR_REF = [
  {
    series: 'DTM (Size 20)',
    pinCurrentA: '7.5 A',
    wireRange: '22–16 AWG (0.35–1.25 mm²)',
    crimpTool: 'HDT-48-00 / AFM8',
    typicalUse: 'ECU sensors, CAN bus, dash switches, coil triggers',
  },
  {
    series: 'DT (Size 16)',
    pinCurrentA: '13 A',
    wireRange: '20–14 AWG (0.5–2.0 mm²)',
    crimpTool: 'HDT-48-00 (16-ga die)',
    typicalUse: 'Injectors, ignition coils, lights, wipers, lift pumps',
  },
  {
    series: 'DTP (Size 12)',
    pinCurrentA: '25 A',
    wireRange: '14–12 AWG (2.0–3.3 mm²)',
    crimpTool: 'HDT-48-00 (12-ga die)',
    typicalUse: 'High-pressure EFI fuel pump, radiator fan, heated screen',
  },
  {
    series: 'DTHD (Size 8 / 4)',
    pinCurrentA: '60 A / 100 A',
    wireRange: '8–6 AWG (8.4–13.3 mm²)',
    crimpTool: 'Hex Hydraulic Indenter',
    typicalUse: 'Electric power steering, PDM main feed, firewall bulkhead',
  },
  {
    series: 'Autosport AS (Size 22D / 20)',
    pinCurrentA: '5 A / 7.5 A',
    wireRange: '24–20 AWG (Spec 55 / Tefzel)',
    crimpTool: 'M22520/2-01 + Positioner',
    typicalUse: 'Quick-disconnect motorsport engine & gearbox loom bulkhead',
  },
];

export function createWiringLoomPreset(
  presetId: WiringLoomState['presetId']
): WiringLoomState {
  if (presetId === 'restomod-efi') {
    return {
      presetId,
      systemVoltageV: 13.8,
      alternatorRatingA: 130,
      starterDrawA: 240,
      batteryCableLengthM: 3.4,
      batteryLocation: 'boot-rear',
      hasFiaKillSwitch: false,
      circuits: [
        { id: 'ecu', name: 'Standalone EFI ECU + Injectors', enabled: true, amps: 10, duty: 'continuous', runLengthM: 2.5, feedType: 'relay-fuse', wireColor: 'Red/White', channelNote: 'Switched IGN Relay 1' },
        { id: 'coils', name: 'Ignition Coils (8× Smart COP)', enabled: true, amps: 14, duty: 'continuous', runLengthM: 2.6, feedType: 'relay-fuse', wireColor: 'Yellow/Black', channelNote: 'Dedicated Coil Relay' },
        { id: 'fuel', name: 'In-Tank EFI Fuel Pump (340 LPH)', enabled: true, amps: 15, duty: 'continuous', runLengthM: 3.8, feedType: 'relay-fuse', wireColor: 'Purple', channelNote: 'ECU Triggered + Inertia' },
        { id: 'fan', name: 'Twin PWM Radiator Cooling Fans', enabled: true, amps: 26, duty: 'intermittent', runLengthM: 3.0, feedType: 'relay-fuse', wireColor: 'Green/Blue', channelNote: 'Soft-start PWM module' },
        { id: 'ac', name: 'A/C Clutch & Cabin Blower (Max)', enabled: true, amps: 18, duty: 'continuous', runLengthM: 2.2, feedType: 'relay-fuse', wireColor: 'Blue/White', channelNote: 'Trinary pressure switch' },
        { id: 'lights', name: 'LED Headlights, Tail & Dash', enabled: true, amps: 11, duty: 'continuous', runLengthM: 3.5, feedType: 'relay-fuse', wireColor: 'Blue/Red', channelNote: 'Hi/Lo relay pair' },
        { id: 'wipers', name: '2-Speed Wipers & Washer', enabled: true, amps: 8, duty: 'intermittent', runLengthM: 2.0, feedType: 'relay-fuse', wireColor: 'Green', channelNote: 'Self-park feed' },
        { id: 'audio', name: 'Stereo, Gauges & USB Charging', enabled: true, amps: 8, duty: 'continuous', runLengthM: 1.8, feedType: 'direct-fused', wireColor: 'Orange', channelNote: 'ACC switched' },
      ],
    };
  }
  if (presetId === 'clubman-minimal') {
    return {
      presetId,
      systemVoltageV: 13.8,
      alternatorRatingA: 65,
      starterDrawA: 150,
      batteryCableLengthM: 1.4,
      batteryLocation: 'engine-bay',
      hasFiaKillSwitch: true,
      circuits: [
        { id: 'ecu', name: 'ECU, Sensors & Dash Display', enabled: true, amps: 6, duty: 'continuous', runLengthM: 1.8, feedType: 'kill-switched', wireColor: 'Red', channelNote: 'Master IGN bus' },
        { id: 'coils', name: '4-Cyl Coil Pack & Injectors', enabled: true, amps: 9, duty: 'continuous', runLengthM: 1.9, feedType: 'relay-fuse', wireColor: 'White/Black', channelNote: 'Main relay' },
        { id: 'fuel', name: 'High-Pressure Fuel Pump', enabled: true, amps: 10, duty: 'continuous', runLengthM: 2.4, feedType: 'relay-fuse', wireColor: 'Purple', channelNote: 'Inertia cut-off' },
        { id: 'fan', name: 'Single 12" Radiator Fan', enabled: true, amps: 11, duty: 'intermittent', runLengthM: 2.1, feedType: 'relay-fuse', wireColor: 'Green', channelNote: 'Thermo switch' },
        { id: 'lights', name: 'Road Lighting, Indicators & Brake', enabled: true, amps: 10, duty: 'continuous', runLengthM: 2.8, feedType: 'direct-fused', wireColor: 'Blue', channelNote: 'IVA compliant hazard' },
        { id: 'rain', name: 'FIA Rain Light & Horn', enabled: true, amps: 4, duty: 'intermittent', runLengthM: 2.6, feedType: 'direct-fused', wireColor: 'Brown/White', channelNote: 'Toggle switch' },
      ],
    };
  }
  // Default: rally-pdm
  return {
    presetId: 'rally-pdm',
    systemVoltageV: 13.8,
    alternatorRatingA: 110,
    starterDrawA: 190,
    batteryCableLengthM: 3.6,
    batteryLocation: 'boot-rear',
    hasFiaKillSwitch: true,
    circuits: [
      { id: 'ecu', name: 'Motorsport ECU, Wideband & Logger', enabled: true, amps: 8, duty: 'continuous', runLengthM: 2.2, feedType: 'pdm', wireColor: 'Red/Blue', channelNote: 'PDM Out 1 (15A)' },
      { id: 'coils', name: 'Ignition Coils & Injectors', enabled: true, amps: 11, duty: 'continuous', runLengthM: 2.4, feedType: 'pdm', wireColor: 'Yellow', channelNote: 'PDM Out 2 (20A)' },
      { id: 'fuel-hp', name: 'Bosch 044 Main + Lift Fuel Pumps', enabled: true, amps: 18, duty: 'continuous', runLengthM: 3.4, feedType: 'pdm', wireColor: 'Purple', channelNote: 'PDM Out 3 (25A) + Crash Cut' },
      { id: 'fan', name: 'Spal 14" Radiator Cooling Fan', enabled: true, amps: 16, duty: 'intermittent', runLengthM: 3.1, feedType: 'pdm', wireColor: 'Green', channelNote: 'PDM Out 4 (25A Soft-Start)' },
      { id: 'epas', name: 'Electric Power Steering Column (EPAS)', enabled: true, amps: 32, duty: 'intermittent', runLengthM: 1.8, feedType: 'direct-fused', wireColor: 'Red (6 AWG)', channelNote: 'Midi 60A Fuse @ Bus' },
      { id: 'screen', name: 'Heated Front Windscreen (Rally)', enabled: true, amps: 24, duty: 'intermittent', runLengthM: 2.1, feedType: 'pdm', wireColor: 'Orange', channelNote: 'PDM Out 5 (30A Timed 4m)' },
      { id: 'lights', name: 'Headlights + 4× LED Rally Lamp Pod', enabled: true, amps: 19, duty: 'continuous', runLengthM: 3.5, feedType: 'pdm', wireColor: 'Blue', channelNote: 'PDM Out 6 (25A)' },
      { id: 'wipers', name: 'Wipers, Intercom, Map Light & Rain LED', enabled: true, amps: 7, duty: 'continuous', runLengthM: 2.3, feedType: 'pdm', wireColor: 'White', channelNote: 'PDM Out 7 (15A)' },
    ],
  };
}

function sizeWireForCircuit(amps: number, runLengthM: number, voltageV: number): {
  entry: AwgTableEntry;
  dropV: number;
  dropPct: number;
} {
  const maxDropPct = amps >= 12 ? 2.5 : 3.0;
  // Two-way path factor (supply + chassis ground ~1.35x one-way)
  const effectiveLenKm = (runLengthM * 1.5) / 1000;
  for (const entry of AWG_SIZING_TABLE) {
    const dropV = amps * entry.ohmPerKm * effectiveLenKm;
    const dropPct = (dropV / Math.max(1, voltageV)) * 100;
    if (entry.maxAmps >= amps * 1.25 && dropPct <= maxDropPct) {
      return { entry, dropV, dropPct };
    }
  }
  const largest = AWG_SIZING_TABLE[AWG_SIZING_TABLE.length - 1];
  const dropV = amps * largest.ohmPerKm * effectiveLenKm;
  return { entry: largest, dropV, dropPct: (dropV / Math.max(1, voltageV)) * 100 };
}

export function calculateWiringLoom(state: WiringLoomState): WiringLoomResult {
  const v = Math.max(10, state.systemVoltageV || 13.8);
  const warnings: string[] = [];

  const circuits: CalculatedLoomCircuit[] = state.circuits.map((c) => {
    const sized = sizeWireForCircuit(c.amps, c.runLengthM, v);
    const minFuse = c.amps * 1.25;
    const fuse =
      STANDARD_FUSES.find((f) => f >= minFuse && f <= sized.entry.maxAmps * 1.2) ??
      STANDARD_FUSES.find((f) => f >= minFuse) ??
      Math.ceil(minFuse / 10) * 10;
    return {
      ...c,
      recommendedAwg: sized.entry.awg,
      recommendedMm2: sized.entry.mm2,
      recommendedFuseA: fuse,
      voltageDropV: Number(sized.dropV.toFixed(2)),
      voltageDropPct: Number(sized.dropPct.toFixed(2)),
      outerDiaMm: sized.entry.odMm,
    };
  });

  const active = circuits.filter((c) => c.enabled);
  const continuousAmps = Number(
    active.filter((c) => c.duty === 'continuous').reduce((s, c) => s + c.amps, 0).toFixed(1)
  );
  const intermittentAmps = Number(
    active.filter((c) => c.duty === 'intermittent').reduce((s, c) => s + c.amps, 0).toFixed(1)
  );
  // Real-world peak simultaneous load = 100% continuous + 60% intermittent
  const peakSimultaneousAmps = Number((continuousAmps + intermittentAmps * 0.6).toFixed(1));
  const recommendedAlternatorA = Math.ceil((peakSimultaneousAmps * 1.25) / 5) * 5;
  const alternatorUtilizationPct = Number(
    ((peakSimultaneousAmps / Math.max(20, state.alternatorRatingA)) * 100).toFixed(1)
  );

  // Starter cable sizing (cranking voltage ~10.8V, target < 0.8V drop)
  const crankV = v > 20 ? 21.6 : 10.8;
  const starterLenKm = (Math.max(0.5, state.batteryCableLengthM) * 1.25) / 1000;
  const starterCandidates = AWG_SIZING_TABLE.filter((e) => e.mm2 >= 21.2);
  let starterEntry = starterCandidates[starterCandidates.length - 1];
  for (const cand of starterCandidates) {
    const dv = state.starterDrawA * cand.ohmPerKm * starterLenKm;
    if (dv <= 0.75 && cand.maxAmps >= state.starterDrawA * 0.85) {
      starterEntry = cand;
      break;
    }
  }
  const starterVoltageDropV = Number(
    (state.starterDrawA * starterEntry.ohmPerKm * starterLenKm).toFixed(2)
  );
  const starterVoltageDropPct = Number(((starterVoltageDropV / crankV) * 100).toFixed(1));

  // Battery CCA sizing (starter draw * 2.2 cold cranking margin)
  const recommendedBatteryCca = Math.max(
    280,
    Math.ceil((state.starterDrawA * 2.25) / 25) * 25
  );

  // Main trunk bundle diameter (include ~8 extra 20 AWG sensor/switch wires)
  const sensorCount = 8;
  const sensorAreaMm2 = sensorCount * Math.PI * (1.65 * 0.5) ** 2;
  const powerAreaMm2 = active.reduce((s, c) => s + Math.PI * (c.outerDiaMm * 0.5) ** 2, 0);
  // Packing factor ~1.38 for circular concentric lay
  const trunkBundleDiaMm = Number(
    (2 * Math.sqrt(((powerAreaMm2 + sensorAreaMm2) * 1.38) / Math.PI)).toFixed(1)
  );
  const recommendedDr25Sleeve =
    DR25_SLEEVES.find((s) => s.maxBundleMm >= trunkBundleDiaMm)?.label ??
    'DR-25-2 or Split into 2× Separate Trunks';

  const totalWireLengthM = Number(
    active.reduce((s, c) => s + c.runLengthM, 0).toFixed(1)
  );

  if (alternatorUtilizationPct > 85) {
    warnings.push(
      `Peak simultaneous load (${peakSimultaneousAmps} A) is ${alternatorUtilizationPct}% of your ${state.alternatorRatingA} A alternator — upgrade to ≥${recommendedAlternatorA} A to prevent battery drain at hot idle.`
    );
  }
  if (state.batteryLocation === 'boot-rear' && starterVoltageDropV > 0.7) {
    warnings.push(
      `Boot-mounted battery run (${state.batteryCableLengthM} m) shows ${starterVoltageDropV} V cranking drop — step up to 1/0 or 2/0 AWG welding/marine cable and run a dedicated chassis earth strap.`
    );
  }
  if (state.hasFiaKillSwitch) {
    warnings.push(
      'FIA/MSUK 6-Pole Master Switch enabled: wire the 3 Ω / 11 W ceramic dump resistor across Z1–Z2 to chassis ground so alternator field spikes cannot destroy rectifier diodes when killed at high RPM.'
    );
  }

  return {
    circuits,
    continuousAmps,
    intermittentAmps,
    peakSimultaneousAmps,
    recommendedAlternatorA,
    alternatorUtilizationPct,
    recommendedBatteryCca,
    starterCableAwg: starterEntry.awg,
    starterCableMm2: starterEntry.mm2,
    starterVoltageDropV,
    starterVoltageDropPct,
    trunkWireCount: active.length + sensorCount,
    trunkBundleDiaMm,
    recommendedDr25Sleeve,
    totalWireLengthM,
    warnings,
  };
}
