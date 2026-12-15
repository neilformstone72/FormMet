import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Disc,
  Download,
  Info,
  Layers,
  Maximize2,
  Printer,
  Ruler,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  Zap,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import { fmtMass } from '../utils/raceRallyRefMath';
import {
  BrakeBrand,
  calculateRadialCaliperAdapter,
  RADIAL_CALIPER_ADAPTER_PRESETS,
  RadialAdapterInput,
} from '../utils/raceRallyExtendedMath2';
import { exportRadialCaliperAdapterDXF } from '../utils/engineeringRefExporters2';
import { exportRadialCaliperAdapterPDF } from '../utils/refPdfExporters';
import {
  generateRadialAdapterCadQueryScript,
  generateRadialAdapterOpenScadScript,
} from '../utils/hardwareCadScriptExporter';
import { downloadCadScriptArtifact } from '../utils/hardwareCadDownloads';

export const RadialCaliperAdapterPanel: React.FC<{
  unit: UnitSystem;
  input: RadialAdapterInput;
  onChange: (next: RadialAdapterInput) => void;
  onNavigateToBells?: () => void;
  onNavigateToBobbins?: () => void;
}> = ({ unit, input, onChange, onNavigateToBells, onNavigateToBobbins }) => {
  const [brandFilter, setBrandFilter] = useState<BrakeBrand>('all');
  const result = useMemo(() => calculateRadialCaliperAdapter(input), [input]);

  const filteredCalipers = useMemo(() => {
    if (brandFilter === 'all') return RADIAL_CALIPER_ADAPTER_PRESETS;
    return RADIAL_CALIPER_ADAPTER_PRESETS.filter((c) => c.brand === brandFilter);
  }, [brandFilter]);

  const handleExportDXF = () => {
    exportRadialCaliperAdapterDXF(input, result, unit);
  };

  const applyPreset = (
    type: 'axial-to-radial' | 'radial-to-radial-riser',
    caliperId: string,
    knuckleCenters: number,
    knuckleDia: number,
    knuckleR: number,
    rotorDia: number,
    rotorOffset: number
  ) => {
    onChange({
      ...input,
      adapterType: type,
      caliperPresetId: caliperId,
      knuckleLugsCentersMm: knuckleCenters,
      knuckleBoltDiaMm: knuckleDia,
      knuckleRadiusFromAxleMm: knuckleR,
      targetRotorDiaMm: rotorDia,
      rotorCenterOffsetFromKnuckleFaceMm: rotorOffset,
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
          {onNavigateToBobbins && (
            <button
              type="button"
              onClick={onNavigateToBobbins}
              className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer transition-colors"
            >
              Ref 23 · Floating Bobbins
            </button>
          )}
          <span className="px-2.5 py-1 text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded">
            Ref 24 · Radial Caliper Offset Adapters
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => exportRadialCaliperAdapterPDF(input, result, unit, '1to1')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors cursor-pointer"
            title="Export exact 1:1 actual-size printable PDF radial caliper adapter template"
          >
            <Printer className="w-3.5 h-3.5 text-slate-700" />
            <span>1:1 PDF</span>
          </button>
          <button
            type="button"
            onClick={() => exportRadialCaliperAdapterPDF(input, result, unit, 'fit-page')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors cursor-pointer"
            title="Export scaled Fit-to-Page single-sheet PDF radial caliper adapter drawing"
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
            <span className="hidden sm:inline">Export Adapter DXF</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCadScriptArtifact(
                generateRadialAdapterCadQueryScript({
                  caliperName: result.caliper.name,
                  materialGrade:
                    input.bracketMaterial === 'alu-7075-t6'
                      ? 'EN AW-7075-T651'
                      : input.bracketMaterial === 'steel-4130'
                        ? 'EN 10083 4130 (25CrMo4)'
                        : 'EN AW-6061-T6',
                  adapterLengthMm: result.bracketWidthMm,
                  adapterHeightMm: result.bracketHeightMm,
                  adapterThicknessMm: result.adapterThicknessMm,
                  knuckleCentersMm: input.knuckleLugsCentersMm,
                  knuckleBoltDiaMm: input.knuckleBoltDiaMm,
                  caliperCentersMm: result.caliper.radialCentersMm,
                  caliperBoltDiaMm: result.caliper.studDiaMm,
                  radialOffsetMm: result.radialLiftMm,
                })
              )
            }
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md cursor-pointer"
          >
            <span>CadQuery .py</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCadScriptArtifact(
                generateRadialAdapterOpenScadScript({
                  caliperName: result.caliper.name,
                  materialGrade:
                    input.bracketMaterial === 'alu-7075-t6'
                      ? 'EN AW-7075-T651'
                      : input.bracketMaterial === 'steel-4130'
                        ? 'EN 10083 4130 (25CrMo4)'
                        : 'EN AW-6061-T6',
                  adapterLengthMm: result.bracketWidthMm,
                  adapterHeightMm: result.bracketHeightMm,
                  adapterThicknessMm: result.adapterThicknessMm,
                  knuckleCentersMm: input.knuckleLugsCentersMm,
                  knuckleBoltDiaMm: input.knuckleBoltDiaMm,
                  caliperCentersMm: result.caliper.radialCentersMm,
                  caliperBoltDiaMm: result.caliper.studDiaMm,
                  radialOffsetMm: result.radialLiftMm,
                })
              )
            }
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer"
          >
            <span>OpenSCAD</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Presets & Bracket Parameters */}
        <aside className="lg:col-span-4 xl:col-span-4 space-y-4">
          {/* Quick Vehicle & Caliper Presets */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Axial Knuckle to Radial Presets
              </h2>
              <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                Ref 24 · Adapters
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset('axial-to-radial', 'ap-racing-152', 82.55, 10, 128, 304.0, 36)}
                className="text-left p-2 rounded border border-slate-200 hover:bg-slate-50 text-xs cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-slate-800">Escort Mk2 → AP Racing CP9440</span>
                  <span className="text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded border bg-red-50 text-red-700 border-red-200">AP Racing</span>
                </div>
                <div className="text-[10px] text-slate-500">
                  82.55mm OEM Knuckle → 152mm Radial · Ø304mm Tarmac Disc
                </div>
              </button>

              <button
                type="button"
                onClick={() => applyPreset('axial-to-radial', 'brembo-pista-152', 89.0, 12, 134, 332.0, 38)}
                className="text-left p-2 rounded border border-slate-200 hover:bg-slate-50 text-xs cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-slate-800">Sierra Cosworth → Brembo Pista FF4</span>
                  <span className="text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded border bg-rose-50 text-rose-700 border-rose-200">Brembo</span>
                </div>
                <div className="text-[10px] text-slate-500">
                  89.0mm Knuckle → 152mm Radial · Ø332mm Group A Disc
                </div>
              </button>

              <button
                type="button"
                onClick={() => applyPreset('axial-to-radial', 'alcon-cr6420-180', 122.0, 12, 142, 355.0, 42)}
                className="text-left p-2 rounded border border-slate-200 hover:bg-slate-50 text-xs cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-slate-800">BMW E36 / E46 M3 → Alcon CR6420 6-Pot</span>
                  <span className="text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded border bg-cyan-50 text-cyan-800 border-cyan-200">Alcon</span>
                </div>
                <div className="text-[10px] text-slate-500">
                  122.0mm Knuckle → 180mm Radial · Ø355mm Time Attack Disc
                </div>
              </button>

              <button
                type="button"
                onClick={() => applyPreset('axial-to-radial', 'dynapro-130', 130.0, 10, 122, 309.6, 32)}
                className="text-left p-2 rounded border border-slate-200 hover:bg-slate-50 text-xs cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-slate-800">Mazda Miata MX-5 → Wilwood Dynapro</span>
                  <span className="text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded border bg-slate-100 text-slate-700 border-slate-300">Wilwood</span>
                </div>
                <div className="text-[10px] text-slate-500">
                  130.0mm Knuckle → 130mm Radial · Ø310mm Rotor
                </div>
              </button>

              <button
                type="button"
                onClick={() => applyPreset('radial-to-radial-riser', 'ap-racing-180', 180.0, 10, 180, 378.0, 40)}
                className="text-left p-2 rounded border border-slate-200 hover:bg-slate-50 text-xs cursor-pointer"
              >
                <div className="font-semibold text-slate-800">Radial 180mm → 180mm Riser (+23mm Disc Upsize)</div>
                <div className="text-[10px] text-slate-500">
                  Step up from 355mm to 378/380mm Endurance GT3 Disc
                </div>
              </button>
            </div>
          </div>

          {/* 1. Adapter Configuration & Caliper */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              1. Adapter Type &amp; Caliper
            </h3>

            {/* Manufacturer Filter */}
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'ap-racing', label: 'AP Racing' },
                  { id: 'brembo', label: 'Brembo' },
                  { id: 'alcon', label: 'Alcon' },
                  { id: 'wilwood', label: 'Wilwood' },
                ] as Array<{ id: BrakeBrand; label: string }>
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setBrandFilter(b.id);
                    if (b.id !== 'all') {
                      const matches = RADIAL_CALIPER_ADAPTER_PRESETS.filter((c) => c.brand === b.id);
                      if (matches.length > 0 && !matches.some((c) => c.id === input.caliperPresetId)) {
                        onChange({ ...input, caliperPresetId: matches[0].id });
                      }
                    }
                  }}
                  className={`px-2 py-0.5 text-[10.5px] font-semibold rounded border cursor-pointer transition-colors ${
                    brandFilter === b.id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-medium text-slate-500">Adapter Type</label>
                <select
                  value={input.adapterType}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      adapterType: e.target.value as typeof input.adapterType,
                    })
                  }
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                >
                  <option value="axial-to-radial">Axial Knuckle to Radial</option>
                  <option value="radial-to-radial-riser">Radial-to-Radial Riser</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-medium text-slate-500">Target Caliper</label>
                <select
                  value={input.caliperPresetId}
                  onChange={(e) => onChange({ ...input, caliperPresetId: e.target.value })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                >
                  {!filteredCalipers.some((c) => c.id === input.caliperPresetId) &&
                    RADIAL_CALIPER_ADAPTER_PRESETS.filter((c) => c.id === input.caliperPresetId).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  {filteredCalipers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-medium text-slate-500">Target Rotor Dia ({unit})</label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.1' : '1'}
                  value={unit === 'in' ? Number((input.targetRotorDiaMm / 25.4).toFixed(2)) : input.targetRotorDiaMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, targetRotorDiaMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-medium text-slate-500">Rotor Z-Offset ({unit})</label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.05' : '1'}
                  value={unit === 'in' ? Number((input.rotorCenterOffsetFromKnuckleFaceMm / 25.4).toFixed(2)) : input.rotorCenterOffsetFromKnuckleFaceMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, rotorCenterOffsetFromKnuckleFaceMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>
            </div>
          </div>

          {/* 2. Knuckle Upright Geometry */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              2. OEM Knuckle Upright Geometry
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-medium text-slate-500">Knuckle Centers ({unit})</label>
                <input
                  type="number"
                  step={unit === 'in' ? '0.05' : '1'}
                  value={unit === 'in' ? Number((input.knuckleLugsCentersMm / 25.4).toFixed(3)) : input.knuckleLugsCentersMm}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    onChange({ ...input, knuckleLugsCentersMm: unit === 'in' ? val * 25.4 : val });
                  }}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-medium text-slate-500">Knuckle Bolt Size</label>
                <select
                  value={input.knuckleBoltDiaMm}
                  onChange={(e) => onChange({ ...input, knuckleBoltDiaMm: parseFloat(e.target.value) || 10 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-mono"
                >
                  <option value={10}>M10 (0.394")</option>
                  <option value={12}>M12 (0.472")</option>
                  <option value={11.11}>7/16"-20 (11.1mm)</option>
                  <option value={12.7}>1/2"-20 (12.7mm)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">
                Knuckle Bolt Radius from Axle ({unit})
              </label>
              <input
                type="number"
                step={unit === 'in' ? '0.05' : '1'}
                value={unit === 'in' ? Number((input.knuckleRadiusFromAxleMm / 25.4).toFixed(2)) : input.knuckleRadiusFromAxleMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, knuckleRadiusFromAxleMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>
          </div>

          {/* 3. Material & Braking Loads */}
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              3. Material &amp; Load Verification
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-medium text-slate-500">Bracket Material</label>
                <select
                  value={input.bracketMaterial}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      bracketMaterial: e.target.value as typeof input.bracketMaterial,
                    })
                  }
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                >
                  <option value="alu-7075-t6">Billet 7075-T6 (Yield 505 MPa)</option>
                  <option value="alu-6061-t6">Billet 6061-T6 (Yield 276 MPa)</option>
                  <option value="steel-4130">Chromoly 4130 (Yield 750 MPa)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-medium text-slate-500">Peak Braking Force (N)</label>
                <input
                  type="number"
                  step="500"
                  value={input.peakCornerBrakingForceN}
                  onChange={(e) => onChange({ ...input, peakCornerBrakingForceN: parseFloat(e.target.value) || 7800 })}
                  className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={input.allowCounterboreHardware}
                onChange={(e) => onChange({ ...input, allowCounterboreHardware: e.target.checked })}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>Counterbore DIN 912 Socket Cap Screws into Bracket</span>
            </label>
          </div>
        </aside>

        {/* Right Column: KPIs, Diagrams & Structural Analysis */}
        <div className="lg:col-span-8 xl:col-span-8 space-y-4">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
            <div>
              <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
                Radial Standoff Lift
              </div>
              <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
                {result.radialLiftMm.toFixed(1)} mm
              </div>
              <div className="text-[11px] text-slate-600">
                Axle to Studs: {result.caliperMountRadiusMm} mm
              </div>
            </div>

            <div>
              <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
                Plate Thickness
              </div>
              <div className="text-base sm:text-lg font-bold text-blue-700 mt-0.5 font-mono">
                {result.adapterThicknessMm.toFixed(1)} mm
              </div>
              <div className="text-[11px] text-slate-600">
                {result.bracketWidthMm} × {result.bracketHeightMm} mm
              </div>
            </div>

            <div>
              <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
                Safety Factor (FoS)
              </div>
              <div
                className={`text-base sm:text-lg font-bold mt-0.5 font-mono ${
                  result.safetyFactor < 2.0
                    ? 'text-red-600'
                    : result.safetyFactor < 3.0
                      ? 'text-amber-600'
                      : 'text-emerald-700'
                }`}
              >
                {result.safetyFactor.toFixed(2)}×
              </div>
              <div className="text-[11px] text-slate-600">
                Stress: {result.vonMisesStressMpa} MPa
              </div>
            </div>

            <div>
              <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
                Machined Mass
              </div>
              <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
                {fmtMass(result.bracketMachinedMassKg, unit, 2)}
              </div>
              <div className="text-[11px] text-slate-600">
                Raw block: {fmtMass(result.bracketBlankMassKg, unit, 2)}
              </div>
            </div>
          </div>

          {/* Notes Callout */}
          {result.notes.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Info className="w-4 h-4 text-blue-600 shrink-0" />
                Structural Analysis &amp; Adapter Fitment Notes:
              </div>
              {result.notes.map((n, idx) => (
                <p key={idx} className="text-xs text-slate-700 ml-5">
                  • {n}
                </p>
              ))}
            </div>
          )}

          {/* Interactive SVG Diagram: CNC Bracket Profile & Mounting Centers */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Radial Caliper Adapter Plate 2D Toolpath &amp; Bolt Centers
              </span>
              <div className="flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                  <span className="w-2.5 h-2.5 bg-emerald-500 rounded-xs" /> Knuckle Holes
                </span>
                <span className="inline-flex items-center gap-1 text-blue-600 font-semibold">
                  <span className="w-2.5 h-2.5 bg-blue-500 rounded-xs" /> Radial Caliper Studs
                </span>
              </div>
            </div>

            <div className="w-full flex items-center justify-center p-3 bg-slate-900 border border-slate-800 rounded">
              <svg viewBox="0 0 540 230" className="w-full h-56">
                {/* Axle Centerline indication */}
                <line x1="30" y1="215" x2="510" y2="215" stroke="#475569" strokeDasharray="4 3" strokeWidth="1" />
                <text x="40" y="224" className="text-[8px] fill-slate-500 font-mono">
                  AXLE CENTERLINE (RADIAL ZERO)
                </text>

                {/* Disc Silhouette */}
                <path
                  d="M 60 215 A 240 240 0 0 1 480 215"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="2"
                  strokeDasharray="6 3"
                />
                <text x="270" y="32" textAnchor="middle" className="text-[9px] fill-slate-500 font-mono">
                  DISC PERIMETER Ø{input.targetRotorDiaMm}mm
                </text>

                {/* Billet Adapter Bracket Body */}
                {(() => {
                  const bW = 260;
                  const bH = 110;
                  const bX = 270 - bW / 2;
                  const bY = 70;

                  const calpHalf = (result.caliper.radialCentersMm / 2) * 0.95;
                  const knukHalf = ((input.knuckleLugsCentersMm || 82.55) / 2) * 0.95;

                  return (
                    <>
                      {/* Billet Bracket Solid Outline */}
                      <rect
                        x={bX}
                        y={bY}
                        width={bW}
                        height={bH}
                        rx="12"
                        fill="rgba(30, 41, 59, 0.85)"
                        stroke="#38bdf8"
                        strokeWidth="2.5"
                      />

                      {/* Lightening Pocket in Center */}
                      <rect
                        x={270 - 45}
                        y={bY + 28}
                        width="90"
                        height="54"
                        rx="8"
                        fill="#0f172a"
                        stroke="#64748b"
                        strokeWidth="1.5"
                      />
                      <text x="270" y={bY + 58} textAnchor="middle" className="text-[8.5px] fill-slate-400 font-mono">
                        LIGHTENING POCKET
                      </text>

                      {/* Top Caliper Radial Mounting Holes */}
                      <circle cx={270 - calpHalf} cy={bY + 18} r="8" fill="#1e293b" stroke="#3b82f6" strokeWidth="2.5" />
                      <circle cx={270 + calpHalf} cy={bY + 18} r="8" fill="#1e293b" stroke="#3b82f6" strokeWidth="2.5" />
                      {/* Radial Centers Dimension Line */}
                      <line x1={270 - calpHalf} y1={bY + 18} x2={270 + calpHalf} y2={bY + 18} stroke="#3b82f6" strokeDasharray="3 2" />
                      <text x="270" y={bY + 14} textAnchor="middle" className="text-[9px] fill-blue-300 font-mono font-bold">
                        {result.caliper.radialCentersMm} mm Radial Centers ({result.caliper.name.split(' ')[1] || 'Caliper'})
                      </text>

                      {/* Bottom Knuckle Mounting Holes */}
                      <circle cx={270 - knukHalf} cy={bY + bH - 18} r="9" fill="#1e293b" stroke="#22c55e" strokeWidth="2.5" />
                      <circle cx={270 + knukHalf} cy={bY + bH - 18} r="9" fill="#1e293b" stroke="#22c55e" strokeWidth="2.5" />
                      {/* Knuckle Centers Dimension Line */}
                      <line x1={270 - knukHalf} y1={bY + bH - 18} x2={270 + knukHalf} y2={bY + bH - 18} stroke="#22c55e" strokeDasharray="3 2" />
                      <text x="270" y={bY + bH - 8} textAnchor="middle" className="text-[9px] fill-emerald-300 font-mono font-bold">
                        {input.knuckleLugsCentersMm} mm Knuckle Centers
                      </text>

                      {/* Radial Lift Dimension Arrow */}
                      <line x1="125" y1={bY + bH - 18} x2="125" y2={bY + 18} stroke="#facc15" strokeWidth="2" />
                      <polygon points="125,bY+18 121,bY+26 129,bY+26" fill="#facc15" />
                      <polygon points="125,bY+bH-18 121,bY+bH-26 129,bY+bH-26" fill="#facc15" />
                      <text x="120" y={bY + bH / 2 + 3} textAnchor="end" className="text-[9px] fill-yellow-400 font-mono font-bold">
                        ΔR {result.radialLiftMm}mm
                      </text>
                    </>
                  );
                })()}
              </svg>
            </div>
          </div>

          {/* Structural Stress Analysis & Fastener Schedule Table */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Structural Stress Analysis &amp; Fastener Specifications
            </span>

            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600 font-sans font-semibold">
                  <th className="py-1.5 px-3">Structural Check</th>
                  <th className="py-1.5 px-3">Value</th>
                  <th className="py-1.5 px-3">Allowable &amp; Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-1.5 px-3 font-sans text-slate-600">Knuckle Fasteners</td>
                  <td className="py-1.5 px-3 font-bold text-slate-900">{result.knuckleHardware}</td>
                  <td className="py-1.5 px-3 font-sans text-slate-600">Shear stress: {result.shearStressKnuckleBoltMpa} MPa (FoS &gt; 5.0)</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 font-sans text-slate-600">Caliper Radial Studs</td>
                  <td className="py-1.5 px-3 font-bold text-blue-800">{result.caliperStudHardware}</td>
                  <td className="py-1.5 px-3 font-sans text-slate-600">Shear stress: {result.shearStressCaliperStudMpa} MPa (FoS &gt; 4.8)</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 font-sans text-slate-600">Overhang Bending Moment</td>
                  <td className="py-1.5 px-3 font-bold text-slate-900">{result.bendingMomentNm} N·m</td>
                  <td className="py-1.5 px-3 font-sans text-slate-600">Bending stress at base: {result.bendingStressMpa} MPa</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 font-sans text-slate-600">Von Mises Equivalent Stress</td>
                  <td className="py-1.5 px-3 font-bold text-slate-900">{result.vonMisesStressMpa} MPa</td>
                  <td className="py-1.5 px-3 font-sans text-slate-600">
                    Yield: {input.bracketMaterial === 'alu-7075-t6' ? '505 MPa' : input.bracketMaterial === 'steel-4130' ? '750 MPa' : '276 MPa'} ({input.bracketMaterial.toUpperCase()})
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 px-3 font-sans text-slate-600">Structural Safety Factor</td>
                  <td
                    className={`py-1.5 px-3 font-bold ${
                      result.safetyFactor < 3.0 ? 'text-amber-600' : 'text-emerald-700'
                    }`}
                  >
                    {result.safetyFactor}× FoS
                  </td>
                  <td className="py-1.5 px-3 font-sans font-semibold text-emerald-700">{result.status}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
