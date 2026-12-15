import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Disc,
  Download,
  Info,
  Maximize2,
  MoveHorizontal,
  Printer,
  Ruler,
  Sliders,
  Wrench,
  Zap,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import { fmtMass } from '../utils/raceRallyRefMath';
import {
  BrakeBellInput,
  BrakeBrand,
  calculateBrakeBellsAndBrackets,
  MOTORSPORT_CALIPER_CATALOG,
  MOTORSPORT_ROTOR_CATALOG,
} from '../utils/raceRallyExtendedMath2';
import { exportBrakeBellAndBracketDXF } from '../utils/engineeringRefExporters2';
import {
  exportBrakeBellAndBracketPDF,
  exportBrakeWheelFitmentGaugePDF,
} from '../utils/refPdfExporters';
import {
  generateBrakeBellCadQueryScript,
  generateBrakeBellOpenScadScript,
} from '../utils/hardwareCadScriptExporter';
import { downloadCadScriptArtifact } from '../utils/hardwareCadDownloads';
import { BrakeCombinationAdvisor } from './BrakeCombinationAdvisor';
import {
  SuggestedBrakeCombination,
  VehiclePlatformPreset,
} from '../utils/brakeCombinationsAdvisor';

export interface BrakeBiasTransferPayload {
  axle: 'front' | 'rear';
  pistonsPerSide: number;
  pistonDiaMm: number;
  discDiaMm: number;
  caliperName: string;
  rotorName: string;
}

export const WilwoodBrakeBellsPanel: React.FC<{
  unit: UnitSystem;
  input: BrakeBellInput;
  onChange: (next: BrakeBellInput) => void;
  onNavigateToBobbins?: () => void;
  onNavigateToAdapters?: () => void;
  onApplyFullPackage?: (pkg: SuggestedBrakeCombination, platform: VehiclePlatformPreset) => void;
  onSendToBrakeBias?: (payload: BrakeBiasTransferPayload) => void;
}> = ({
  unit,
  input,
  onChange,
  onNavigateToBobbins,
  onNavigateToAdapters,
  onApplyFullPackage,
  onSendToBrakeBias,
}) => {
  const [selectedBrand, setSelectedBrand] = useState<BrakeBrand>('all');

  const filteredRotors = useMemo(() => {
    if (selectedBrand === 'all') return MOTORSPORT_ROTOR_CATALOG;
    return MOTORSPORT_ROTOR_CATALOG.filter((r) => r.brand === selectedBrand);
  }, [selectedBrand]);

  const filteredCalipers = useMemo(() => {
    if (selectedBrand === 'all') return MOTORSPORT_CALIPER_CATALOG;
    return MOTORSPORT_CALIPER_CATALOG.filter((c) => c.brand === selectedBrand);
  }, [selectedBrand]);

  const handleSelectBrandFilter = (brand: BrakeBrand) => {
    setSelectedBrand(brand);
    if (brand === 'all') return;
    const brandRotors = MOTORSPORT_ROTOR_CATALOG.filter((r) => r.brand === brand);
    const brandCalipers = MOTORSPORT_CALIPER_CATALOG.filter((c) => c.brand === brand);
    const currentRotorMatches = brandRotors.some((r) => r.id === input.rotorPresetId);
    const currentCaliperMatches = brandCalipers.some((c) => c.id === input.caliperPresetId);
    if (!currentRotorMatches || !currentCaliperMatches) {
      const nextRotor = currentRotorMatches
        ? brandRotors.find((r) => r.id === input.rotorPresetId)!
        : brandRotors.find((r) => r.diaMm >= 290 && r.diaMm <= 335) || brandRotors[0];
      const nextCaliper = currentCaliperMatches
        ? brandCalipers.find((c) => c.id === input.caliperPresetId)!
        : brandCalipers.find((c) => c.maxRotorWidthMm >= (nextRotor?.thicknessMm ?? 28)) || brandCalipers[0];
      if (nextRotor && nextCaliper) {
        onChange({
          ...input,
          rotorPresetId: nextRotor.id,
          caliperPresetId: nextCaliper.id,
        });
      }
    }
  };

  const effectiveInput = useMemo<BrakeBellInput>(() => {
    const rimDia = input.wheelRimDiaIn || 15;
    const motorsportDefaultBarrel = Math.round(rimDia * 25.4 - 28);
    if (!input.wheelBarrelInnerDiaMm || input.wheelBarrelInnerDiaMm < Math.round(rimDia * 25.4 - 38)) {
      return { ...input, wheelBarrelInnerDiaMm: motorsportDefaultBarrel };
    }
    return input;
  }, [input]);

  const result = useMemo(() => calculateBrakeBellsAndBrackets(effectiveInput), [effectiveInput]);

  const handleExportDXF = () => {
    exportBrakeBellAndBracketDXF(effectiveInput, result, unit);
  };

  const handleApplyAdvisorPackage = (pkg: SuggestedBrakeCombination, platform: VehiclePlatformPreset) => {
    if (onApplyFullPackage) {
      onApplyFullPackage(pkg, platform);
    } else {
      onChange({
        ...input,
        rotorPresetId: pkg.rotorPresetId,
        caliperPresetId: pkg.caliperPresetId,
        hubPcdMm: platform.hubPcdMm,
        hubNumStuds: platform.hubNumStuds,
        hubSpigotDiaMm: platform.hubSpigotDiaMm,
        hubFlangeDiaMm: platform.hubFlangeDiaMm,
        hubStudHoleDiaMm: platform.hubStudHoleDiaMm,
        knuckleLugsCentersMm: platform.knuckleLugsCentersMm,
        knuckleBoltDiaMm: platform.knuckleBoltDiaMm,
        knuckleRadiusFromAxleMm: platform.knuckleRadiusFromAxleMm,
        wheelRimDiaIn: pkg.wheelSizeIn,
        wheelBarrelInnerDiaMm: Math.round(pkg.wheelSizeIn * 25.4 - 28),
        wheelSpokeXClearanceMm: platform.defaultSpokeXClearanceMm,
        rotorCenterOffsetFromHubMm: platform.defaultRotorCenterOffsetMm,
      });
    }
  };

  // Vehicle Hub presets
  const applyHubPreset = (pcd: number, studs: number, spigot: number, knuckle: number) => {
    onChange({
      ...input,
      hubPcdMm: pcd,
      hubNumStuds: studs,
      hubSpigotDiaMm: spigot,
      knuckleLugsCentersMm: knuckle,
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Motorsport Brake Sub-Navigation Tab Bar */}
      <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg p-2.5">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="px-2.5 py-1 text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded">
            Ref 22 · Billet Bells &amp; Packaging
          </span>
          {onNavigateToBobbins && (
            <button
              type="button"
              onClick={onNavigateToBobbins}
              className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer transition-colors"
            >
              Ref 23 · Floating Bobbins
            </button>
          )}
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
            onClick={() => exportBrakeWheelFitmentGaugePDF(effectiveInput, result, unit, '1to1')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors cursor-pointer"
            title="Print true 1:1 Wheel-Clearance Fitment Gauge PDF — glue to card, cut out & test inside your actual wheel"
          >
            <Ruler className="w-3.5 h-3.5 text-red-600" />
            <span>1:1 Wheel Fitment Gauge</span>
          </button>
          <button
            type="button"
            onClick={() => exportBrakeBellAndBracketPDF(effectiveInput, result, unit, '1to1')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors cursor-pointer"
            title="Export exact 1:1 actual-size printable PDF brake bell & bracket template"
          >
            <Printer className="w-3.5 h-3.5 text-slate-700" />
            <span>1:1 Bell PDF</span>
          </button>
          <button
            type="button"
            onClick={() => exportBrakeBellAndBracketPDF(effectiveInput, result, unit, 'fit-page')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors cursor-pointer"
            title="Export scaled Fit-to-Page single-sheet PDF brake bell & bracket drawing"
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
            <span className="hidden sm:inline">Export Bell DXF</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCadScriptArtifact(
                generateBrakeBellCadQueryScript({
                  partLabel: result.rotor.name,
                  materialGrade:
                    effectiveInput.bellMaterial === 'alu-7075-t6'
                      ? 'EN AW-7075-T651'
                      : 'EN AW-6061-T6',
                  bellOuterDiaMm: result.bellOutsideDiaMm,
                  hubFaceDiaMm: effectiveInput.hubFlangeDiaMm,
                  hubSpigotDiaMm: effectiveInput.hubSpigotDiaMm,
                  hubPcdMm: effectiveInput.hubPcdMm,
                  hubStudCount: effectiveInput.hubNumStuds,
                  hubStudHoleDiaMm: effectiveInput.hubStudHoleDiaMm,
                  rotorBoltPcdMm: result.bellRotorMountPcdMm,
                  rotorBoltCount: result.rotor.numBolts,
                  rotorBoltHoleDiaMm: result.rotor.boltHoleDiaMm,
                  bellOffsetHeightMm: result.bellOverallHeightMm,
                  mountingFlangeThickMm: effectiveInput.bellHubFlangeThicknessMm,
                  rotorFlangeThickMm: effectiveInput.bellRotorFlangeThicknessMm,
                  barrelWallThickMm: effectiveInput.bellWallThicknessMm,
                })
              )
            }
            title="Download parametric Python CadQuery 2.x billet brake bell script (SI mm, H7 spigot)"
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md cursor-pointer"
          >
            <span>CadQuery .py</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadCadScriptArtifact(
                generateBrakeBellOpenScadScript({
                  partLabel: result.rotor.name,
                  materialGrade:
                    effectiveInput.bellMaterial === 'alu-7075-t6'
                      ? 'EN AW-7075-T651'
                      : 'EN AW-6061-T6',
                  bellOuterDiaMm: result.bellOutsideDiaMm,
                  hubFaceDiaMm: effectiveInput.hubFlangeDiaMm,
                  hubSpigotDiaMm: effectiveInput.hubSpigotDiaMm,
                  hubPcdMm: effectiveInput.hubPcdMm,
                  hubStudCount: effectiveInput.hubNumStuds,
                  hubStudHoleDiaMm: effectiveInput.hubStudHoleDiaMm,
                  rotorBoltPcdMm: result.bellRotorMountPcdMm,
                  rotorBoltCount: result.rotor.numBolts,
                  rotorBoltHoleDiaMm: result.rotor.boltHoleDiaMm,
                  bellOffsetHeightMm: result.bellOverallHeightMm,
                  mountingFlangeThickMm: effectiveInput.bellHubFlangeThicknessMm,
                  rotorFlangeThickMm: effectiveInput.bellRotorFlangeThicknessMm,
                  barrelWallThickMm: effectiveInput.bellWallThicknessMm,
                })
              )
            }
            title="Download parametric OpenSCAD billet brake bell script (SI mm, H7 spigot)"
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer"
          >
            <span>OpenSCAD</span>
          </button>
        </div>
      </div>

      {/* Suggested Brake Combinations Advisor Component */}
      <BrakeCombinationAdvisor
        unit={unit}
        currentRimIn={input.wheelRimDiaIn}
        onApplyPackage={handleApplyAdvisorPackage}
        isCollapsible={true}
        defaultExpanded={true}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Column: Target Vehicle, Wheel Profile & Wilwood Selections */}
      <aside className="lg:col-span-4 xl:col-span-4 space-y-4">
        {/* Quick Vehicle Hub Presets */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Vehicle Hub &amp; Knuckle Presets
            </h2>
            <span className="text-[10px] font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              Ref 22 · AP · Brembo · Alcon · Wilwood
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => applyHubPreset(108, 4, 63.5, 82.55)}
              className="text-left p-1.5 rounded border border-slate-200 hover:bg-slate-50 text-[11px] cursor-pointer"
            >
              <div className="font-semibold text-slate-800">Ford Escort Mk1/Mk2</div>
              <div className="text-[10px] text-slate-500">4×108mm PCD · 3.25&quot; Lugs</div>
            </button>
            <button
              type="button"
              onClick={() => applyHubPreset(108, 4, 63.5, 89.0)}
              className="text-left p-1.5 rounded border border-slate-200 hover:bg-slate-50 text-[11px] cursor-pointer"
            >
              <div className="font-semibold text-slate-800">Sierra Cosworth</div>
              <div className="text-[10px] text-slate-500">4×108mm PCD · 89mm Lugs</div>
            </button>
            <button
              type="button"
              onClick={() => applyHubPreset(120, 5, 72.6, 122.0)}
              className="text-left p-1.5 rounded border border-slate-200 hover:bg-slate-50 text-[11px] cursor-pointer"
            >
              <div className="font-semibold text-slate-800">BMW E36 / E46</div>
              <div className="text-[10px] text-slate-500">5×120mm PCD · 122mm Lugs</div>
            </button>
            <button
              type="button"
              onClick={() => applyHubPreset(100, 4, 54.1, 130.0)}
              className="text-left p-1.5 rounded border border-slate-200 hover:bg-slate-50 text-[11px] cursor-pointer"
            >
              <div className="font-semibold text-slate-800">Mazda Miata / MX-5</div>
              <div className="text-[10px] text-slate-500">4×100mm PCD · 130mm Lugs</div>
            </button>
          </div>
        </div>

        {/* 1. Vehicle Hub Face & Knuckle */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            1. Vehicle Hub &amp; Knuckle Geometry
          </h3>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-slate-500">Hub PCD (mm)</label>
              <input
                type="number"
                step="1"
                value={input.hubPcdMm}
                onChange={(e) => onChange({ ...input, hubPcdMm: parseFloat(e.target.value) || 108 })}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Stud Count</label>
              <input
                type="number"
                step="1"
                min="3"
                max="6"
                value={input.hubNumStuds}
                onChange={(e) => onChange({ ...input, hubNumStuds: parseInt(e.target.value, 10) || 4 })}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-slate-500">Hub Spigot / Bore ({unit})</label>
              <input
                type="number"
                step={unit === 'in' ? '0.05' : '0.5'}
                value={unit === 'in' ? Number((input.hubSpigotDiaMm / 25.4).toFixed(3)) : input.hubSpigotDiaMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, hubSpigotDiaMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">OEM Upright Lugs ({unit})</label>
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
          </div>
        </div>

        {/* 2. Wheel Profile & Clearances */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            2. Wheel Size &amp; Clearance Checks
          </h3>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-medium text-slate-500">Rim Diameter (in)</label>
              <input
                type="number"
                step="1"
                value={input.wheelRimDiaIn}
                onChange={(e) => {
                  const dia = parseFloat(e.target.value) || 15;
                  onChange({
                    ...input,
                    wheelRimDiaIn: dia,
                    wheelBarrelInnerDiaMm: Math.round(dia * 25.4 - 28),
                  });
                }}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Barrel Drop-Well ID ({unit})</label>
              <input
                type="number"
                step={unit === 'in' ? '0.1' : '1'}
                value={unit === 'in' ? Number((effectiveInput.wheelBarrelInnerDiaMm / 25.4).toFixed(2)) : effectiveInput.wheelBarrelInnerDiaMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, wheelBarrelInnerDiaMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[10px] font-medium text-slate-500 mb-0.5">
              <span>Spoke Back Clearance X-Factor ({unit})</span>
              <span className="font-mono text-slate-800">{fmtLen(input.wheelSpokeXClearanceMm, unit, 1, 2)}</span>
            </div>
            <input
              type="number"
              step={unit === 'in' ? '0.05' : '1'}
              value={unit === 'in' ? Number((input.wheelSpokeXClearanceMm / 25.4).toFixed(2)) : input.wheelSpokeXClearanceMm}
              onChange={(e) => {
                const val = parseFloat(e.target.value) || 0;
                onChange({ ...input, wheelSpokeXClearanceMm: unit === 'in' ? val * 25.4 : val });
              }}
              className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
            />
            <span className="text-[10px] text-slate-400">
              Axial distance from hub mounting face to rear of wheel spokes.
            </span>
          </div>
        </div>

        {/* 3. Motorsport Rotor & Caliper Selection */}
        <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              3. Rotor &amp; Caliper Selection
            </h3>
            <span className="text-[10px] font-mono text-slate-500">
              {filteredRotors.length} discs · {filteredCalipers.length} calipers
            </span>
          </div>

          {/* Manufacturer Filter Bar */}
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
                onClick={() => handleSelectBrandFilter(b.id)}
                className={`px-2 py-0.5 text-[10.5px] font-semibold rounded border cursor-pointer transition-colors ${
                  selectedBrand === b.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
              Motorsport Rotor Ring
            </label>
            <select
              value={input.rotorPresetId}
              onChange={(e) => onChange({ ...input, rotorPresetId: e.target.value })}
              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
            >
              {!filteredRotors.some((r) => r.id === input.rotorPresetId) &&
                MOTORSPORT_ROTOR_CATALOG.filter((r) => r.id === input.rotorPresetId).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              {filteredRotors.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
              Motorsport Caliper
            </label>
            <select
              value={input.caliperPresetId}
              onChange={(e) => onChange({ ...input, caliperPresetId: e.target.value })}
              className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded bg-white"
            >
              {!filteredCalipers.some((c) => c.id === input.caliperPresetId) &&
                MOTORSPORT_CALIPER_CATALOG.filter((c) => c.id === input.caliperPresetId).map((c) => (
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

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <label className="block text-[10px] font-medium text-slate-500">Rotor Z-Offset ({unit})</label>
              <input
                type="number"
                step={unit === 'in' ? '0.05' : '1'}
                value={unit === 'in' ? Number((input.rotorCenterOffsetFromHubMm / 25.4).toFixed(2)) : input.rotorCenterOffsetFromHubMm}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  onChange({ ...input, rotorCenterOffsetFromHubMm: unit === 'in' ? val * 25.4 : val });
                }}
                className="w-full px-2 py-1 text-xs border border-slate-300 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-slate-500">Bell Alloy</label>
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
                <option value="alu-6061-t6">Billet 6061-T6 (Standard)</option>
                <option value="alu-7075-t6">Billet 7075-T6 (High Strength)</option>
              </select>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => exportBrakeWheelFitmentGaugePDF(effectiveInput, result, unit, '1to1')}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors cursor-pointer"
          title="Print true 1:1 Wheel-Clearance Fitment Gauge PDF — glue to cardboard, cut along dashed red line & verify wheel barrel/spoke fit"
        >
          <Ruler className="w-3.5 h-3.5 text-red-600" />
          Print 1:1 Wheel Fitment Gauge PDF
        </button>
        <button
          type="button"
          onClick={handleExportDXF}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md shadow-sm transition-colors cursor-pointer mt-1"
        >
          <Download className="w-3.5 h-3.5" />
          Download Bell &amp; Bracket CNC DXF
        </button>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => exportBrakeBellAndBracketPDF(effectiveInput, result, unit, '1to1')}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
            title="Export exact 1:1 actual-size printable PDF brake bell & bracket template"
          >
            <Printer className="w-3.5 h-3.5 text-slate-700" />
            1:1 Bell PDF
          </button>
          <button
            type="button"
            onClick={() => exportBrakeBellAndBracketPDF(effectiveInput, result, unit, 'fit-page')}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
            title="Export scaled Fit-to-Page single-sheet PDF brake bell & bracket drawing"
          >
            <Maximize2 className="w-3.5 h-3.5 text-amber-600" />
            Fit PDF
          </button>
        </div>

        {onSendToBrakeBias && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
            <div className="text-[11px] font-semibold text-slate-800 flex items-center justify-between">
              <span>Hydraulic Bias Check (Ref 06)</span>
              <span className="font-mono text-[10px] text-slate-500">
                {result.caliper.pistonCount ?? 4}-pot · Ø{result.caliper.pistonDiaMm ?? 38.1}mm
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onSendToBrakeBias({
                    axle: 'front',
                    pistonsPerSide: Math.max(1, Math.round((result.caliper.pistonCount ?? 4) / 2)),
                    pistonDiaMm: result.caliper.pistonDiaMm ?? 38.1,
                    discDiaMm: result.rotor.diaMm,
                    caliperName: result.caliper.name,
                    rotorName: result.rotor.name,
                  })
                }
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
                title="Load this caliper & rotor into the Front axle of Brake Bias & Dual Master Cylinders (Ref 06)"
              >
                <span>Send to Front</span>
                <ArrowRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onSendToBrakeBias({
                    axle: 'rear',
                    pistonsPerSide: Math.max(1, Math.round((result.caliper.pistonCount ?? 4) / 2)),
                    pistonDiaMm: result.caliper.pistonDiaMm ?? 38.1,
                    discDiaMm: result.rotor.diaMm,
                    caliperName: result.caliper.name,
                    rotorName: result.rotor.name,
                  })
                }
                className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
                title="Load this caliper & rotor into the Rear axle of Brake Bias & Dual Master Cylinders (Ref 06)"
              >
                <span>Send to Rear</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Right Column: KPIs, Cross-Section Assembly & Machining Schedule */}
      <div className="lg:col-span-8 xl:col-span-8 space-y-4">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-lg p-3.5">
          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Bell Dish Depth
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {fmtLen(result.bellOverallHeightMm, unit, 1, 2)}
            </div>
            <div className="text-[11px] text-slate-600">
              Inside: {fmtLen(result.bellInsideDepthMm, unit, 1, 2)}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Wheel Spoke Gap
            </div>
            <div
              className={`text-base sm:text-lg font-bold mt-0.5 font-mono ${
                result.spokeClearanceMm < 0
                  ? 'text-red-600'
                  : result.spokeClearanceMm < 3.5
                    ? 'text-amber-600'
                    : 'text-emerald-700'
              }`}
            >
              {result.spokeClearanceMm.toFixed(1)} mm
            </div>
            <div className="text-[11px] text-slate-600">
              {result.spokeStatus}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Rim Barrel Gap
            </div>
            <div
              className={`text-base sm:text-lg font-bold mt-0.5 font-mono ${
                result.wheelBarrelClearanceMm < 0
                  ? 'text-red-600'
                  : result.wheelBarrelClearanceMm < 6.0
                    ? 'text-amber-600'
                    : 'text-blue-700'
              }`}
            >
              {result.wheelBarrelClearanceMm.toFixed(1)} mm
            </div>
            <div className="text-[11px] text-slate-600">
              {result.wheelBarrelStatus}
            </div>
          </div>

          <div>
            <div className="text-[10.5px] uppercase font-bold tracking-wider text-slate-500">
              Bell + Bracket Mass
            </div>
            <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 font-mono">
              {fmtMass(result.bellMassKg + result.bracketMassKg, unit, 2)}
            </div>
            <div className="text-[11px] text-slate-600">
              Bell {fmtMass(result.bellMassKg, unit, 2)} · Brk {fmtMass(result.bracketMassKg, unit, 2)}
            </div>
          </div>
        </div>

        {/* Dynamic Status Callout Banner */}
        {(() => {
          const isFoul =
            result.wheelBarrelClearanceMm < 0 ||
            result.spokeClearanceMm < 0 ||
            result.rotor.thicknessMm > result.caliper.maxRotorWidthMm;
          const isCaution =
            !isFoul && (result.wheelBarrelClearanceMm < 6.0 || result.spokeClearanceMm < 3.5);

          if (isFoul) {
            return (
              <div className="bg-red-50 border border-red-300 rounded-lg p-3 space-y-1.5 shadow-2xs">
                <div className="flex items-center gap-1.5 text-xs font-bold text-red-900">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  Wheel Packaging Interference Alert:
                </div>
                {result.notes.map((n, idx) => (
                  <p key={idx} className="text-xs text-red-800 ml-5 leading-relaxed">
                    • {n}
                  </p>
                ))}
              </div>
            );
          }

          if (isCaution) {
            return (
              <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 space-y-1.5 shadow-2xs">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                  <Info className="w-4 h-4 text-amber-600 shrink-0" />
                  Fitment Advisory (Tight Clearances):
                </div>
                {result.notes.map((n, idx) => (
                  <p key={idx} className="text-xs text-amber-800 ml-5 leading-relaxed">
                    • {n}
                  </p>
                ))}
              </div>
            );
          }

          return (
            <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-3 flex items-center justify-between text-xs text-emerald-900 shadow-2xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">
                  Wheel Packaging Validated: Caliper clears rim barrel by{' '}
                  {result.wheelBarrelClearanceMm.toFixed(1)} mm and wheel spokes by{' '}
                  {result.spokeClearanceMm.toFixed(1)} mm.
                </span>
              </div>
              <span className="font-mono text-[10px] text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded border border-emerald-300">
                Fitment Verified
              </span>
            </div>
          );
        })()}

        {/* 2D Wheel, Bell, Rotor & Caliper Cross-Section Diagram */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Brake Assembly Cross-Section &amp; Spoke Clearance Envelope
            </span>
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 text-blue-600 font-semibold">
                <span className="w-2.5 h-2.5 bg-blue-500 rounded-xs" /> Bell
              </span>
              <span className="inline-flex items-center gap-1 text-slate-600 font-semibold">
                <span className="w-2.5 h-2.5 bg-slate-500 rounded-xs" /> Rotor
              </span>
              <span className="inline-flex items-center gap-1 text-red-600 font-semibold">
                <span className="w-2.5 h-2.5 bg-red-500 rounded-xs" /> Caliper
              </span>
            </div>
          </div>

          <div className="w-full flex items-center justify-center p-3 bg-slate-900 border border-slate-800 rounded">
            <svg viewBox="0 0 540 240" className="w-full h-56">
              {/* Axle Centerline */}
              <line x1="20" y1="210" x2="520" y2="210" stroke="#64748b" strokeDasharray="4 3" strokeWidth="1.5" />
              <text x="30" y="226" className="text-[9px] fill-slate-400 font-mono">
                AXLE CENTERLINE
              </text>

              {/* Hub Mounting Face (Z = 0 at x = 160) */}
              <line x1="160" y1="30" x2="160" y2="200" stroke="#94a3b8" strokeWidth="2.5" />
              <text x="160" y="22" textAnchor="middle" className="text-[9px] fill-slate-300 font-bold font-mono">
                HUB FACE (Z=0)
              </text>

              {/* Wheel Spoke Envelope (x = 160 - spokeX) */}
              {(() => {
                const spokeX = 160 - Math.min(60, input.wheelSpokeXClearanceMm);
                const rimBarrelR = Math.min(200, effectiveInput.wheelBarrelInnerDiaMm / 3.2);
                const rimTop = 210 - rimBarrelR;
                return (
                  <>
                    {/* Wheel Rim Barrel */}
                    <line x1="60" y1={rimTop} x2="420" y2={rimTop} stroke="#94a3b8" strokeWidth="3" />
                    <text x="425" y={rimTop + 4} className="text-[9px] fill-slate-400 font-mono">
                      RIM BARREL Ø{effectiveInput.wheelBarrelInnerDiaMm}
                    </text>

                    {/* Wheel Spoke Profile Line */}
                    <path
                      d={`M ${spokeX} ${rimTop} L ${spokeX} 140 Q ${spokeX + 15} 170 160 180`}
                      fill="none"
                      stroke="#facc15"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                    <text x={spokeX} y="55" textAnchor="middle" className="text-[9px] fill-yellow-400 font-mono">
                      Spoke Rear Face
                    </text>
                  </>
                );
              })()}

              {/* Rotor Position: Centerline at x = 160 + Z_offset */}
              {(() => {
                const zOff = input.rotorCenterOffsetFromHubMm || 36;
                const rotorCtrX = 160 + zOff;
                const rThick = result.rotor.thicknessMm;
                const rHalfThick = rThick / 2;
                const rotorLeftX = rotorCtrX - rHalfThick;
                const rotorRightX = rotorCtrX + rHalfThick;

                const rotorOD_R = (result.rotor.diaMm / 2) * 0.95;
                const rotorID_R = (result.rotor.boltPcdMm / 2) * 0.95;
                const rotorTopY = 210 - rotorOD_R;
                const rotorBotY = 210 - rotorID_R;

                const bellPcdR = rotorID_R;
                const bellSpigotR = (input.hubSpigotDiaMm / 2) * 0.95;

                return (
                  <>
                    {/* 1. Billet Aluminum Brake Bell (Blue) */}
                    <path
                      d={`M 160 210
                          L 160 ${210 - bellSpigotR}
                          L ${rotorLeftX - 7} ${210 - bellSpigotR}
                          L ${rotorLeftX - 7} ${rotorBotY}
                          L ${rotorRightX + 4} ${rotorBotY}
                          L ${rotorRightX + 4} ${rotorBotY + 12}
                          L ${rotorLeftX} ${rotorBotY + 12}
                          L ${rotorLeftX} ${210 - bellSpigotR - 5}
                          L 160 ${210 - bellSpigotR - 5}
                          Z`}
                      fill="rgba(59, 130, 246, 0.45)"
                      stroke="#3b82f6"
                      strokeWidth="2"
                    />

                    {/* 2. Rotor Ring Friction Face (Dark Slate) */}
                    <rect
                      x={rotorLeftX}
                      y={rotorTopY}
                      width={rThick}
                      height={rotorBotY - rotorTopY + 10}
                      fill="#334155"
                      stroke="#64748b"
                      strokeWidth="2"
                    />
                    {/* Rotor Vents */}
                    <line x1={rotorCtrX} y1={rotorTopY + 8} x2={rotorCtrX} y2={rotorBotY} stroke="#0f172a" strokeWidth="2" strokeDasharray="3 2" />

                    {/* 3. Wilwood Caliper (Red) */}
                    {(() => {
                      const calpH = result.caliper.radialHeightAboveDiscMm;
                      const calpTopY = rotorTopY - calpH;
                      const calpOuterX = rotorCtrX - result.caliper.outerCaliperBodyClearanceMm;
                      const calpInnerX = rotorCtrX + result.caliper.innerCaliperBodyClearanceMm;

                      return (
                        <>
                          <rect
                            x={calpOuterX}
                            y={calpTopY}
                            width={calpInnerX - calpOuterX}
                            height={calpH + 35}
                            rx="4"
                            fill="rgba(239, 68, 68, 0.4)"
                            stroke="#ef4444"
                            strokeWidth="2"
                          />
                          <text x={(calpOuterX + calpInnerX) / 2} y={calpTopY + 18} textAnchor="middle" className="text-[9px] fill-red-300 font-mono font-bold">
                            {result.caliper.brand === 'ap-racing'
                              ? 'AP RACING'
                              : result.caliper.brand.toUpperCase()}
                          </text>

                          {/* Spoke Gap Arrow */}
                          <line x1={160 - input.wheelSpokeXClearanceMm} y1={calpTopY + 14} x2={calpOuterX} y2={calpTopY + 14} stroke={result.spokeClearanceMm < 4 ? '#ef4444' : '#22c55e'} strokeWidth="2" />
                          <text x={(160 - input.wheelSpokeXClearanceMm + calpOuterX) / 2} y={calpTopY + 8} textAnchor="middle" className="text-[9px] fill-emerald-400 font-mono font-bold">
                            Gap {result.spokeClearanceMm.toFixed(1)}mm
                          </text>
                        </>
                      );
                    })()}
                  </>
                );
              })()}
            </svg>
          </div>
        </div>

        {/* Machining Specifications & Bolt Schedules */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Machining Specifications &amp; Hardware Schedule
          </span>

          <table className="w-full text-left text-xs border-collapse font-mono">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600 font-sans font-semibold">
                <th className="py-1.5 px-3">Component Feature</th>
                <th className="py-1.5 px-3">Dimension</th>
                <th className="py-1.5 px-3">Tolerancing &amp; Material</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-1.5 px-3 font-sans text-slate-600">Hub Register Spigot Bore</td>
                <td className="py-1.5 px-3 font-bold text-slate-900">Ø{input.hubSpigotDiaMm} mm</td>
                <td className="py-1.5 px-3 font-sans text-slate-600">ISO H7 (+0.030 / -0.000 mm) location fit</td>
              </tr>
              <tr>
                <td className="py-1.5 px-3 font-sans text-slate-600">Rotor Mounting PCD</td>
                <td className="py-1.5 px-3 font-bold text-blue-800">Ø{result.rotor.boltPcdMm} mm ({result.rotor.numBolts}× Ø{result.rotor.boltHoleDiaMm}mm)</td>
                <td className="py-1.5 px-3 font-sans text-slate-600">Grade 10.9 or 12.9 NAS bolts with Jet nuts</td>
              </tr>
              <tr>
                <td className="py-1.5 px-3 font-sans text-slate-600">Total Bell Dish Offset</td>
                <td className="py-1.5 px-3 font-bold text-slate-900">{result.bellOverallHeightMm} mm</td>
                <td className="py-1.5 px-3 font-sans text-slate-600">Billet CNC {input.bellMaterial === 'alu-7075-t6' ? '7075-T6' : '6061-T6'}</td>
              </tr>
              <tr>
                <td className="py-1.5 px-3 font-sans text-slate-600">Caliper Bracket Standoff</td>
                <td className="py-1.5 px-3 font-bold text-slate-900">{result.bracketRadialHeightMm} mm (T={result.bracketThicknessMm} mm)</td>
                <td className="py-1.5 px-3 font-sans text-slate-600">CNC Billet 7075-T6 recommended for high shear stiffness</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
);
};
