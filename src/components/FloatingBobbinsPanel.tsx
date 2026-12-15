import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Disc,
  Download,
  Flame,
  Info,
  Maximize2,
  Printer,
  Ruler,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  Wrench,
  Zap,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import {
  BOBBIN_HARDWARE_CATALOG,
  calculateFloatingBobbinSpecs,
  FloatingBobbinInput,
} from '../utils/raceRallyExtendedMath2';
import { exportFloatingBobbinDXF } from '../utils/engineeringRefExporters2';
import { exportFloatingBobbinPDF } from '../utils/refPdfExporters';

export const FloatingBobbinsPanel: React.FC<{
  unit: UnitSystem;
  input: FloatingBobbinInput;
  onChange: (next: FloatingBobbinInput) => void;
  onNavigateToBells?: () => void;
  onNavigateToAdapters?: () => void;
}> = ({ unit, input, onChange, onNavigateToBells, onNavigateToAdapters }) => {
  const [brandFilter, setBrandFilter] = useState<string>('All');
  const result = useMemo(() => calculateFloatingBobbinSpecs(input), [input]);

  const filteredBobbins = useMemo(() => {
    if (brandFilter === 'All') return BOBBIN_HARDWARE_CATALOG;
    return BOBBIN_HARDWARE_CATALOG.filter((b) => b.brand === brandFilter);
  }, [brandFilter]);

  const handleExportDXF = () => {
    exportFloatingBobbinDXF(input, result, unit);
  };

  const applyPreset = (presetId: string) => {
    const p = BOBBIN_HARDWARE_CATALOG.find((x) => x.id === presetId);
    if (!p) return;
    onChange({
      ...input,
      presetId,
      rotorTabThicknessMm: p.standardRotorFlangeThickMm,
      bellTabThicknessMm: p.standardBellFlangeThickMm,
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Motorsport Brake Sub-Navigation Tab Bar */}
      <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg p-2.5">
        <div className="flex items-center gap-1.5 sm:gap-2">
          {onNavigateToBells && (
            <button
              type="button"
              onClick={onNavigateToBells}
              className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer transition-colors"
            >
              Ref 22 · Billet Bells &amp; Packaging
            </button>
          )}
          <span className="px-2.5 py-1 text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded">
            Ref 23 · Floating Bobbin Drive Specs
          </span>
          {onNavigateToAdapters && (
            <button
              type="button"
              onClick={onNavigateToAdapters}
              className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer transition-colors"
            >
              Ref 24 · Radial Caliper Adapters
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => exportFloatingBobbinPDF(input, result, unit, '1to1')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors cursor-pointer"
            title="Export exact 1:1 actual-size printable PDF floating bobbin & tab slot template"
          >
            <Printer className="w-3.5 h-3.5 text-slate-700" />
            <span>1:1 PDF</span>
          </button>
          <button
            type="button"
            onClick={() => exportFloatingBobbinPDF(input, result, unit, 'fit-page')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors cursor-pointer"
            title="Export scaled Fit-to-Page single-sheet PDF floating bobbin drawing"
          >
            <Maximize2 className="w-3.5 h-3.5 text-amber-600" />
            <span>Fit PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportDXF}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-sm transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export Bobbin DXF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Bobbin Presets & Geometry Inputs */}
        <aside className="lg:col-span-4 xl:col-span-4 space-y-4">
          {/* Hardware Catalog Presets */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Motorsport Bobbin Standards
              </h2>
              <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                Ref 23 · Bobbin Drive
              </span>
            </div>

            <div className="flex flex-wrap gap-1 pt-0.5">
              {['All', 'AP Racing', 'Brembo', 'Alcon', 'Wilwood'].map((brand) => (
                <button
                  key={brand}
                  type="button"
                  onClick={() => setBrandFilter(brand)}
                  className={`px-2 py-0.5 text-[10.5px] font-semibold rounded border cursor-pointer transition-colors ${
                    brandFilter === brand
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {brand}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {filteredBobbins.map((b) => {
                const badgeCls =
                  b.brand === 'AP Racing'
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : b.brand === 'Brembo'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : b.brand === 'Alcon'
                        ? 'bg-cyan-50 text-cyan-800 border-cyan-200'
                        : 'bg-slate-100 text-slate-700 border-slate-300';
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => applyPreset(b.id)}
                    className={`text-left p-2 rounded border text-xs cursor-pointer transition-colors ${
                      input.presetId === b.id
                        ? 'border-blue-500 bg-blue-50/70 text-blue-900'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex justify-between items-center gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded border shrink-0 ${badgeCls}`}>
                          {b.brand}
                        </span>
                        <span className="font-semibold truncate">{b.name}</span>
                      </div>
                      <span className="text-[10px] font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200 shrink-0">
                        Ø{b.bobbinDiaMm}mm
                      </span>
                    </div>
                    <div className="text-[10.5px] text-slate-500 mt-0.5">
                      {b.boltSize} Bolt · Flange Ø{b.bobbinFlangeDiaMm}mm · {b.recommendedTorqueNm} Nm
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1. Rotor & Bell Mounting Geometry */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              1. Disc Ring &amp; Bell Geometry
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-medium text-slate-500">Rotor OD ({unit})</label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.1' : '1'}
                  value={unit === 'in' ? Number((input.rotorDiaMm / 25.4).toFixed(2)) : input.rotorDiaMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, rotorDiaMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-medium text-slate-500">Rotor Bolt PCD ({unit})</label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.05' : '1'}
                  value={unit === 'in' ? Number((input.rotorMountPcdMm / 25.4).toFixed(3)) : input.rotorMountPcdMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, rotorMountPcdMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-medium text-slate-500">Drive Bobbins</label>
                <select
                  value={input.numBobbins}
                  onChange={(e) => onChange({ ...input, numBobbins: parseInt(e.target.value, 10) || 10 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                >
                  <option value={8}>8 Bobbins</option>
                  <option value={10}>10 Bobbins</option>
                  <option value={12}>12 Bobbins</option>
                  <option value={14}>14 Bobbins</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-medium text-slate-500">Rotor Tab T ({unit})</label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.01' : '0.1'}
                  value={unit === 'in' ? Number((input.rotorTabThicknessMm / 25.4).toFixed(3)) : input.rotorTabThicknessMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, rotorTabThicknessMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-medium text-slate-500">Bell Tab T ({unit})</label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.01' : '0.1'}
                  value={unit === 'in' ? Number((input.bellTabThicknessMm / 25.4).toFixed(3)) : input.bellTabThicknessMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, bellTabThicknessMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>
            </div>
          </div>

          {/* 2. Thermal Conditions & Braking Load */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              2. Thermal Expansion &amp; Torque Load
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-medium text-slate-500">Peak Disc Temp (°C)</label>
                <input
                  type="number"
                  step="25"
                  value={input.peakOperatingTempC}
                  onChange={(e) => onChange({ ...input, peakOperatingTempC: parseFloat(e.target.value) || 600 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-medium text-slate-500">Corner Torque (N·m)</label>
                <input
                  type="number"
                  step="100"
                  value={input.peakBrakingTorqueNm}
                  onChange={(e) => onChange({ ...input, peakBrakingTorqueNm: parseFloat(e.target.value) || 2600 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-medium text-slate-500">Float Mechanism</label>
                <select
                  value={input.floatType}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      floatType: e.target.value as typeof input.floatType,
                    })
                  }
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                >
                  <option value="anti-rattle-spring">Spring Preload (Road/Track)</option>
                  <option value="full-race-float">Full Race Float (Sprint/GT)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-medium text-slate-500">Bell Billet Alloy</label>
                <select
                  value={input.bellMaterial}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      bellMaterial: e.target.value as typeof input.bellMaterial,
                    })
                  }
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                >
                  <option value="alu-7075-t6">Billet 7075-T6 (Yield 505 MPa)</option>
                  <option value="alu-6061-t6">Billet 6061-T6 (Yield 276 MPa)</option>
                </select>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Column: KPIs, Diagrams & Machining Specifications */}
        <div className="lg:col-span-8 xl:col-span-8 space-y-4">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
            <div>
              <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
                Thermal Radial Growth
              </div>
              <div className="text-base sm:text-lg font-bold text-blue-700 mt-0.5 font-mono">
                +{result.thermalRadialExpansionMm.toFixed(2)} mm
              </div>
              <div className="text-[11px] text-slate-600">
                At {input.peakOperatingTempC}°C (ΔT {result.deltaTemperatureC}°C)
              </div>
            </div>

            <div>
              <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
                CNC Slot Length
              </div>
              <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
                {result.recommendedRadialSlotLengthMm.toFixed(2)} mm
              </div>
              <div className="text-[11px] text-slate-600">
                Travel cushion: {result.rotorSlotClearanceMm.toFixed(2)} mm
              </div>
            </div>

            <div>
              <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
                Force Per Bobbin
              </div>
              <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
                {result.forcePerBobbinN} N
              </div>
              <div className="text-[11px] text-slate-600">
                Total F_tang: {result.totalTangentialForceN} N
              </div>
            </div>

            <div>
              <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
                Bearing FoS (Bell)
              </div>
              <div
                className={`text-base sm:text-lg font-bold mt-0.5 font-mono ${
                  result.bearingSafetyFactor < 2.0 ? 'text-amber-600' : 'text-emerald-700'
                }`}
              >
                {result.bearingSafetyFactor.toFixed(2)}×
              </div>
              <div className="text-[11px] text-slate-600">
                Stress: {result.bellTabBearingStressMpa} MPa
              </div>
            </div>
          </div>

          {/* Notes Callout */}
          {result.notes.length > 0 && (
            <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                <Info className="w-4 h-4 text-blue-600 shrink-0" />
                Motorsport Assembly &amp; Thermal Float Notes:
              </div>
              {result.notes.map((n, idx) => (
                <p key={idx} className="text-xs text-blue-800 ml-5">
                  • {n}
                </p>
              ))}
            </div>
          )}

          {/* Interactive SVG Diagram: Tab Slot & Bobbin Assembly Cutaway */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Floating Bobbin Drive &amp; Tab Slot CNC Cutaway
              </span>
              <div className="flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 text-slate-400 font-semibold">
                  <span className="w-2.5 h-2.5 bg-slate-600 rounded-xs" /> Rotor Tab (Slot)
                </span>
                <span className="inline-flex items-center gap-1 text-blue-600 font-semibold">
                  <span className="w-2.5 h-2.5 bg-blue-500 rounded-xs" /> Bell Tab (Reamed)
                </span>
                <span className="inline-flex items-center gap-1 text-yellow-500 font-semibold">
                  <span className="w-2.5 h-2.5 bg-yellow-400 rounded-xs" /> Bobbin &amp; Bolt
                </span>
              </div>
            </div>

            <div className="w-full flex items-center justify-center p-3 bg-slate-900 border border-slate-800 rounded">
              <svg viewBox="0 0 540 230" className="w-full h-56">
                {/* 1. Left View: Rotor Tab Radial Slot Face View */}
                <g transform="translate(10, 10)">
                  <rect x="20" y="20" width="130" height="170" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="2" />
                  <text x="85" y="42" textAnchor="middle" className="text-[10px] fill-slate-300 font-bold font-mono">
                    ROTOR TAB SLIDER
                  </text>

                  {/* Elongated Radial Slot */}
                  {(() => {
                    const slotW = 34;
                    const slotH = 74;
                    const r = slotW / 2;
                    return (
                      <>
                        <path
                          d={`M ${85 - r} 75
                              A ${r} ${r} 0 0 1 ${85 + r} 75
                              L ${85 + r} ${75 + slotH - slotW}
                              A ${r} ${r} 0 0 1 ${85 - r} ${75 + slotH - slotW}
                              Z`}
                          fill="#0f172a"
                          stroke="#38bdf8"
                          strokeWidth="2.5"
                        />
                        {/* Bobbin Position Cold (bottom) */}
                        <circle cx="85" cy={75 + slotH - slotW} r={r - 1} fill="rgba(250, 204, 21, 0.4)" stroke="#facc15" strokeWidth="2" />
                        <text x="85" y={75 + slotH - slotW + 3} textAnchor="middle" className="text-[8px] fill-yellow-300 font-mono">
                          COLD
                        </text>

                        {/* Bobbin Position Hot (expanded outward) */}
                        <circle cx="85" cy={75} r={r - 1} fill="none" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="3 2" />
                        <text x="85" y="78" textAnchor="middle" className="text-[8px] fill-red-400 font-mono">
                          HOT
                        </text>

                        {/* Thermal Expansion Arrow */}
                        <line x1="85" y1={75 + slotH - slotW - 14} x2="85" y2="92" stroke="#ef4444" strokeWidth="2" />
                        <polygon points="85,86 81,94 89,94" fill="#ef4444" />
                        <text x="122" y="98" className="text-[9px] fill-red-400 font-mono font-bold">
                          +{result.thermalRadialExpansionMm}mm ΔR
                        </text>
                      </>
                    );
                  })()}

                  <text x="85" y="178" textAnchor="middle" className="text-[8.5px] fill-slate-400 font-mono">
                    L: {result.recommendedRadialSlotLengthMm}mm × W: {result.preset.bobbinDiaMm}mm
                  </text>
                </g>

                {/* 2. Right View: Assembled Bobbin Cross-Section */}
                <g transform="translate(190, 10)">
                  <text x="160" y="24" textAnchor="middle" className="text-[10px] fill-slate-300 font-bold font-mono">
                    BOBBIN ASSEMBLY CROSS-SECTION (AXIAL FLOAT)
                  </text>

                  {/* Rotor Tab (Dark Slate) */}
                  <rect x="70" y="55" width="85" height="42" fill="#334155" stroke="#64748b" strokeWidth="2" />
                  <text x="112" y="80" textAnchor="middle" className="text-[9px] fill-slate-300 font-mono font-bold">
                    ROTOR TAB
                  </text>

                  {/* Bell Tab (Blue) */}
                  <rect x="165" y="55" width="85" height="42" fill="rgba(59, 130, 246, 0.45)" stroke="#3b82f6" strokeWidth="2" />
                  <text x="207" y="80" textAnchor="middle" className="text-[9px] fill-blue-200 font-mono font-bold">
                    BELL TAB
                  </text>

                  {/* Bobbin Drive Bushing (Silver / Amber) */}
                  {/* Bobbin Head Flange */}
                  <rect x="52" y="44" width="18" height="64" rx="2" fill="#e2e8f0" stroke="#facc15" strokeWidth="2" />
                  {/* Bobbin Body Shank passing through Rotor & Bell tabs */}
                  <rect x="70" y="50" width="180" height="52" fill="#cbd5e1" stroke="#facc15" strokeWidth="2" />
                  {/* Jet Nut on Back */}
                  <polygon points="250,58 268,64 268,88 250,94" fill="#94a3b8" stroke="#facc15" strokeWidth="2" />

                  {/* Bolt Through Center */}
                  <rect x="42" y="70" width="235" height="12" fill="#475569" stroke="#f8fafc" strokeWidth="1" />

                  {/* Anti-Rattle Wave / Belleville Spring (Green) */}
                  {input.floatType === 'anti-rattle-spring' && (
                    <>
                      <path d="M 68 55 Q 70 76 68 97" stroke="#22c55e" strokeWidth="4" fill="none" />
                      <text x="40" y="125" className="text-[8.5px] fill-emerald-400 font-mono">
                        Belleville Spring (80N)
                      </text>
                    </>
                  )}

                  {/* Axial Float Dimension Callout */}
                  <line x1="155" y1="120" x2="165" y2="120" stroke="#38bdf8" strokeWidth="2" />
                  <text x="160" y="136" textAnchor="middle" className="text-[9px] fill-sky-300 font-mono font-bold">
                    Float: {result.axialFloatMm}mm
                  </text>

                  {/* Fastener torque callout */}
                  <text x="160" y="175" textAnchor="middle" className="text-[9.5px] fill-yellow-400 font-mono font-bold">
                    Fastener: {result.recommendedHardware}
                  </text>
                  <text x="160" y="190" textAnchor="middle" className="text-[8.5px] fill-slate-400 font-mono">
                    Tightening Torque: {result.recommendedTorqueNm} N·m ({Math.round(result.recommendedTorqueNm * 0.7375)} lb-ft)
                  </text>
                </g>
              </svg>
            </div>
          </div>

          {/* CNC Machining & Tolerance Specifications Table */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              CNC Machine Shop Tolerance Schedule &amp; Fastener Specs
            </span>

            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600 font-sans font-semibold">
                  <th className="py-1.5 px-3">Feature</th>
                  <th className="py-1.5 px-3">Dimension</th>
                  <th className="py-1.5 px-3">Machining Tolerance &amp; Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-1.5 px-3 font-sans text-slate-600">Rotor Tab Slot Width</td>
                  <td className="py-1.5 px-3 font-bold text-slate-900">{result.preset.bobbinDiaMm} mm</td>
                  <td className="py-1.5 px-3 font-sans text-slate-600">{result.slotWidthToleranceMm}</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 font-sans text-slate-600">Rotor Tab Slot Length</td>
                  <td className="py-1.5 px-3 font-bold text-blue-800">{result.recommendedRadialSlotLengthMm} mm</td>
                  <td className="py-1.5 px-3 font-sans text-slate-600">{result.slotLengthToleranceMm} (Radial expansion corridor)</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 font-sans text-slate-600">Bell Tab Reamed Hole</td>
                  <td className="py-1.5 px-3 font-bold text-slate-900">Ø{result.bellHoleDiaMm} mm</td>
                  <td className="py-1.5 px-3 font-sans text-slate-600">H7 location fit ream in CNC Billet {input.bellMaterial === 'alu-7075-t6' ? '7075-T6' : '6061-T6'}</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 font-sans text-slate-600">Axial Float Gap</td>
                  <td className="py-1.5 px-3 font-bold text-emerald-700">{result.axialFloatMm} mm</td>
                  <td className="py-1.5 px-3 font-sans text-slate-600">
                    {input.floatType === 'anti-rattle-spring'
                      ? 'Preloaded by curved stainless Belleville washer'
                      : 'Free zero-drag float for circuit racing'}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 font-sans text-slate-600">Retention Fasteners</td>
                  <td className="py-1.5 px-3 font-bold text-slate-900">{result.recommendedTorqueNm} N·m</td>
                  <td className="py-1.5 px-3 font-sans text-slate-600">{result.recommendedHardware}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
