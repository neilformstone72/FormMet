import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Cable,
  CheckCircle2,
  FileSpreadsheet,
  Flame,
  Printer,
  RotateCcw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  calculateColdCrankThermal,
  calculateMotorsportPinoutSheet,
  ColdCrankInput,
  ConnectorArchitectureId,
  createDefaultColdCrankInput,
  createDefaultPinoutChannels,
  getColdCrankAssumptionRows,
  MotorsportPinoutChannel,
  PinoutSubsystem,
  POWER_CABLE_TABLE,
} from '../utils/coldCrankPinoutMath';
import {
  exportColdCrankPinoutHTML,
  exportPinoutLabelsCSV,
} from '../utils/coldCrankExporters';
import { EngineeringAssumptionTable } from './EngineeringAssumptionTable';

export const COLD_CRANK_PINOUT_STORAGE_KEY = 'formmet.coldCrankPinout.v1';

interface PersistedColdCrankState {
  input: ColdCrankInput;
  channels: MotorsportPinoutChannel[];
}

function loadColdCrankState(): PersistedColdCrankState {
  const def: PersistedColdCrankState = {
    input: createDefaultColdCrankInput(),
    channels: createDefaultPinoutChannels(),
  };
  try {
    const raw = window.localStorage.getItem(COLD_CRANK_PINOUT_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return def;
    return {
      input: { ...def.input, ...(parsed.input ?? {}) },
      channels: Array.isArray(parsed.channels) && parsed.channels.length > 0
        ? parsed.channels
        : def.channels,
    };
  } catch {
    return def;
  }
}

interface ColdCrankPinoutPanelProps {
  activeCarName?: string;
}

export const ColdCrankPinoutPanel: React.FC<ColdCrankPinoutPanelProps> = ({
  activeCarName,
}) => {
  const [persisted, setPersisted] = useState<PersistedColdCrankState>(loadColdCrankState);
  const [subsystemFilter, setSubsystemFilter] = useState<'all' | PinoutSubsystem>('all');
  const [assumptionsVerified, setAssumptionsVerified] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(COLD_CRANK_PINOUT_STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Ignore quota errors
    }
  }, [persisted]);

  const { input, channels } = persisted;

  const updateInput = <K extends keyof ColdCrankInput>(key: K, value: ColdCrankInput[K]) => {
    setPersisted((prev) => ({
      ...prev,
      input: { ...prev.input, [key]: value },
    }));
  };

  const updateChannelLength = (id: string, branchLengthM: number) => {
    setPersisted((prev) => ({
      ...prev,
      channels: prev.channels.map((ch) =>
        ch.id === id ? { ...ch, branchLengthM: Math.max(0.2, branchLengthM) } : ch
      ),
    }));
  };

  const updateChannelEcuRef = (id: string, ecuPinRef: string) => {
    setPersisted((prev) => ({
      ...prev,
      channels: prev.channels.map((ch) => (ch.id === id ? { ...ch, ecuPinRef } : ch)),
    }));
  };

  const handleReset = () => {
    setPersisted({
      input: createDefaultColdCrankInput(),
      channels: createDefaultPinoutChannels(),
    });
  };

  const thermal = useMemo(() => calculateColdCrankThermal(input), [input]);
  const pinout = useMemo(
    () => calculateMotorsportPinoutSheet(channels, input.connectorArchitecture),
    [channels, input.connectorArchitecture]
  );
  const assumptionRows = useMemo(
    () => getColdCrankAssumptionRows(input, assumptionsVerified),
    [input, assumptionsVerified]
  );

  const visibleRows = useMemo(() => {
    if (subsystemFilter === 'all') return pinout.rows;
    return pinout.rows.filter((r) => r.subsystem === subsystemFilter);
  }, [pinout.rows, subsystemFilter]);

  const archCards: {
    id: ConnectorArchitectureId;
    title: string;
    subtitle: string;
    badge: string;
  }[] = [
    {
      id: 'mixed-superseal-oem',
      title: 'Mixed AMP Superseal 1.5 + OEM Sensors',
      subtitle:
        'IP67 TE Superseal 1.5 (<=14 A) on chassis/lights/CAN + Bosch/USCAR/Metri-Pack OEM plugs on injectors, coils, LSU 4.9 & sensors',
      badge: 'Recommended Shop',
    },
    {
      id: 'deutsch-plus-oem-engine',
      title: 'Deutsch Chassis + OEM Engine Sensors',
      subtitle:
        'Deutsch DT/DTM/DTP on PDM, firewall & chassis; OEM plugs on engine sensors so trackside spare sensors plug straight in',
      badge: 'Hybrid Race',
    },
    {
      id: 'deutsch-motorsport',
      title: 'Full Deutsch Motorsport (DTM/DT/DTP/AS)',
      subtitle:
        'Solid-barrel Deutsch contacts throughout with Autosport bulkhead (retains mandatory OEM LSU 4.9 Rcal sensor plug)',
      badge: 'Full Motorsport',
    },
  ];

  // Voltage waterfall segments for starter circuit
  const restV = input.systemNominalV === 24 ? 25.2 : 12.6;
  const batterySagV = Math.max(0, restV - thermal.batteryVoltageUnderCrankV);
  const cableDropV = thermal.starterVoltageDropV;
  const terminalV = thermal.starterTerminalVoltageV;

  return (
    <div className="space-y-5">
      {/* Top Connector Architecture & Export Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-600" />
              Battery, Alternator &amp; Starter Thermal / Cold-Crank + Motorsport Pinout Sheet
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              SI adiabatic cranking thermal rise (IEC 60228 / SAE J537 / J541), cold-crank battery sag, alternator continuous thermal loss, and printable OEM / Superseal 1.5 / Deutsch pinout sheets.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportColdCrankPinoutHTML(input, thermal, pinout, activeCarName)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Pinout &amp; Board Sheet
            </button>
            <button
              type="button"
              onClick={() => exportPinoutLabelsCSV(input, pinout)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              Export Wire Labels CSV
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* 3-Way Connector Architecture Selector */}
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">
            Connector Architecture Profile (Updates All Pinouts, Crimp Tooling &amp; BOM Live)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {archCards.map((c) => {
              const active = input.connectorArchitecture === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => updateInput('connectorArchitecture', c.id)}
                  className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600/20'
                      : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">{c.title}</span>
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                        active ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {c.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 leading-snug">{c.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section 1: Cold-Crank Thermal & Alternator Charge Solver */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left Inputs */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-800 flex items-center gap-1.5">
              <BatteryCharging className="w-4 h-4 text-blue-600" />
              Cold-Crank &amp; Alternator Thermal Inputs (SI)
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              {input.systemNominalV} V System
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs space-y-1">
              <span className="text-slate-600 font-medium">System Voltage</span>
              <select
                value={input.systemNominalV}
                onChange={(e) => {
                  const v = Number(e.target.value) as 12 | 24;
                  updateInput('systemNominalV', v);
                  updateInput('chargingVoltageV', v === 24 ? 28.4 : 14.2);
                }}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
              >
                <option value={12}>12 V Nominal (12.6 V / 14.2 V)</option>
                <option value={24}>24 V Nominal (25.2 V / 28.4 V)</option>
              </select>
            </label>

            <label className="text-xs space-y-1">
              <span className="text-slate-600 font-medium">Battery Chemistry</span>
              <select
                value={input.batteryChemistry}
                onChange={(e) =>
                  updateInput(
                    'batteryChemistry',
                    e.target.value as ColdCrankInput['batteryChemistry']
                  )
                }
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
              >
                <option value="agm-lead-acid">AGM / Lead-Acid (SAE J537)</option>
                <option value="lifepo4-motorsport">LiFePO4 Motorsport Pack</option>
              </select>
            </label>

            <label className="text-xs space-y-1">
              <span className="text-slate-600 font-medium">Cold-Crank Ambient (°C)</span>
              <input
                type="number"
                step={1}
                min={-40}
                max={40}
                value={input.coldCrankAmbientTempC}
                onChange={(e) => updateInput('coldCrankAmbientTempC', Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono"
              />
            </label>

            <label className="text-xs space-y-1">
              <span className="text-slate-600 font-medium">Engine-Bay Ambient (°C)</span>
              <input
                type="number"
                step={5}
                min={20}
                max={135}
                value={input.engineBayAmbientTempC}
                onChange={(e) => updateInput('engineBayAmbientTempC', Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono"
              />
            </label>

            <label className="text-xs space-y-1">
              <span className="text-slate-600 font-medium">Battery Rating (CCA @ -18°C)</span>
              <input
                type="number"
                step={20}
                min={180}
                max={1400}
                value={input.batteryCcaRatingA}
                onChange={(e) => updateInput('batteryCcaRatingA', Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono"
              />
            </label>

            <label className="text-xs space-y-1">
              <span className="text-slate-600 font-medium">Starter Steady Crank (A)</span>
              <input
                type="number"
                step={10}
                min={80}
                max={800}
                value={input.starterCrankCurrentA}
                onChange={(e) => updateInput('starterCrankCurrentA', Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono"
              />
            </label>

            <label className="text-xs space-y-1">
              <span className="text-slate-600 font-medium">Starter Positive Run (m)</span>
              <input
                type="number"
                step={0.1}
                min={0.4}
                max={8.0}
                value={input.starterPositiveLengthM}
                onChange={(e) => updateInput('starterPositiveLengthM', Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono"
              />
            </label>

            <label className="text-xs space-y-1">
              <span className="text-slate-600 font-medium">Starter Cable Area (mm²)</span>
              <select
                value={input.starterCableAreaMm2}
                onChange={(e) => updateInput('starterCableAreaMm2', Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white font-mono"
              >
                {POWER_CABLE_TABLE.map((c) => (
                  <option key={c.areaMm2} value={c.areaMm2}>
                    {c.areaMm2} mm² ({c.awgEquiv} · OD {c.outerDiaMm} mm)
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs space-y-1">
              <span className="text-slate-600 font-medium">Ground Return Path</span>
              <select
                value={input.returnPathType}
                onChange={(e) =>
                  updateInput('returnPathType', e.target.value as ColdCrankInput['returnPathType'])
                }
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
              >
                <option value="steel-chassis-monocoque">Steel Monocoque + Earth Braid</option>
                <option value="dedicated-copper-cable">Dedicated Copper Return Cable</option>
              </select>
            </label>

            <label className="text-xs space-y-1">
              <span className="text-slate-600 font-medium">Cable Insulation Class</span>
              <select
                value={input.insulationClass}
                onChange={(e) =>
                  updateInput(
                    'insulationClass',
                    e.target.value as ColdCrankInput['insulationClass']
                  )
                }
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
              >
                <option value="xlpo-105c">XLPO / EPDM Class B (105 °C)</option>
                <option value="etfe-150c">ETFE Spec 55 (150 °C)</option>
                <option value="silicone-180c">Silicone High-Flex (180 °C)</option>
              </select>
            </label>

            <label className="text-xs space-y-1">
              <span className="text-slate-600 font-medium">Alternator Rating (A)</span>
              <input
                type="number"
                step={5}
                min={35}
                max={260}
                value={input.alternatorOutputA}
                onChange={(e) => updateInput('alternatorOutputA', Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs font-mono"
              />
            </label>

            <label className="text-xs space-y-1">
              <span className="text-slate-600 font-medium">Alt. Charge Cable (mm² / m)</span>
              <div className="flex gap-1.5">
                <select
                  value={input.alternatorCableAreaMm2}
                  onChange={(e) => updateInput('alternatorCableAreaMm2', Number(e.target.value))}
                  className="flex-1 px-2 py-1.5 rounded border border-slate-300 text-xs bg-white font-mono"
                >
                  {POWER_CABLE_TABLE.slice(0, 5).map((c) => (
                    <option key={c.areaMm2} value={c.areaMm2}>
                      {c.areaMm2} mm²
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step={0.1}
                  min={0.4}
                  max={6.0}
                  value={input.alternatorCableLengthM}
                  onChange={(e) => updateInput('alternatorCableLengthM', Number(e.target.value))}
                  className="w-16 px-2 py-1.5 rounded border border-slate-300 text-xs font-mono"
                  title="Alternator charge cable length (m)"
                />
              </div>
            </label>
          </div>

          <div className="flex items-center justify-between pt-1 text-xs">
            <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={input.hasFiaKillSwitch}
                onChange={(e) => updateInput('hasFiaKillSwitch', e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Include FIA 6-Pole Master Kill Switch Contact Resistance</span>
            </label>
          </div>
        </div>

        {/* Right Outputs & Waterfall */}
        <div className="xl:col-span-7 space-y-4">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Starter Terminal @ {input.coldCrankAmbientTempC}°C
              </div>
              <div
                className={`text-lg font-bold font-mono mt-0.5 ${
                  thermal.starterTerminalVoltageV >= (input.systemNominalV === 24 ? 18 : 9)
                    ? 'text-emerald-700'
                    : 'text-red-600'
                }`}
              >
                {thermal.starterTerminalVoltageV.toFixed(2)} V
              </div>
              <div className="text-[11px] text-slate-500">
                Inrush peak: {thermal.inrushStarterTerminalVoltageV.toFixed(2)} V
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Starter Cable Drop (SAE J541)
              </div>
              <div
                className={`text-lg font-bold font-mono mt-0.5 ${
                  thermal.starterDropPass ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {thermal.starterVoltageDropV.toFixed(2)} V
              </div>
              <div className="text-[11px] text-slate-500">
                Limit ≤ {thermal.maxAllowedStarterDropV.toFixed(2)} V · Rec {thermal.recommendedStarterCableMm2} mm²
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Adiabatic Rise ({input.crankDurationS}s / {input.faultDurationS}s)
              </div>
              <div
                className={`text-lg font-bold font-mono mt-0.5 ${
                  thermal.thermalNominalPass ? 'text-slate-900' : 'text-red-600'
                }`}
              >
                +{thermal.adiabaticTempRise10sK.toFixed(1)} K
              </div>
              <div className="text-[11px] text-slate-500">
                Peak {thermal.conductorFinalTempNominalC.toFixed(1)}°C (Fault {thermal.conductorFinalTempFaultC.toFixed(1)}°C)
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <div className="text-[10px] font-semibold uppercase text-slate-500">
                Alternator Drop &amp; Heat
              </div>
              <div
                className={`text-lg font-bold font-mono mt-0.5 ${
                  thermal.alternatorDropPass && thermal.alternatorThermalPass
                    ? 'text-emerald-700'
                    : 'text-amber-700'
                }`}
              >
                {thermal.alternatorVoltageDropV.toFixed(2)} V
              </div>
              <div className="text-[11px] text-slate-500">
                {thermal.alternatorPowerLossW.toFixed(1)} W · Fuse {thermal.recommendedAltFuseA} A MIDI
              </div>
            </div>
          </div>

          {/* Cold-Crank Voltage Waterfall & Mechanical Routing Bar */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">
                Cold-Crank Voltage Budget Breakdown ({restV.toFixed(1)} V Rest → {terminalV.toFixed(2)} V at Starter)
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                Loop R = {thermal.starterLoopResistanceMOhm.toFixed(2)} mΩ · Batt R_int = {thermal.batteryInternalResMOhm.toFixed(1)} mΩ
              </span>
            </div>

            <div className="h-5 w-full rounded overflow-hidden flex bg-slate-100 border border-slate-200 text-[10px] font-mono font-semibold text-white">
              <div
                style={{ width: `${Math.max(10, (terminalV / restV) * 100)}%` }}
                className="bg-emerald-600 flex items-center justify-center truncate px-1"
                title={`Usable starter terminal voltage: ${terminalV.toFixed(2)} V`}
              >
                Starter {terminalV.toFixed(2)} V
              </div>
              <div
                style={{ width: `${Math.max(5, (cableDropV / restV) * 100)}%` }}
                className="bg-amber-500 flex items-center justify-center truncate px-1"
                title={`Cable + joints drop: ${cableDropV.toFixed(2)} V`}
              >
                ΔV {cableDropV.toFixed(2)} V
              </div>
              <div
                style={{ width: `${Math.max(5, (batterySagV / restV) * 100)}%` }}
                className="bg-slate-600 flex items-center justify-center truncate px-1"
                title={`Cold battery internal sag: ${batterySagV.toFixed(2)} V`}
              >
                Sag {batterySagV.toFixed(2)} V
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px] pt-1">
              <div className="bg-slate-50 rounded p-2 border border-slate-200">
                <div className="text-slate-500">Min Bend Radius (6×OD)</div>
                <div className="font-mono font-semibold text-slate-900">
                  {thermal.starterMinBendRadiusMm.toFixed(1)} mm (Starter) / {thermal.alternatorMinBendRadiusMm.toFixed(1)} mm (Alt)
                </div>
              </div>
              <div className="bg-slate-50 rounded p-2 border border-slate-200">
                <div className="text-slate-500">Firewall Grommet Bore</div>
                <div className="font-mono font-semibold text-slate-900">
                  Ø{thermal.starterGrommetBoreMm.toFixed(1)} mm (+1 mm rad)
                </div>
              </div>
              <div className="bg-slate-50 rounded p-2 border border-slate-200">
                <div className="text-slate-500">Effective CCA @ {input.coldCrankAmbientTempC}°C</div>
                <div className="font-mono font-semibold text-slate-900">
                  {Math.round(thermal.effectiveBatteryCcaA)} A (Rec ≥ {thermal.recommendedBatteryCcaA} CCA)
                </div>
              </div>
              <div className="bg-slate-50 rounded p-2 border border-slate-200">
                <div className="text-slate-500">Alt. Derated Ampacity</div>
                <div className="font-mono font-semibold text-slate-900">
                  {thermal.alternatorDeratedAmpacityA.toFixed(0)} A @ {input.engineBayAmbientTempC}°C
                </div>
              </div>
            </div>

            {thermal.warnings.length > 0 ? (
              <div className="space-y-1.5 pt-1">
                {thermal.warnings.map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded px-2.5 py-2"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs bg-emerald-50 border border-emerald-200 text-emerald-900 rounded px-2.5 py-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  All cold-crank voltage drop (SAE J541), adiabatic thermal rise, and alternator continuous ampacity checks PASS.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 2: Motorsport Ignition, Sensor & Chassis Pinout Sheet */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Cable className="w-4 h-4 text-blue-600" />
              Motorsport Ignition, Sensor &amp; Chassis Pinout Schedule (+12% Service-Loop Cut Lengths)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Active Mix: <strong>{pinout.oemCount} OEM</strong> · <strong>{pinout.supersealCount} Superseal 1.5</strong> · <strong>{pinout.deutschCount} Deutsch</strong> · Total Wire: <strong>{pinout.totalWireLengthM} m</strong> ({pinout.totalLoomMassKg} kg) · Trunk: <strong>Ø{pinout.trunkBundleDiaMm} mm</strong> ({pinout.recommendedDr25Sleeve})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Channels' },
                { id: 'ignition', label: 'Ignition' },
                { id: 'fuel', label: 'Fuel' },
                { id: 'sensors', label: 'Sensors' },
                { id: 'power-can', label: 'Power & CAN' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSubsystemFilter(f.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded border cursor-pointer ${
                  subsystemFilter === f.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white text-[10.5px] uppercase tracking-wide">
                <th className="text-left p-2">Device / Signal</th>
                <th className="text-left p-2">ECU / PDM Ref</th>
                <th className="text-left p-2">Pin Assignment</th>
                <th className="text-left p-2">Wire &amp; Colour</th>
                <th className="text-left p-2">Connector &amp; Crimp Tooling</th>
                <th className="text-left p-2">Branch (m) / Cut (mm)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/80 align-top">
                  <td className="p-2 min-w-[180px]">
                    <div className="font-semibold text-slate-900">{row.deviceName}</div>
                    <div className="text-[11px] text-slate-500">{row.signalType}</div>
                    <div className="text-[10.5px] text-slate-400 mt-0.5">{row.notes}</div>
                  </td>
                  <td className="p-2 min-w-[130px]">
                    <input
                      type="text"
                      value={row.ecuPinRef}
                      onChange={(e) => updateChannelEcuRef(row.id, e.target.value)}
                      className="w-full px-1.5 py-1 text-[11px] font-mono border border-slate-200 rounded bg-white"
                    />
                  </td>
                  <td className="p-2 min-w-[175px] text-[11px] text-slate-700">{row.pinList}</td>
                  <td className="p-2 min-w-[140px]">
                    <div className="font-mono font-semibold text-slate-900">
                      {row.wireAreaMm2.toFixed(2)} mm² ({row.wireAwg})
                    </div>
                    <div className="text-[11px] text-slate-600">{row.wireColorIso}</div>
                    <div className="text-[10px] text-slate-400">{row.shieldSpec}</div>
                  </td>
                  <td className="p-2 min-w-[215px]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                          row.connectorFamilyTag === 'OEM'
                            ? 'bg-emerald-100 text-emerald-800'
                            : row.connectorFamilyTag === 'Superseal 1.5'
                              ? 'bg-amber-100 text-amber-800'
                              : row.connectorFamilyTag === 'Deutsch'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-200 text-slate-800'
                        }`}
                      >
                        {row.connectorFamilyTag}
                      </span>
                      <span className="font-semibold text-slate-900">{row.activeConnector}</span>
                    </div>
                    <div className="text-[10.5px] text-slate-500 mt-0.5">
                      {row.activeCrimpToolAndContact}
                    </div>
                  </td>
                  <td className="p-2 min-w-[115px] font-mono">
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step={0.1}
                        min={0.3}
                        max={8}
                        value={row.branchLengthM}
                        onChange={(e) => updateChannelLength(row.id, Number(e.target.value))}
                        className="w-14 px-1.5 py-0.5 text-[11px] border border-slate-200 rounded"
                      />
                      <span className="text-[10px] text-slate-500">m</span>
                    </div>
                    <div className="text-[11px] font-semibold text-blue-700 mt-1">
                      Cut: {row.cutLengthMm} mm
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Nail ({row.boardXMm}, {row.boardYMm})
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 3: Harness Board Nail Layout SVG & Connector BOM */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-800 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-blue-600" />
              Harness Board Nail Layout (Plywood Pin-Board Reference, mm)
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              Trunk R_bend ≥ {pinout.trunkMinBendRadiusMm} mm
            </span>
          </div>
          <svg
            viewBox="0 0 720 360"
            className="w-full h-auto bg-slate-50 border border-slate-200 rounded"
          >
            {/* Grid */}
            <defs>
              <pattern id="boardGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#e2e8f0" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="720" height="360" fill="url(#boardGrid)" />
            {/* Main Trunk Spine */}
            <line x1="90" y1="200" x2="620" y2="200" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
            {/* ECU / Bulkhead Box */}
            <rect x="40" y="165" width="76" height="70" rx="6" fill="#1e293b" />
            <text x="78" y="196" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700">
              ECU / PDM
            </text>
            <text x="78" y="212" textAnchor="middle" fill="#94a3b8" fontSize="8.5">
              Bulkhead (0,0)
            </text>
            {/* Branches */}
            {pinout.rows.map((r) => {
              const trunkX = Math.max(125, Math.min(600, r.boardXMm - 35));
              const color =
                r.connectorFamilyTag === 'OEM'
                  ? '#059669'
                  : r.connectorFamilyTag === 'Superseal 1.5'
                    ? '#d97706'
                    : r.connectorFamilyTag === 'Deutsch'
                      ? '#2563eb'
                      : '#475569';
              return (
                <g key={r.id}>
                  <polyline
                    points={`${trunkX},200 ${r.boardXMm},${r.boardYMm}`}
                    fill="none"
                    stroke={color}
                    strokeWidth="2.2"
                  />
                  <circle cx={r.boardXMm} cy={r.boardYMm} r="4.5" fill={color} />
                  <text
                    x={r.boardXMm + 7}
                    y={r.boardYMm + 3}
                    fontSize="8.5"
                    fill="#0f172a"
                    fontWeight="600"
                  >
                    {r.id.slice(0, 12)} ({r.cutLengthMm})
                  </text>
                </g>
              );
            })}
            {/* Legend */}
            <g transform="translate(16, 16)">
              <rect width="340" height="24" rx="4" fill="#ffffff" stroke="#cbd5e1" />
              <circle cx="14" cy="12" r="4" fill="#059669" />
              <text x="22" y="15" fontSize="9" fill="#0f172a">OEM Sensor/Plug</text>
              <circle cx="116" cy="12" r="4" fill="#d97706" />
              <text x="124" y="15" fontSize="9" fill="#0f172a">AMP Superseal 1.5</text>
              <circle cx="232" cy="12" r="4" fill="#2563eb" />
              <text x="240" y="15" fontSize="9" fill="#0f172a">Deutsch DT/DTM</text>
            </g>
          </svg>
        </div>

        {/* Connector & Crimp BOM */}
        <div className="xl:col-span-6 bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-800 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Connector &amp; Crimp Tooling Bill of Materials
          </h3>
          <div className="max-h-[300px] overflow-y-auto border border-slate-200 rounded">
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 bg-slate-100 text-slate-700 text-[10px] uppercase">
                <tr>
                  <th className="text-left p-2">Connector Housing</th>
                  <th className="text-left p-2">Family</th>
                  <th className="text-left p-2">Contact / Tool</th>
                  <th className="text-right p-2">Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pinout.bom.map((b) => (
                  <tr key={b.connectorName}>
                    <td className="p-2 font-medium text-slate-900">{b.connectorName}</td>
                    <td className="p-2 text-[11px] text-slate-600">{b.family}</td>
                    <td className="p-2 text-[11px] text-slate-500">{b.crimpSpec}</td>
                    <td className="p-2 text-right font-mono font-semibold">{b.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* SI Parameter & Assumption Table */}
      <EngineeringAssumptionTable
        title="Cold-Crank Thermal & Connector Pinout — SI Parameter & Assumption Table (IEC 60228 / ISO 6722-1 / SAE J537 / J541)"
        rows={assumptionRows}
        verified={assumptionsVerified}
        onToggleVerified={setAssumptionsVerified}
      />
    </div>
  );
};
