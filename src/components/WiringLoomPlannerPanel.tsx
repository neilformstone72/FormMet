import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  calculateWiringLoom,
  createWiringLoomPreset,
  DEUTSCH_CONNECTOR_REF,
  LoomDutyType,
  LoomFeedType,
  WiringLoomState,
} from '../utils/wiringLoomMath';
import { WIRING_LOOM_STORAGE_KEY } from '../utils/projectStorage';

function loadLoomState(): WiringLoomState {
  const def = createWiringLoomPreset('rally-pdm');
  try {
    const raw = window.localStorage.getItem(WIRING_LOOM_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.circuits)) return def;
    return { ...def, ...parsed };
  } catch {
    return def;
  }
}

export const WiringLoomPlannerPanel: React.FC = () => {
  const [state, setState] = useState<WiringLoomState>(loadLoomState);

  useEffect(() => {
    try {
      window.localStorage.setItem(WIRING_LOOM_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const handleSync = () => setState(loadLoomState());
    window.addEventListener('formmet:loom-updated', handleSync);
    return () => window.removeEventListener('formmet:loom-updated', handleSync);
  }, []);

  const result = useMemo(() => calculateWiringLoom(state), [state]);

  const updateCircuit = (id: string, patch: Partial<WiringLoomState['circuits'][number]>) => {
    setState((prev) => ({
      ...prev,
      circuits: prev.circuits.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const addCircuit = () => {
    const idx = state.circuits.length + 1;
    setState((prev) => ({
      ...prev,
      circuits: [
        ...prev.circuits,
        {
          id: `custom-${Date.now().toString(36)}`,
          name: `Aux Circuit #${idx}`,
          enabled: true,
          amps: 10,
          duty: 'intermittent',
          runLengthM: 2.5,
          feedType: 'pdm',
          wireColor: 'Grey/White',
          channelNote: 'Spare PDM / Relay',
        },
      ],
    }));
  };

  const removeCircuit = (id: string) => {
    setState((prev) => ({
      ...prev,
      circuits: prev.circuits.filter((c) => c.id !== id),
    }));
  };

  const handleExportCsv = () => {
    const headers = [
      'Circuit',
      'Enabled',
      'Load (A)',
      'Duty',
      'Run (m)',
      'Feed',
      'Wire Color',
      'Rec AWG',
      'Rec mm2',
      'Fuse/PDM (A)',
      'V-Drop (V)',
      'V-Drop (%)',
      'Channel / Notes',
    ];
    const rows = result.circuits.map((c) => [
      `"${c.name.replace(/"/g, '""')}"`,
      c.enabled ? 'YES' : 'NO',
      c.amps,
      c.duty,
      c.runLengthM,
      c.feedType,
      `"${c.wireColor}"`,
      c.recommendedAwg,
      c.recommendedMm2,
      c.recommendedFuseA,
      c.voltageDropV,
      c.voltageDropPct,
      `"${c.channelNote.replace(/"/g, '""')}"`,
    ]);
    const csv = [
      `# FormMet Whole-Car Loom & PDM Load Schedule`,
      `# Continuous Load,${result.continuousAmps} A,Peak Simultaneous,${result.peakSimultaneousAmps} A`,
      `# Alternator,${state.alternatorRatingA} A (Rec >= ${result.recommendedAlternatorA} A),Battery CCA,>= ${result.recommendedBatteryCca} CCA`,
      `# Starter Main Cable,${result.starterCableAwg} (${result.starterCableMm2} mm2),Trunk Sleeve,${result.recommendedDr25Sleeve}`,
      '',
      headers.join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `formmet-wiring-loom-${state.presetId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Top Vehicle Loom Controls & Presets */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Whole-Car Wiring Loom, PDM Load Budget &amp; Master Kill-Switch Planner
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Sum continuous &amp; intermittent vehicle loads, size alternator &amp; battery cranking cables, check DR-25 trunk heat-shrink, and wire FIA 6-pole cutoffs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'rally-pdm', label: 'Rally / Track PDM' },
                { id: 'restomod-efi', label: 'Restomod EFI + A/C' },
                { id: 'clubman-minimal', label: 'Clubman / Kit Car' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setState(createWiringLoomPreset(p.id))}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  state.presetId === p.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              Export Loom CSV
            </button>
            <button
              type="button"
              onClick={() => setState(createWiringLoomPreset(state.presetId))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>

        {/* Core Electrical Architecture Inputs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Charging Voltage (V)
            </label>
            <input
              type="number"
              step={0.2}
              min={11}
              max={28}
              value={state.systemVoltageV}
              onChange={(e) =>
                setState((p) => ({ ...p, systemVoltageV: Math.max(10, Number(e.target.value) || 13.8) }))
              }
              className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Alternator Output (A)
            </label>
            <input
              type="number"
              step={5}
              min={30}
              max={300}
              value={state.alternatorRatingA}
              onChange={(e) =>
                setState((p) => ({ ...p, alternatorRatingA: Math.max(30, Number(e.target.value) || 90) }))
              }
              className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Starter Peak Draw (A)
            </label>
            <input
              type="number"
              step={10}
              min={80}
              max={450}
              value={state.starterDrawA}
              onChange={(e) =>
                setState((p) => ({ ...p, starterDrawA: Math.max(80, Number(e.target.value) || 180) }))
              }
              className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Battery → Starter (m)
            </label>
            <input
              type="number"
              step={0.2}
              min={0.5}
              max={6.5}
              value={state.batteryCableLengthM}
              onChange={(e) =>
                setState((p) => ({
                  ...p,
                  batteryCableLengthM: Math.max(0.5, Number(e.target.value) || 1.5),
                }))
              }
              className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Battery Location
            </label>
            <select
              value={state.batteryLocation}
              onChange={(e) => {
                const loc = e.target.value as WiringLoomState['batteryLocation'];
                setState((p) => ({
                  ...p,
                  batteryLocation: loc,
                  batteryCableLengthM: loc === 'boot-rear' ? Math.max(3.2, p.batteryCableLengthM) : Math.min(1.6, p.batteryCableLengthM),
                }));
              }}
              className="w-full px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-md bg-white"
            >
              <option value="engine-bay">Engine Bay</option>
              <option value="boot-rear">Boot / Rear Bulkhead</option>
            </select>
          </div>
          <div className="flex items-end">
            <label className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-md cursor-pointer select-none">
              <input
                type="checkbox"
                checked={state.hasFiaKillSwitch}
                onChange={(e) => setState((p) => ({ ...p, hasFiaKillSwitch: e.target.checked }))}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>FIA 6-Pole Kill Switch</span>
            </label>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">Continuous / Peak Load</div>
          <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
            {result.continuousAmps} A / {result.peakSimultaneousAmps} A
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Intermittent pool: {result.intermittentAmps} A
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">Alternator Headroom</div>
          <div
            className={`text-lg font-mono font-semibold tabular-nums mt-1 ${
              result.alternatorUtilizationPct > 85
                ? 'text-red-600'
                : result.alternatorUtilizationPct > 72
                  ? 'text-amber-600'
                  : 'text-emerald-700'
            }`}
          >
            {result.alternatorUtilizationPct}% used
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Target ≥ {result.recommendedAlternatorA} A unit
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">Main Starter Cable</div>
          <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
            {result.starterCableAwg} ({result.starterCableMm2} mm²)
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            Crank drop: {result.starterVoltageDropV} V ({result.starterVoltageDropPct}%)
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">Battery Sizing</div>
          <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
            ≥ {result.recommendedBatteryCca} CCA
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            AGM / LiFePO4 · {state.starterDrawA} A crank
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-xs text-slate-500">Trunk Bundle &amp; DR-25</div>
          <div className="text-lg font-mono font-semibold text-slate-900 tabular-nums mt-1">
            Ø{result.trunkBundleDiaMm} mm ({result.trunkWireCount} wires)
          </div>
          <div className="text-xs text-blue-700 font-medium mt-0.5 truncate" title={result.recommendedDr25Sleeve}>
            {result.recommendedDr25Sleeve}
          </div>
        </div>
      </div>

      {/* Warnings */}
      {result.warnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 space-y-1.5">
          {result.warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Circuit-by-Circuit Editable PDM / Fusebox Schedule */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Circuit Load Schedule &amp; Auto Wire/Fuse Sizing
            </h3>
            <p className="text-xs text-slate-500">
              Total active power-wire length: <span className="font-mono font-semibold text-slate-800">{result.totalWireLengthM} m</span> · Edit any circuit to live-recalculate AWG, fuse/PDM trip &amp; voltage drop.
            </p>
          </div>
          <button
            type="button"
            onClick={addCircuit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Circuit
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left">
                <th className="py-2 px-3 w-10">On</th>
                <th className="py-2 px-3">Circuit Name</th>
                <th className="py-2 px-2 w-20 text-right">Amps</th>
                <th className="py-2 px-2 w-28">Duty</th>
                <th className="py-2 px-2 w-20 text-right">Run (m)</th>
                <th className="py-2 px-2 w-28">Feed</th>
                <th className="py-2 px-2">Rec. Wire</th>
                <th className="py-2 px-2 text-right">Fuse / PDM</th>
                <th className="py-2 px-2 text-right">Drop</th>
                <th className="py-2 px-2">Channel / Notes</th>
                <th className="py-2 px-2 w-9" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.circuits.map((c) => (
                <tr key={c.id} className={c.enabled ? 'bg-white hover:bg-slate-50/70' : 'bg-slate-50 text-slate-400'}>
                  <td className="py-2 px-3">
                    <input
                      type="checkbox"
                      checked={c.enabled}
                      onChange={(e) => updateCircuit(c.id, { enabled: e.target.checked })}
                      className="rounded border-slate-300 text-blue-600"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="text"
                      value={c.name}
                      onChange={(e) => updateCircuit(c.id, { name: e.target.value })}
                      className="w-full min-w-[165px] px-2 py-1 text-xs border border-slate-200 rounded bg-transparent text-slate-900"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      min={0.5}
                      max={120}
                      step={0.5}
                      value={c.amps}
                      onChange={(e) =>
                        updateCircuit(c.id, { amps: Math.max(0.5, Number(e.target.value) || 1) })
                      }
                      className="w-16 px-1.5 py-1 text-xs font-mono tabular-nums text-right border border-slate-200 rounded bg-white text-slate-900"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <select
                      value={c.duty}
                      onChange={(e) => updateCircuit(c.id, { duty: e.target.value as LoomDutyType })}
                      className="w-full px-1.5 py-1 text-xs border border-slate-200 rounded bg-white text-slate-800"
                    >
                      <option value="continuous">Continuous</option>
                      <option value="intermittent">Intermittent</option>
                    </select>
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      min={0.3}
                      max={10}
                      step={0.1}
                      value={c.runLengthM}
                      onChange={(e) =>
                        updateCircuit(c.id, {
                          runLengthM: Math.max(0.3, Number(e.target.value) || 1),
                        })
                      }
                      className="w-16 px-1.5 py-1 text-xs font-mono tabular-nums text-right border border-slate-200 rounded bg-white text-slate-900"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <select
                      value={c.feedType}
                      onChange={(e) => updateCircuit(c.id, { feedType: e.target.value as LoomFeedType })}
                      className="w-full px-1.5 py-1 text-xs border border-slate-200 rounded bg-white text-slate-800"
                    >
                      <option value="pdm">PDM Out</option>
                      <option value="relay-fuse">Relay + Fuse</option>
                      <option value="direct-fused">Direct Fused</option>
                      <option value="kill-switched">Kill Switched</option>
                    </select>
                  </td>
                  <td className="py-2 px-2 font-mono font-semibold text-blue-700 whitespace-nowrap">
                    {c.recommendedAwg} ({c.recommendedMm2} mm²)
                  </td>
                  <td className="py-2 px-2 font-mono tabular-nums text-right font-semibold text-slate-900 whitespace-nowrap">
                    {c.recommendedFuseA} A
                  </td>
                  <td className="py-2 px-2 font-mono tabular-nums text-right whitespace-nowrap">
                    {c.voltageDropV} V ({c.voltageDropPct}%)
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="text"
                      value={c.channelNote}
                      onChange={(e) => updateCircuit(c.id, { channelNote: e.target.value })}
                      className="w-full min-w-[130px] px-2 py-1 text-xs border border-slate-200 rounded bg-transparent text-slate-700"
                    />
                  </td>
                  <td className="py-2 px-2 text-center">
                    <button
                      type="button"
                      onClick={() => removeCircuit(c.id)}
                      title="Remove circuit"
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom 2-Column Technical Guides: FIA 6-Pole Master Switch Schematic + Deutsch Connector Reference */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* FIA 6-Pole Master Kill Switch Schematic */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              FIA / MSUK 6-Pole Master Kill-Switch Wiring Schematic
            </h3>
            <span className="text-xs font-mono text-slate-500">Art. 253.13</span>
          </div>
          <svg
            viewBox="0 0 560 215"
            className="w-full h-auto bg-slate-50 border border-slate-200 rounded-md"
            role="img"
            aria-label="FIA 6-pole master battery cutoff switch wiring diagram with 3 ohm alternator dump resistor"
          >
            {/* Battery */}
            <rect x="16" y="28" width="84" height="54" rx="4" fill="#fff" stroke="#0f172a" strokeWidth="1.5" />
            <text x="58" y="51" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">BATTERY</text>
            <text x="58" y="67" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#475569">12V + / GND</text>

            {/* Main Switch Body */}
            <rect x="172" y="18" width="160" height="176" rx="6" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="1.6" />
            <text x="252" y="36" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1e3a8a">FIA 6-POLE MASTER</text>

            {/* Contacts 1-2 */}
            <circle cx="204" cy="64" r="6" fill="#dc2626" />
            <circle cx="300" cy="64" r="6" fill="#dc2626" />
            <line x1="210" y1="64" x2="294" y2="54" stroke="#dc2626" strokeWidth="2.4" />
            <text x="252" y="79" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#991b1b">MAIN B+ (1 – 2 · NO)</text>

            {/* Contacts W1-W2 */}
            <circle cx="204" cy="112" r="5" fill="#1d4ed8" />
            <circle cx="300" cy="112" r="5" fill="#1d4ed8" />
            <line x1="209" y1="112" x2="295" y2="104" stroke="#1d4ed8" strokeWidth="1.8" />
            <text x="252" y="127" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#1e40af">IGN / ECU CUT (W1 – W2 · NO)</text>

            {/* Contacts Z1-Z2 */}
            <circle cx="204" cy="160" r="5" fill="#d97706" />
            <circle cx="300" cy="160" r="5" fill="#d97706" />
            <line x1="209" y1="160" x2="295" y2="160" stroke="#d97706" strokeWidth="1.8" strokeDasharray="4 2" />
            <text x="252" y="176" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#92400e">ALT DUMP (Z1 – Z2 · NC)</text>

            {/* Wiring Lines */}
            <line x1="100" y1="54" x2="198" y2="64" stroke="#dc2626" strokeWidth="3.2" />
            <line x1="306" y1="64" x2="412" y2="64" stroke="#dc2626" strokeWidth="3.2" />
            <rect x="412" y="42" width="132" height="44" rx="4" fill="#fff" stroke="#0f172a" strokeWidth="1.4" />
            <text x="478" y="61" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">STARTER / ALT B+</text>
            <text x="478" y="75" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#475569">&amp; PDM MAIN BUS</text>

            {/* IGN line */}
            <line x1="100" y1="112" x2="199" y2="112" stroke="#1d4ed8" strokeWidth="1.8" />
            <text x="58" y="115" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#1e40af">IGN SWITCH</text>
            <line x1="305" y1="112" x2="412" y2="112" stroke="#1d4ed8" strokeWidth="1.8" />
            <rect x="412" y="96" width="132" height="32" rx="4" fill="#fff" stroke="#1d4ed8" strokeWidth="1.3" />
            <text x="478" y="116" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#1e3a8a">COIL / ECU RUN</text>

            {/* Z1 jumper from terminal 2 & Z2 to Resistor */}
            <path d="M 358 64 L 358 142 L 204 142 L 204 155" fill="none" stroke="#d97706" strokeWidth="1.8" />
            <line x1="305" y1="160" x2="412" y2="160" stroke="#d97706" strokeWidth="2" />
            <rect x="412" y="144" width="132" height="34" rx="4" fill="#fef3c7" stroke="#b45309" strokeWidth="1.4" />
            <text x="478" y="159" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#92400e">3 Ω · 11 W RESISTOR</text>
            <text x="478" y="172" textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#92400e">→ CHASSIS GROUND</text>
          </svg>
          <p className="text-xs text-slate-600 leading-relaxed">
            When the switch is pulled OFF, <strong>1–2</strong> isolates the battery, <strong>W1–W2</strong> cuts ECU/coil ignition feed so the engine cannot run on alternator output, and <strong>Z1–Z2</strong> closes across the 3 Ω resistor to safely sink spinning alternator energy to ground.
          </p>
        </div>

        {/* Deutsch & Autosport Connector Sizing Guide */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-blue-600" />
              Deutsch &amp; Motorsport Connector Contact Reference
            </h3>
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <BatteryCharging className="w-3.5 h-3.5 text-emerald-600" />
              TE / Raychem Standard
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-left">
                  <th className="py-2 px-2.5">Series</th>
                  <th className="py-2 px-2">Max / Pin</th>
                  <th className="py-2 px-2">Wire Range</th>
                  <th className="py-2 px-2">Crimp Tool</th>
                  <th className="py-2 px-2">Best Use</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {DEUTSCH_CONNECTOR_REF.map((row) => (
                  <tr key={row.series} className="hover:bg-slate-50/70">
                    <td className="py-2 px-2.5 font-semibold text-slate-900 whitespace-nowrap">
                      {row.series}
                    </td>
                    <td className="py-2 px-2 font-mono font-semibold text-blue-700 whitespace-nowrap">
                      {row.pinCurrentA}
                    </td>
                    <td className="py-2 px-2 font-mono text-slate-700 whitespace-nowrap">
                      {row.wireRange}
                    </td>
                    <td className="py-2 px-2 text-slate-600 whitespace-nowrap">{row.crimpTool}</td>
                    <td className="py-2 px-2 text-slate-600">{row.typicalUse}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="text-xs text-slate-500 pt-1">
            Star-ground rule: tie ECU sensor 0 V returns exclusively to the ECU sensor-ground pin; tie ECU power ground, coils, and wideband heater to a clean cylinder-head stud (separate from starter return).
          </div>
        </div>
      </div>
    </div>
  );
};
