import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cable,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  UnitSystem,
  WireCircuitId,
  WireCircuitSpec,
  WireEnvironmentZone,
  WireInsulationStandard,
  WireSpecInput,
} from '../types/engineering';
import {
  exportWiringShopCardHTML,
  exportWiringTableCSV,
} from '../utils/exporters';
import {
  buildWireGaugeMatrix,
  calculateWireSpec,
  getWireCircuitSpec,
  WIRE_CIRCUITS,
  WIRE_INSULATION_SPECS,
  WIRE_PRESETS,
} from '../utils/wiringMath';
import { WiringLoomPlannerPanel } from './WiringLoomPlannerPanel';
import { ColdCrankPinoutPanel } from './ColdCrankPinoutPanel';

interface WiringWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: WireSpecInput;
  onChange: (next: WireSpecInput) => void;
  onReset: () => void;
}

const VOLTAGE_QUICK_BUTTONS = [5, 12.6, 13.8, 24, 48];
const DROP_QUICK_BUTTONS = [0.5, 1.0, 2.0, 3.0, 5.0];

export const WiringWorkspace: React.FC<WiringWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  onReset,
}) => {
  const [wiringMode, setWiringMode] = useState<
    'single-circuit' | 'whole-car-loom' | 'cold-crank-pinout'
  >('single-circuit');

  React.useEffect(() => {
    const handler = (ev: Event) => {
      const mode = (ev as CustomEvent<string>).detail;
      if (mode === 'cold-crank-pinout' || mode === 'whole-car-loom' || mode === 'single-circuit') {
        setWiringMode(mode);
      }
    };
    window.addEventListener('formmet:wiring-mode', handler);
    return () => window.removeEventListener('formmet:wiring-mode', handler);
  }, []);
  const [tableView, setTableView] = useState<'sensors' | 'gauges'>('sensors');
  const [categoryFilter, setCategoryFilter] = useState<
    'all' | WireCircuitSpec['category']
  >('all');
  const [tableSearch, setTableSearch] = useState('');

  const result = useMemo(() => calculateWireSpec(input), [input]);
  const gaugeMatrix = useMemo(
    () => buildWireGaugeMatrix(input, result),
    [input, result]
  );

  const filteredCircuits = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return WIRE_CIRCUITS.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        c.label.toLowerCase().includes(q) ||
        c.shieldLabel.toLowerCase().includes(q) ||
        c.groundingRule.toLowerCase().includes(q) ||
        c.signalNature.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, tableSearch]);

  const filteredGauges = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return gaugeMatrix;
    return gaugeMatrix.filter(
      (r) =>
        r.gauge.awgLabel.toLowerCase().includes(q) ||
        r.gauge.metricMm2.toFixed(2).includes(q) ||
        r.gauge.deutschContact.toLowerCase().includes(q)
    );
  }, [gaugeMatrix, tableSearch]);

  const handleSelectCircuit = (circuitId: WireCircuitId) => {
    const spec = getWireCircuitSpec(circuitId);
    onChange({
      ...input,
      circuitId,
      systemVoltageV: spec.defaultVoltageV,
      loadCurrentA: spec.defaultCurrentA,
      maxVoltageDropPct: spec.maxVoltageDropPct,
      includeGroundReturnInCalc: circuitId !== 'starter-alternator',
    });
  };

  const runLengthDisplay =
    unit === 'in'
      ? Number((input.oneWayLengthM * 3.28084).toFixed(1))
      : Number(input.oneWayLengthM.toFixed(1));

  const isShielded =
    result.circuitSpec.shieldType === 'twisted-foil-braid' ||
    result.circuitSpec.shieldType === 'twisted-double-braid' ||
    result.circuitSpec.shieldType === 'thermocouple-shielded';

  const isTwisted =
    isShielded || result.circuitSpec.shieldType === 'twisted-unshielded';

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Automotive &amp; Motorsport Cable, Wire Gauge &amp; Sensor Harness Specification
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Wire gauge sizing by voltage, amperage, run length &amp; bundle derating alongside shielding, twisting &amp; drain-grounding rules for engine sensors
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportWiringShopCardHTML(input, result, gaugeMatrix)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5 text-blue-600" />
            Print Wiring Chart
          </button>
          <button
            type="button"
            onClick={() => exportWiringTableCSV(input, result, gaugeMatrix)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Export Wire Spec CSV
          </button>

          <div
            role="group"
            aria-label="Unit system"
            className="flex items-center bg-slate-100 p-1 rounded-md border border-slate-200"
          >
            {(
              [
                { id: 'mm', label: 'Metric (m / mm²)' },
                { id: 'in', label: 'Imperial (ft / AWG)' },
              ] as const
            ).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => onUnitChange(u.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  unit === u.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mode Switcher: Single Circuit AWG vs Whole-Car Loom & PDM */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Wiring workspace mode"
          className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200"
        >
          <button
            type="button"
            role="tab"
            aria-selected={wiringMode === 'single-circuit'}
            onClick={() => setWiringMode('single-circuit')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              wiringMode === 'single-circuit'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Single Circuit AWG &amp; Sensor Shielding
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={wiringMode === 'whole-car-loom'}
            onClick={() => setWiringMode('whole-car-loom')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              wiringMode === 'whole-car-loom'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Whole-Car Loom, PDM Budget &amp; FIA Kill-Switch
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={wiringMode === 'cold-crank-pinout'}
            onClick={() => setWiringMode('cold-crank-pinout')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              wiringMode === 'cold-crank-pinout'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Cold-Crank Thermal &amp; OEM / Superseal / Deutsch Pinouts
          </button>
        </div>
        <span className="text-xs text-slate-500">
          {wiringMode === 'cold-crank-pinout'
            ? 'IEC 60228 / SAE J537 / J541 adiabatic crank thermal + Mixed Superseal 1.5 / OEM / Deutsch pinout sheets'
            : wiringMode === 'whole-car-loom'
              ? 'Saved automatically inside .formmet.json project files'
              : 'Switch tabs for Whole-Car PDM budgeting or Cold-Crank Thermal & Motorsport Pinout Sheets'}
        </span>
      </div>

      {wiringMode === 'whole-car-loom' ? (
        <WiringLoomPlannerPanel />
      ) : wiringMode === 'cold-crank-pinout' ? (
        <ColdCrankPinoutPanel />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Configurator Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Cable className="w-4 h-4 text-blue-600" />
                Circuit &amp; Sensor Parameters
              </h2>
              <button
                type="button"
                onClick={onReset}
                title="Reset wiring parameters"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            {/* Quick Presets */}
            <div>
              <div className="text-[11px] font-medium text-slate-500 mb-1.5">
                Quick Motorsport &amp; Vehicle Presets
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {WIRE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...input,
                        ...preset.input,
                      })
                    }
                    className="px-2.5 py-1.5 text-left bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded cursor-pointer transition-colors"
                  >
                    <div className="text-[11px] font-semibold text-slate-900">
                      {preset.label}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {preset.subtitle}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Sensor / Circuit Profile */}
            <div className="pt-1 border-t border-slate-100">
              <label
                htmlFor="wire-circuit-select"
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                Engine Sensor or Vehicle Circuit
              </label>
              <select
                id="wire-circuit-select"
                value={input.circuitId}
                onChange={(e) => handleSelectCircuit(e.target.value as WireCircuitId)}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-500"
              >
                <optgroup label="Engine Sensors & Signal Buses">
                  {WIRE_CIRCUITS.filter((c) => c.category === 'sensor-signal').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="EFI Actuators & Ignition">
                  {WIRE_CIRCUITS.filter((c) => c.category === 'actuator-efi').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Power, Fuel, Cooling & Starter">
                  {WIRE_CIRCUITS.filter((c) => c.category === 'power-chassis').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* System Voltage & Load Current */}
            <div className="space-y-2.5 pt-1 border-t border-slate-100">
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <label htmlFor="wire-voltage-input" className="font-medium text-slate-600">
                    System Voltage (V)
                  </label>
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">
                    {input.systemVoltageV.toFixed(1)} V DC
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1 mb-1.5">
                  {VOLTAGE_QUICK_BUTTONS.map((v) => {
                    const active = Math.abs(input.systemVoltageV - v) < 0.25;
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => onChange({ ...input, systemVoltageV: v })}
                        className={`py-1 text-[10px] font-mono tabular-nums rounded border cursor-pointer ${
                          active
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {v}V
                      </button>
                    );
                  })}
                </div>
                <input
                  id="wire-voltage-input"
                  type="number"
                  min={3.3}
                  max={60}
                  step={0.1}
                  value={input.systemVoltageV}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val)) return;
                    onChange({
                      ...input,
                      systemVoltageV: Math.max(3.3, Math.min(60, val)),
                    });
                  }}
                  className="w-full px-2.5 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded text-slate-900"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <label htmlFor="wire-current-input" className="font-medium text-slate-600">
                    Load Current (Amps)
                  </label>
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">
                    {input.loadCurrentA} A
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0.1}
                    max={input.circuitId === 'starter-alternator' ? 350 : 60}
                    step={input.circuitId === 'starter-alternator' ? 5 : 0.5}
                    value={Math.min(
                      input.circuitId === 'starter-alternator' ? 350 : 60,
                      input.loadCurrentA
                    )}
                    onChange={(e) =>
                      onChange({ ...input, loadCurrentA: Number(e.target.value) })
                    }
                    className="flex-1 accent-blue-600 cursor-pointer"
                  />
                  <input
                    id="wire-current-input"
                    type="number"
                    min={0.01}
                    max={450}
                    step={0.1}
                    value={input.loadCurrentA}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isFinite(val)) return;
                      onChange({
                        ...input,
                        loadCurrentA: Math.max(0.01, Math.min(450, val)),
                      });
                    }}
                    className="w-20 px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded text-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Run Length & Allowable Voltage Drop */}
            <div className="space-y-2.5 pt-1 border-t border-slate-100">
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <label htmlFor="wire-length-input" className="font-medium text-slate-600">
                    One-Way Wire Length ({unit === 'in' ? 'ft' : 'm'})
                  </label>
                  <span className="font-mono text-slate-600 tabular-nums">
                    {input.oneWayLengthM.toFixed(1)} m ({(input.oneWayLengthM * 3.28084).toFixed(1)} ft)
                  </span>
                </div>
                <input
                  id="wire-length-input"
                  type="number"
                  min={unit === 'in' ? 0.5 : 0.2}
                  max={unit === 'in' ? 95 : 30}
                  step={unit === 'in' ? 0.5 : 0.2}
                  value={runLengthDisplay}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (!Number.isFinite(val)) return;
                    const meters = unit === 'in' ? val / 3.28084 : val;
                    onChange({
                      ...input,
                      oneWayLengthM: Math.max(0.2, Math.min(30, Number(meters.toFixed(2)))),
                    });
                  }}
                  className="w-full px-2.5 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded text-slate-900"
                />
                <label className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={input.includeGroundReturnInCalc}
                    onChange={(e) =>
                      onChange({ ...input, includeGroundReturnInCalc: e.target.checked })
                    }
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Include dedicated return ground wire (2× length)
                </label>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-medium text-slate-600">Max Allowable Voltage Drop</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {input.maxVoltageDropPct.toFixed(1)}% ({((input.systemVoltageV * input.maxVoltageDropPct) / 100).toFixed(2)}V)
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {DROP_QUICK_BUTTONS.map((pct) => {
                    const active = Math.abs(input.maxVoltageDropPct - pct) < 0.08;
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => onChange({ ...input, maxVoltageDropPct: pct })}
                        className={`py-1 text-[10px] font-mono tabular-nums rounded border cursor-pointer ${
                          active
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {pct}%
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Insulation Standard, Zone & Bundle Count */}
            <div className="space-y-2.5 pt-1 border-t border-slate-100">
              <div>
                <label
                  htmlFor="wire-standard-select"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  Cable Specification / Insulation
                </label>
                <select
                  id="wire-standard-select"
                  value={input.insulationStandard}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      insulationStandard: e.target.value as WireInsulationStandard,
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                >
                  <option value="auto">Auto-Select for Sensor / Circuit</option>
                  {WIRE_INSULATION_SPECS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="wire-zone-select"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    Routing Zone
                  </label>
                  <select
                    id="wire-zone-select"
                    value={input.environmentZone}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        environmentZone: e.target.value as WireEnvironmentZone,
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900"
                  >
                    <option value="engine-bay">Engine Bay (85°C)</option>
                    <option value="exhaust-turbo">Exhaust / Turbo (120°C)</option>
                    <option value="underbody-chassis">Underbody (55°C)</option>
                    <option value="cockpit-dash">Cockpit / Dash (45°C)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="wire-bundle-count"
                    className="block text-[11px] font-medium text-slate-600 mb-1"
                  >
                    Wires in Loom
                  </label>
                  <input
                    id="wire-bundle-count"
                    type="number"
                    min={1}
                    max={60}
                    step={1}
                    value={input.bundleWireCount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isFinite(val)) return;
                      onChange({
                        ...input,
                        bundleWireCount: Math.max(1, Math.min(60, Math.round(val))),
                      });
                    }}
                    className="w-full px-2 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900"
                  />
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* 4 KPI Summary Tiles */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                Recommended Wire Size
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-blue-700">
                {unit === 'mm' ? (
                  <>
                    {result.recommendedGauge.metricMm2.toFixed(2)}{' '}
                    <span className="text-sm font-semibold text-slate-500">mm²</span>
                    <span className="text-base font-semibold text-slate-700 ml-1.5">
                      ({result.recommendedGauge.awgLabel})
                    </span>
                  </>
                ) : (
                  <>
                    {result.recommendedGauge.awgLabel}{' '}
                    <span className="text-sm font-semibold text-slate-500">
                      ({result.recommendedGauge.metricMm2.toFixed(2)} mm²)
                    </span>
                  </>
                )}
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-slate-600">
                Gov: {result.governingConstraint} · {result.recommendedGauge.stranding} strand
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                Cable Construction &amp; Shielding
              </div>
              <div className="mt-1 text-sm font-bold text-slate-900 leading-snug">
                {result.conductorLayoutLabel}
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-blue-700">
                {result.effectiveStandardLabel} ({result.effectiveTempRatingC}°C) · OD {result.recommendedGauge.nominalOdMm} mm
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                Voltage Drop &amp; Load Voltage
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {result.actualVoltageDropV.toFixed(2)}{' '}
                <span className="text-sm font-semibold text-slate-500">V</span>
                <span className="text-base font-semibold text-blue-700 ml-1.5">
                  ({result.actualVoltageDropPct.toFixed(2)}%)
                </span>
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-slate-600">
                At Load: {result.voltageAtLoadV} V · Heat Loss {result.powerLossW} W
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-[11px] font-medium text-slate-500">
                Derated Ampacity &amp; Fuse
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
                {result.effectiveAmpacityA.toFixed(1)}{' '}
                <span className="text-sm font-semibold text-slate-500">A max</span>
              </div>
              <div className="mt-1 text-xs font-mono tabular-nums text-slate-600">
                Rec. Fuse / PDM: {result.recommendedFuseA} A · @{result.ambientTempC}°C ({Math.round(result.bundleDeratingFactor * 100)}%)
              </div>
            </div>
          </div>

          {/* Warnings */}
          {result.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 space-y-1.5">
              {result.warnings.map((w, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Harness Specification Card + Cross-Section & Termination SVG */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    Harness Specification — {result.circuitSpec.label}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {result.circuitSpec.signalNature}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">Wire Specification</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900">
                    {result.effectiveStandardLabel}
                    <div className="text-[10px] text-blue-700">
                      {result.effectiveTempRatingC}°C Insulation Rating
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">Loom / Sleeve</div>
                  <div className="mt-0.5 font-semibold text-slate-900">
                    {result.sleeveSpec}
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">Contacts / Terminals</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900">
                    {result.connectorFamily}
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">Required Area (V-Drop)</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {result.requiredAreaVdropMm2.toFixed(3)} mm²
                    <div className="text-[10px] text-slate-500">
                      Loop {result.loopLengthM} m
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">Next Gauge Up</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {result.nextSizeUpGauge
                      ? `${result.nextSizeUpGauge.awgLabel} (${result.nextSizeUpGauge.metricMm2} mm²)`
                      : 'Max Standard Size'}
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">Est. Branch Mass</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {result.harnessWeightGrams.toFixed(1)} g
                    <div className="text-[10px] text-slate-500">
                      ({(result.harnessWeightGrams / 28.35).toFixed(2)} oz)
                    </div>
                  </div>
                </div>
              </div>

              {/* Shielding & Grounding Rule Callout */}
              <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs space-y-1">
                <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-blue-600" />
                  Shielding &amp; Ground Termination Rule
                </div>
                <p className="text-[11px] text-slate-700 leading-relaxed">
                  <span className="font-semibold text-slate-900">
                    {result.shieldRequirementLabel}:
                  </span>{' '}
                  {result.shieldTerminationRule}
                </p>
              </div>

              <div className="space-y-1 pt-1 border-t border-slate-100 text-xs text-slate-600">
                <div className="font-semibold text-slate-800">
                  Routing, Pinout &amp; Loom Assembly Notes
                </div>
                {result.shopNotes.slice(1).map((note, idx) => (
                  <p key={idx} className="text-[11px] text-slate-600 leading-relaxed">
                    · {note}
                  </p>
                ))}
              </div>
            </div>

            {/* Interactive Cable Cross-Section & Shield Grounding SVG */}
            <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold text-slate-900">
                  Cable Cross-Section &amp; Shield Termination Schematic
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  {result.recommendedGauge.awgLabel} / {result.recommendedGauge.metricMm2} mm²
                </span>
              </div>

              <svg
                viewBox="0 0 380 235"
                className="w-full h-auto"
                aria-label="Cable cross section and shield grounding diagram"
              >
                <rect x="0" y="0" width="380" height="235" rx="6" fill="#f8fafc" />

                {/* Left: Cable Cross-Section */}
                <g transform="translate(88, 92)">
                  {/* Outer DR-25 / Jacket */}
                  <circle
                    cx="0"
                    cy="0"
                    r="56"
                    fill={isShielded ? '#f1f5f9' : '#1e293b'}
                    stroke="#334155"
                    strokeWidth="2"
                  />
                  {/* Copper Braid Shield Ring if shielded */}
                  {isShielded && (
                    <>
                      <circle
                        cx="0"
                        cy="0"
                        r="47"
                        fill="#e2e8f0"
                        stroke="#b45309"
                        strokeWidth="4.5"
                        strokeDasharray="4 2"
                      />
                      {/* Bare Drain Wire at bottom */}
                      <circle
                        cx="0"
                        cy="38"
                        r="5.5"
                        fill="#d97706"
                        stroke="#78350f"
                        strokeWidth="1"
                      />
                    </>
                  )}

                  {/* Conductors by count */}
                  {result.circuitSpec.conductorCount === 1 ? (
                    <>
                      <circle cx="0" cy="0" r="36" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
                      <circle cx="0" cy="0" r="24" fill="#d97706" stroke="#78350f" strokeWidth="1" />
                    </>
                  ) : result.circuitSpec.conductorCount === 2 ? (
                    <>
                      <circle cx="-17" cy="-4" r="17" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
                      <circle cx="-17" cy="-4" r="8" fill="#d97706" />
                      <circle cx="17" cy="-4" r="17" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.5" />
                      <circle cx="17" cy="-4" r="8" fill="#d97706" />
                    </>
                  ) : result.circuitSpec.conductorCount === 3 ? (
                    <>
                      <circle cx="0" cy="-18" r="15" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.3" />
                      <circle cx="0" cy="-18" r="7" fill="#d97706" />
                      <circle cx="-16" cy="11" r="15" fill="#ffffff" stroke="#1e293b" strokeWidth="1.3" />
                      <circle cx="-16" cy="11" r="7" fill="#d97706" />
                      <circle cx="16" cy="11" r="15" fill="#0f172a" stroke="#475569" strokeWidth="1.3" />
                      <circle cx="16" cy="11" r="7" fill="#d97706" />
                    </>
                  ) : (
                    <>
                      {/* 6-wire bundle (Wideband / DBW) */}
                      <circle cx="-14" cy="-18" r="13" fill="#dc2626" stroke="#475569" strokeWidth="1.2" />
                      <circle cx="14" cy="-18" r="13" fill="#f59e0b" stroke="#475569" strokeWidth="1.2" />
                      <circle cx="-22" cy="5" r="10" fill="#ffffff" stroke="#334155" strokeWidth="1.2" />
                      <circle cx="0" cy="4" r="10" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.2" />
                      <circle cx="22" cy="5" r="10" fill="#16a34a" stroke="#14532d" strokeWidth="1.2" />
                      <circle cx="0" cy="24" r="10" fill="#475569" stroke="#0f172a" strokeWidth="1.2" />
                    </>
                  )}
                </g>

                <text x="88" y="22" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#0f172a" fontWeight="700">
                  {isShielded ? 'Shielded Twisted Core' : isTwisted ? 'Twisted Harness Pair' : 'Single / Power Core'}
                </text>
                <text x="88" y="164" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#334155">
                  Core OD: {result.recommendedGauge.nominalOdMm} mm · {result.circuitSpec.conductorCount}C
                </text>

                {/* Right: ECU/PDM -> Harness -> Sensor/Load Termination */}
                <rect x="172" y="38" width="66" height="62" rx="4" fill="#ffffff" stroke="#334155" strokeWidth="1.4" />
                <text x="205" y="56" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#0f172a" fontWeight="700">
                  {result.circuitSpec.category === 'power-chassis' ? 'PDM / BATT' : 'ECU / PDM'}
                </text>
                <text x="205" y="72" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill="#1d4ed8">
                  Fuse {result.recommendedFuseA}A
                </text>
                <text x="205" y="88" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill="#475569">
                  {input.systemVoltageV.toFixed(1)}V Src
                </text>

                <rect x="300" y="38" width="68" height="62" rx="4" fill="#ffffff" stroke="#334155" strokeWidth="1.4" />
                <text x="334" y="56" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#0f172a" fontWeight="700">
                  {result.circuitSpec.shortLabel.slice(0, 11)}
                </text>
                <text x="334" y="72" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill="#334155">
                  {result.voltageAtLoadV}V Load
                </text>
                <text x="334" y="88" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill="#475569">
                  {input.loadCurrentA}A
                </text>

                {/* Conductors between blocks */}
                <line x1="238" y1="56" x2="300" y2="56" stroke="#2563eb" strokeWidth="2" />
                <line x1="238" y1="78" x2="300" y2="78" stroke="#334155" strokeWidth="2" />

                {/* Shield Envelope around wires if shielded */}
                {isShielded && (
                  <>
                    <rect
                      x="246"
                      y="47"
                      width="46"
                      height="40"
                      rx="6"
                      fill="none"
                      stroke="#b45309"
                      strokeWidth="1.4"
                      strokeDasharray="3 2"
                    />
                    {/* Drain tied ONLY at ECU side */}
                    <path d="M 246 87 L 230 118" stroke="#b45309" strokeWidth="1.5" />
                    <text x="225" y="132" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill="#b45309" fontWeight="700">
                      ECU Shield GND
                    </text>
                    <text x="328" y="118" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill="#64748b">
                      Float &amp; Seal
                    </text>
                  </>
                )}

                {!isShielded && (
                  <text x="269" y="118" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill="#475569">
                    Drop: {result.actualVoltageDropV}V ({result.actualVoltageDropPct}%)
                  </text>
                )}

                {/* Bottom summary bar inside SVG */}
                <line x1="18" y1="184" x2="362" y2="184" stroke="#e2e8f0" strokeWidth="1" />
                <text x="18" y="202" fontSize="9.5" fontFamily="monospace" fill="#0f172a" fontWeight="700">
                  Spec: {result.recommendedGauge.awgLabel} ({result.recommendedGauge.metricMm2} mm²) · {result.effectiveStandardLabel}
                </text>
                <text x="18" y="218" fontSize="9.5" fontFamily="monospace" fill="#475569">
                  Run: {input.oneWayLengthM.toFixed(1)}m 1-way (Loop {result.loopLengthM}m) · {result.connectorFamily}
                </text>
              </svg>

              <div className="pt-2 border-t border-slate-100 text-[11px] font-mono text-slate-600 flex flex-wrap justify-between gap-2">
                <span>Ambient {result.ambientTempC}°C · {input.bundleWireCount} wires</span>
                <span>Ampacity {result.effectiveAmpacityA} A · Fuse {result.recommendedFuseA} A</span>
              </div>
            </div>
          </div>

          {/* Complete Interactive Reference Tables (Sensors vs AWG Sizing Matrix) */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    {tableView === 'sensors'
                      ? 'Engine Sensor & Vehicle Circuit Cable Reference Guide'
                      : `Wire Gauge Ampacity & Voltage-Drop Matrix (${input.loadCurrentA}A @ ${input.systemVoltageV}V, Loop ${result.loopLengthM}m)`}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {tableView === 'sensors'
                      ? 'Click any sensor or circuit row to load its wire spec, shielding, and electrical defaults'
                      : 'Evaluated at current ambient temperature and loom bundle derating · Highlighted row is recommended size'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setTableView('sensors')}
                    className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                      tableView === 'sensors'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sensors &amp; Circuits
                  </button>
                  <button
                    type="button"
                    onClick={() => setTableView('gauges')}
                    className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                      tableView === 'gauges'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    AWG / mm² Table
                  </button>
                </div>

                {tableView === 'sensors' && (
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'sensor-signal', label: 'Sensors' },
                        { id: 'actuator-efi', label: 'EFI' },
                        { id: 'power-chassis', label: 'Power' },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryFilter(cat.id)}
                        className={`px-2 py-1 text-[11px] font-medium rounded cursor-pointer whitespace-nowrap ${
                          categoryFilter === cat.id
                            ? 'bg-white text-blue-700 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    placeholder="Filter sensor, AWG, or shield..."
                    className="pl-7 pr-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-900 w-48 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {tableView === 'sensors' ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Sensor / Circuit Type</th>
                      <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Typical Size</th>
                      <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Conductors &amp; Shielding</th>
                      <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Cable Standard</th>
                      <th className="px-3 py-2.5 font-semibold">Grounding &amp; Routing Rule</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredCircuits.map((c) => {
                      const isSelected = c.id === input.circuitId;
                      const preview = calculateWireSpec({
                        ...createPreviewInputForRow(c, input),
                      });
                      return (
                        <tr
                          key={c.id}
                          onClick={() => handleSelectCircuit(c.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="px-4 py-2.5 font-semibold text-slate-900">
                            {c.label}
                            <div className="text-[10px] font-mono font-normal text-slate-500">
                              {c.defaultVoltageV}V · ~{c.defaultCurrentA}A · Max {c.maxVoltageDropPct}% drop
                            </div>
                          </td>
                          <td className="px-3 py-2.5 font-mono tabular-nums whitespace-nowrap font-semibold text-blue-700">
                            {preview.recommendedGauge.awgLabel}
                            <div className="text-[10px] font-normal text-slate-500">
                              {preview.recommendedGauge.metricMm2.toFixed(2)} mm²
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-slate-800">
                            {c.shieldLabel}
                          </td>
                          <td className="px-3 py-2.5 font-mono whitespace-nowrap text-slate-700">
                            {preview.effectiveStandardLabel}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600 max-w-md">
                            {c.groundingRule}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold whitespace-nowrap">Wire Gauge</th>
                      <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Stranding</th>
                      <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Nom. OD</th>
                      <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Derated Ampacity</th>
                      <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Voltage Drop</th>
                      <th className="px-3 py-2.5 font-semibold text-right whitespace-nowrap">Max 1-Way Run</th>
                      <th className="px-3 py-2.5 font-semibold">Terminal / Lug</th>
                      <th className="px-4 py-2.5 font-semibold text-right whitespace-nowrap">Suitability</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredGauges.map((row) => (
                      <tr
                        key={row.gauge.id}
                        className={
                          row.isRecommended ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                        }
                      >
                        <td className="px-4 py-2.5 font-mono tabular-nums whitespace-nowrap font-semibold text-slate-900">
                          {row.gauge.awgLabel}{' '}
                          <span className="text-slate-500 font-normal">
                            ({row.gauge.metricMm2.toFixed(2)} mm²)
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono tabular-nums whitespace-nowrap text-slate-600">
                          {row.gauge.stranding}
                        </td>
                        <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap text-slate-700">
                          {row.gauge.nominalOdMm.toFixed(2)} mm
                        </td>
                        <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap font-semibold text-slate-900">
                          {row.deratedAmpacityA.toFixed(1)} A
                        </td>
                        <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                          <span className="font-semibold text-slate-900">
                            {row.voltageDropV.toFixed(3)} V
                          </span>{' '}
                          <span className="text-slate-500">
                            ({row.voltageDropPct.toFixed(2)}%)
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap text-slate-700">
                          {row.maxLengthForDropM.toFixed(2)} m ({(row.maxLengthForDropM * 3.28084).toFixed(1)} ft)
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">
                          {row.gauge.deutschContact}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-right whitespace-nowrap font-semibold">
                          {row.isRecommended ? (
                            <span className="text-blue-700">Recommended</span>
                          ) : row.passesCurrentAndDrop ? (
                            <span className="text-emerald-700">Pass (Oversized)</span>
                          ) : (
                            <span className="text-slate-400">Undersized</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
      )}
    </div>
  );
};

function createPreviewInputForRow(
  c: WireCircuitSpec,
  base: WireSpecInput
): WireSpecInput {
  return {
    ...base,
    circuitId: c.id,
    systemVoltageV: c.defaultVoltageV,
    loadCurrentA: c.defaultCurrentA,
    maxVoltageDropPct: c.maxVoltageDropPct,
    insulationStandard: 'auto',
    oneWayLengthM: c.category === 'power-chassis' ? 3.0 : 2.2,
    includeGroundReturnInCalc: c.id !== 'starter-alternator',
  };
}
