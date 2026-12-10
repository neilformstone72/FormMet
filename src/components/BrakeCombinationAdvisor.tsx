import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Disc,
  Flame,
  Gauge,
  HelpCircle,
  Info,
  Layers,
  Maximize2,
  MoveHorizontal,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from '../utils/engineeringRefMath';
import { BrakeBrand } from '../utils/raceRallyExtendedMath2';
import {
  CompetitionDiscipline,
  findSuggestedBrakeCombinations,
  SUGGESTED_BRAKE_PACKAGES,
  SuggestedBrakeCombination,
  VEHICLE_PLATFORMS,
  VehiclePlatformPreset,
} from '../utils/brakeCombinationsAdvisor';

interface BrakeCombinationAdvisorProps {
  unit: UnitSystem;
  currentRimIn: number;
  onApplyPackage: (pkg: SuggestedBrakeCombination, platform: VehiclePlatformPreset) => void;
  isCollapsible?: boolean;
  defaultExpanded?: boolean;
}

export const BrakeCombinationAdvisor: React.FC<BrakeCombinationAdvisorProps> = ({
  unit,
  currentRimIn,
  onApplyPackage,
  isCollapsible = true,
  defaultExpanded = true,
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('ford-escort-mk2');
  const [selectedRimSize, setSelectedRimSize] = useState<number>(currentRimIn || 15);
  const [selectedDiscipline, setSelectedDiscipline] = useState<CompetitionDiscipline>('tarmac-rally');
  const [selectedBrand, setSelectedBrand] = useState<BrakeBrand>('all');
  const [appliedPackageId, setAppliedPackageId] = useState<string | null>(null);

  const selectedPlatform = useMemo(() => {
    return (
      VEHICLE_PLATFORMS.find((v) => v.id === selectedVehicleId) ??
      VEHICLE_PLATFORMS[0]
    );
  }, [selectedVehicleId]);

  const matchingPackages = useMemo(() => {
    return findSuggestedBrakeCombinations(selectedRimSize, selectedVehicleId, selectedDiscipline, selectedBrand);
  }, [selectedRimSize, selectedVehicleId, selectedDiscipline, selectedBrand]);

  const handleSelectVehicle = (vehicleId: string) => {
    setSelectedVehicleId(vehicleId);
    const v = VEHICLE_PLATFORMS.find((x) => x.id === vehicleId);
    if (v) {
      setSelectedRimSize(v.defaultWheelRimDiaIn);
    }
  };

  const handleApply = (pkg: SuggestedBrakeCombination) => {
    setAppliedPackageId(pkg.id);
    onApplyPackage(pkg, selectedPlatform);
    setTimeout(() => {
      setAppliedPackageId(null);
    }, 2500);
  };

  return (
    <div className="bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-slate-50 border border-blue-200/90 rounded-lg p-3.5 space-y-3 shadow-xs">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center text-white shrink-0 shadow-xs">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight">
                Suggested Brake Combinations Advisor
              </h2>
              <span className="text-[10px] font-semibold text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded border border-blue-200">
                Fitment &amp; Wheel Match
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block">
              Select your vehicle platform and wheel rim diameter to view proven rotor, caliper &amp; packaging combinations.
            </p>
          </div>
        </div>

        {isCollapsible && (
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/50 rounded cursor-pointer transition-colors"
          >
            {isExpanded ? (
              <>
                <span className="text-[11px]">Hide</span>
                <ChevronUp className="w-4 h-4" />
              </>
            ) : (
              <>
                <span className="text-[11px]">Show Suggestions ({matchingPackages.length})</span>
                <ChevronDown className="w-4 h-4" />
              </>
            )}
          </button>
        )}
      </div>

      {isExpanded && (
        <div className="space-y-3 pt-1">
          {/* Filters Row: Vehicle Platform, Wheel Rim Diameter, and Discipline */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-white/90 border border-slate-200/80 rounded-md p-2.5">
            {/* Target Vehicle Platform */}
            <div className="sm:col-span-5 space-y-1">
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-600">
                Target Vehicle Platform
              </label>
              <select
                value={selectedVehicleId}
                onChange={(e) => handleSelectVehicle(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded shadow-2xs"
              >
                {VEHICLE_PLATFORMS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.hubNumStuds}×{v.hubPcdMm}mm)
                  </option>
                ))}
              </select>
              <div className="text-[10.5px] text-slate-500 leading-tight">
                {selectedPlatform.category} · {selectedPlatform.typicalWeightKg} kg
              </div>
            </div>

            {/* Wheel Rim Size */}
            <div className="sm:col-span-4 space-y-1">
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-600">
                Wheel Rim Diameter
              </label>
              <div className="flex items-center gap-1">
                {[13, 14, 15, 16, 17, 18].map((dia) => (
                  <button
                    key={dia}
                    type="button"
                    onClick={() => setSelectedRimSize(dia)}
                    className={`flex-1 py-1 text-xs font-bold rounded border cursor-pointer transition-colors ${
                      selectedRimSize === dia
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {dia}&quot;
                  </button>
                ))}
              </div>
              <div className="text-[10px] text-slate-500">
                Motorsport barrel ID ~{Math.round(selectedRimSize * 25.4 - 28)}mm
              </div>
            </div>

            {/* Discipline */}
            <div className="sm:col-span-3 space-y-1">
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-600">
                Discipline
              </label>
              <select
                value={selectedDiscipline}
                onChange={(e) => setSelectedDiscipline(e.target.value as CompetitionDiscipline)}
                className="w-full px-2 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded shadow-2xs"
              >
                <option value="tarmac-rally">Tarmac Rally</option>
                <option value="gravel-rally">Gravel Rally</option>
                <option value="circuit-racing">Circuit Racing</option>
                <option value="hillclimb-sprint">Sprint / Hillclimb</option>
                <option value="trackday-fastroad">Track Day / Fast Road</option>
              </select>
            </div>
          </div>

          {/* Brand Filter Bar: AP Racing, Brembo, Alcon, Wilwood */}
          <div className="flex items-center justify-between flex-wrap gap-2 bg-white/70 border border-slate-200/80 rounded-md p-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Filter Manufacturer:
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'all', label: 'All Brands' },
                { id: 'ap-racing', label: 'AP Racing', color: 'text-red-700 bg-red-50 border-red-200' },
                { id: 'brembo', label: 'Brembo', color: 'text-rose-700 bg-rose-50 border-rose-200' },
                { id: 'alcon', label: 'Alcon', color: 'text-cyan-800 bg-cyan-50 border-cyan-200' },
                { id: 'wilwood', label: 'Wilwood', color: 'text-slate-800 bg-slate-100 border-slate-300' },
              ].map((b) => {
                const active = selectedBrand === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBrand(b.id as BrakeBrand)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded border cursor-pointer transition-all ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Suggested Packages Cards */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="font-semibold text-slate-800">
                Recommended Packages for {selectedPlatform.name} ({selectedRimSize}&quot; Wheels
                {selectedBrand !== 'all' ? ` · ${selectedBrand.toUpperCase()}` : ''}):
              </span>
              <span className="text-[11px] text-slate-500">
                {matchingPackages.length} package{matchingPackages.length !== 1 ? 's' : ''} available
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {matchingPackages.map((pkg) => {
                const isJustApplied = appliedPackageId === pkg.id;

                const badgeColor =
                  pkg.badge === 'Recommended'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : pkg.badge === 'Maximum Disc Fit'
                      ? 'bg-purple-100 text-purple-800 border-purple-300'
                      : pkg.badge === 'Ultralight Sprint'
                        ? 'bg-amber-100 text-amber-800 border-amber-300'
                        : 'bg-blue-100 text-blue-800 border-blue-300';

                const brandBadge =
                  pkg.brand === 'ap-racing' ? (
                    <span className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border bg-red-50 text-red-700 border-red-300">
                      AP Racing
                    </span>
                  ) : pkg.brand === 'brembo' ? (
                    <span className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border bg-rose-50 text-rose-700 border-rose-300">
                      Brembo
                    </span>
                  ) : pkg.brand === 'alcon' ? (
                    <span className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border bg-cyan-50 text-cyan-800 border-cyan-300">
                      Alcon
                    </span>
                  ) : (
                    <span className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border bg-slate-100 text-slate-700 border-slate-300">
                      Wilwood
                    </span>
                  );

                return (
                  <div
                    key={pkg.id}
                    className={`bg-white border rounded-lg p-3 space-y-2.5 flex flex-col justify-between transition-all ${
                      isJustApplied
                        ? 'border-emerald-500 ring-2 ring-emerald-200 bg-emerald-50/20'
                        : 'border-slate-200 hover:border-blue-300 hover:shadow-xs'
                    }`}
                  >
                    <div>
                      {/* Package Header */}
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="flex items-center gap-1.5">
                          {brandBadge}
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${badgeColor}`}
                          >
                            {pkg.badge}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500">
                          {pkg.packageTotalMassKg} kg total
                        </span>
                      </div>

                      <h3 className="text-xs font-bold text-slate-900 mt-1.5 leading-snug">
                        {pkg.name}
                      </h3>

                      <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                        {pkg.description}
                      </p>

                      {/* Component Specs Box */}
                      <div className="bg-slate-50 rounded border border-slate-200 p-2 mt-2 space-y-1 text-xs font-mono">
                        <div className="flex items-center justify-between text-slate-700">
                          <span className="text-slate-500 font-sans text-[10.5px]">Rotor:</span>
                          <span className="font-bold text-blue-800 text-[11px]">
                            Ø{pkg.rotorDiaMm}mm × {pkg.rotorThicknessMm}mm ({pkg.rotorDiaIn}&quot;)
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-slate-700">
                          <span className="text-slate-500 font-sans text-[10.5px]">Caliper:</span>
                          <span className="font-bold text-slate-900 text-[11px]">
                            {pkg.caliperName.split('(')[0]}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-slate-700">
                          <span className="text-slate-500 font-sans text-[10.5px]">Mounting:</span>
                          <span className="text-slate-700 text-[10.5px]">
                            {pkg.caliperType === 'radial' ? 'Radial Mount' : 'Lug Mount'} · {pkg.numRotorBolts} Bolts
                          </span>
                        </div>
                      </div>

                      {/* Packaging Clearances Strip */}
                      <div className="grid grid-cols-2 gap-1.5 mt-2 text-[10.5px]">
                        <div className="p-1.5 rounded bg-blue-50/60 border border-blue-100">
                          <span className="text-slate-500 block">Rim Barrel Clearance</span>
                          <span className="font-mono font-bold text-blue-800 text-xs">
                            {pkg.estimatedBarrelClearanceMm.toFixed(1)} mm
                          </span>
                        </div>

                        <div className="p-1.5 rounded bg-emerald-50/60 border border-emerald-100">
                          <span className="text-slate-500 block">Wheel Spoke Clearance</span>
                          <span className="font-mono font-bold text-emerald-800 text-xs">
                            {pkg.estimatedSpokeClearanceMm.toFixed(1)} mm
                          </span>
                        </div>
                      </div>

                      {/* Thermal Duty Note */}
                      <div className="mt-2 text-[10.5px] text-slate-600 flex items-start gap-1">
                        <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                        <span>{pkg.thermalEnvelopeNote}</span>
                      </div>
                    </div>

                    {/* Action button */}
                    <button
                      type="button"
                      onClick={() => handleApply(pkg)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-semibold rounded shadow-2xs transition-colors cursor-pointer mt-2 ${
                        isJustApplied
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      {isJustApplied ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Applied to Bell &amp; Bracket!</span>
                        </>
                      ) : (
                        <>
                          <Wrench className="w-3.5 h-3.5" />
                          <span>Apply This Combination</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
