import React, { useMemo, useState } from 'react';
import {
  DEFAULT_SHEET_TOOLING_PROFILES,
  DEFAULT_TOOLING_PROFILES,
  formatSheetToolingName,
  formatTubeToolingName,
  MATERIAL_DATABASE,
  mergeTubeToolingProfiles,
  STANDARD_TUBE_PRESETS,
} from '../data/materials';
import {
  SheetToolingProfile,
  TubeToolingProfile,
  UnitSystem,
} from '../types/engineering';
import {
  convertModulusFromGPa,
  convertStressFromMPa,
  modulusUnitLabel,
  stressUnitLabel,
} from '../utils/units';
import { StockWeightPanel } from './StockWeightPanel';
import { HeatTreatFlamePanel } from './HeatTreatFlamePanel';

interface MaterialSpecViewProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  onApplyMaterialToSheet: (materialId: string) => void;
  onApplyMaterialToRolling?: (materialId: string) => void;
  onApplyMaterialToShrinkStretch?: (materialId: string) => void;
  onApplyMaterialToPanelForming?: (materialId: string) => void;
  onApplyMaterialToBracket?: (materialId: string) => void;
  onApplyMaterialToTube: (materialId: string) => void;
  onApplyTubeToJoint: (presetIdx: number) => void;
  onApplyTubeToolingProfile?: (profile: TubeToolingProfile) => void;
  onApplySheetToolingProfile?: (profile: SheetToolingProfile) => void;
}

const SHEET_GAUGES = [
  { gauge: '20 ga', steelMm: 0.91, steelIn: 0.0359, aluMm: 0.81, aluIn: 0.032 },
  { gauge: '18 ga', steelMm: 1.21, steelIn: 0.0478, aluMm: 1.02, aluIn: 0.0403 },
  { gauge: '16 ga', steelMm: 1.52, steelIn: 0.0598, aluMm: 1.29, aluIn: 0.0508 },
  { gauge: '14 ga', steelMm: 1.9, steelIn: 0.0747, aluMm: 1.63, aluIn: 0.0641 },
  { gauge: '12 ga', steelMm: 2.66, steelIn: 0.1046, aluMm: 2.05, aluIn: 0.0808 },
  { gauge: '11 ga', steelMm: 3.04, steelIn: 0.1196, aluMm: 2.31, aluIn: 0.0907 },
  { gauge: '10 ga', steelMm: 3.42, steelIn: 0.1345, aluMm: 2.59, aluIn: 0.1019 },
  { gauge: '3/16"', steelMm: 4.76, steelIn: 0.1875, aluMm: 4.76, aluIn: 0.1875 },
  { gauge: '1/4"', steelMm: 6.35, steelIn: 0.25, aluMm: 6.35, aluIn: 0.25 },
];

export const MaterialSpecView: React.FC<MaterialSpecViewProps> = ({
  unit,
  onUnitChange,
  onApplyMaterialToSheet,
  onApplyMaterialToRolling,
  onApplyMaterialToShrinkStretch,
  onApplyMaterialToPanelForming,
  onApplyMaterialToBracket,
  onApplyMaterialToTube,
  onApplyTubeToJoint,
  onApplyTubeToolingProfile,
  onApplySheetToolingProfile,
}) => {
  const [activeSection, setActiveSection] = useState<'specs' | 'stock-weight' | 'heat-treat'>('specs');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const tubeProfiles = useMemo<TubeToolingProfile[]>(() => {
    try {
      const raw = window.localStorage.getItem('formmet.tubeTooling.v1');
      if (!raw) return DEFAULT_TOOLING_PROFILES;
      return mergeTubeToolingProfiles(JSON.parse(raw));
    } catch {
      return DEFAULT_TOOLING_PROFILES;
    }
  }, []);

  const sheetProfiles = useMemo<SheetToolingProfile[]>(() => {
    try {
      const raw = window.localStorage.getItem('formmet.sheetTooling.v1');
      if (!raw) return DEFAULT_SHEET_TOOLING_PROFILES;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_SHEET_TOOLING_PROFILES;
    } catch {
      return DEFAULT_SHEET_TOOLING_PROFILES;
    }
  }, []);

  const categories = ['All', 'Carbon Steel', 'Stainless Steel', 'Aluminum', 'Alloy Steel', 'Titanium', 'Copper & Brass'];
  const filteredMaterials =
    categoryFilter === 'All'
      ? MATERIAL_DATABASE
      : MATERIAL_DATABASE.filter((m) => m.category === categoryFilter);

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Engineering Material Specifications &amp; Stock Weight Estimator
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Mechanical properties, K-factors, sheet gauges, pipe schedules &amp; quick bar/tube/RHS/plate weight &amp; offcut calculator
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-md border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveSection('specs')}
              className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                activeSection === 'specs'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Material Specs &amp; Tables
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('stock-weight')}
              className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                activeSection === 'stock-weight'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Stock Weight &amp; Offcuts
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('heat-treat')}
              className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                activeSection === 'heat-treat'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Heat-Treat &amp; Flame Wedge
            </button>
          </div>

          {activeSection === 'specs' && (
            <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          <div
            role="group"
            aria-label="Unit system"
            className="flex items-center bg-slate-100 p-1 rounded-md border border-slate-200"
          >
            {(
              [
                { id: 'mm', label: 'Metric (mm)' },
                { id: 'in', label: 'Imperial (in)' },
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

      {activeSection === 'stock-weight' ? (
        <StockWeightPanel unit={unit} />
      ) : activeSection === 'heat-treat' ? (
        <HeatTreatFlamePanel unit={unit} />
      ) : (
      <>
      {/* Material Mechanical & K-Factor Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            Alloy Mechanical Properties &amp; Default K-Factors
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Alloy / Material</th>
                <th className="px-3 py-2.5 font-semibold">Grade</th>
                <th className="px-3 py-2.5 font-semibold text-right">
                  UTS ({stressUnitLabel(unit)})
                </th>
                <th className="px-3 py-2.5 font-semibold text-right">
                  Yield ({stressUnitLabel(unit)})
                </th>
                <th className="px-3 py-2.5 font-semibold text-right">
                  E ({modulusUnitLabel(unit)})
                </th>
                <th className="px-3 py-2.5 font-semibold text-right">K (Air)</th>
                <th className="px-3 py-2.5 font-semibold text-right">K (Bottom)</th>
                <th className="px-3 py-2.5 font-semibold text-right">K (Coin)</th>
                <th className="px-3 py-2.5 font-semibold text-right">Min R</th>
                <th className="px-4 py-2.5 font-semibold text-right">Load Into</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredMaterials.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-medium text-slate-900">{m.name}</td>
                  <td className="px-3 py-2.5 font-mono text-slate-600">{m.grade}</td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-right text-slate-900">
                    {convertStressFromMPa(m.utsMPa, unit).toFixed(unit === 'in' ? 1 : 0)}
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-right text-slate-700">
                    {convertStressFromMPa(m.yieldMPa, unit).toFixed(unit === 'in' ? 1 : 0)}
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-right text-slate-700">
                    {convertModulusFromGPa(m.elasticModulusGPa, unit).toFixed(unit === 'in' ? 1 : 0)}
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-right text-blue-700 font-semibold">
                    {m.defaultKFactorAir.toFixed(2)}
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-right text-slate-700">
                    {m.defaultKFactorBottom.toFixed(2)}
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-right text-slate-700">
                    {m.defaultKFactorCoin.toFixed(2)}
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-right text-amber-700">
                    {m.minBendRadiusMultiplier.toFixed(1)}×T
                  </td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={() => onApplyMaterialToSheet(m.id)}
                      className="px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded cursor-pointer"
                    >
                      Sheet
                    </button>
                    {onApplyMaterialToRolling && (
                      <button
                        type="button"
                        onClick={() => onApplyMaterialToRolling(m.id)}
                        className="px-2 py-1 text-[11px] font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded cursor-pointer"
                      >
                        Roll
                      </button>
                    )}
                    {onApplyMaterialToShrinkStretch && (
                      <button
                        type="button"
                        onClick={() => onApplyMaterialToShrinkStretch(m.id)}
                        className="px-2 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded cursor-pointer"
                      >
                        Jaw
                      </button>
                    )}
                    {onApplyMaterialToPanelForming && (
                      <button
                        type="button"
                        onClick={() => onApplyMaterialToPanelForming(m.id)}
                        className="px-2 py-1 text-[11px] font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded cursor-pointer"
                      >
                        Panel
                      </button>
                    )}
                    {onApplyMaterialToBracket && (
                      <button
                        type="button"
                        onClick={() => onApplyMaterialToBracket(m.id)}
                        className="px-2 py-1 text-[11px] font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 rounded cursor-pointer"
                      >
                        Bracket
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onApplyMaterialToTube(m.id)}
                      className="px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                    >
                      Tube
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Two-Column Reference: Sheet Gauges + Standard Tube Sizes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Sheet Metal Gauge Thickness &amp; Recommended V-Die (8×T)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2 font-semibold">Gauge</th>
                  <th className="px-3 py-2 font-semibold text-right">Steel ({unit})</th>
                  <th className="px-3 py-2 font-semibold text-right">Aluminum ({unit})</th>
                  <th className="px-4 py-2 font-semibold text-right">Steel 8T V-Die</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                {SHEET_GAUGES.map((g) => (
                  <tr key={g.gauge} className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-semibold text-slate-900">{g.gauge}</td>
                    <td className="px-3 py-2 text-right text-slate-700">
                      {unit === 'in' ? `${g.steelIn.toFixed(4)} in` : `${g.steelMm.toFixed(2)} mm`}
                    </td>
                    <td className="px-3 py-2 text-right text-slate-700">
                      {unit === 'in' ? `${g.aluIn.toFixed(4)} in` : `${g.aluMm.toFixed(2)} mm`}
                    </td>
                    <td className="px-4 py-2 text-right font-semibold text-blue-700">
                      {unit === 'in'
                        ? `${(g.steelIn * 8).toFixed(3)} in`
                        : `${(g.steelMm * 8).toFixed(1)} mm`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Standard Pipe, Structural RHS &amp; Elliptical Profiles
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2 font-semibold">Profile</th>
                  <th className="px-3 py-2 font-semibold">Shape</th>
                  <th className="px-3 py-2 font-semibold text-right">Dimensions ({unit})</th>
                  <th className="px-4 py-2 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {STANDARD_TUBE_PRESETS.map((p, idx) => {
                  const sc = unit === 'in' ? 1 / 25.4 : 1;
                  const dec = unit === 'in' ? 3 : 2;
                  return (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-medium text-slate-900">
                        {unit === 'in' ? p.labelIn : p.labelMm}
                      </td>
                      <td className="px-3 py-2 capitalize text-slate-600">{p.shape}</td>
                      <td className="px-3 py-2 font-mono tabular-nums text-right text-slate-700">
                        {(p.height * sc).toFixed(dec)} × {(p.width * sc).toFixed(dec)} ×{' '}
                        {(p.wall * sc).toFixed(dec)}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => onApplyTubeToJoint(idx)}
                          className="px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded cursor-pointer whitespace-nowrap"
                        >
                          Use as Branch
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Saved Springback & Tooling Profiles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Tube Rotary-Draw Die &amp; Springback Profiles
            </h2>
            <span className="text-[11px] font-mono text-slate-500">
              {tubeProfiles.length} saved curves
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2 font-semibold">Die / Machine Setup</th>
                  <th className="px-3 py-2 font-semibold text-right">CLR ({unit})</th>
                  <th className="px-3 py-2 font-semibold text-right">Curve (Scale / Offset)</th>
                  <th className="px-4 py-2 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {tubeProfiles.map((tp) => {
                  const sc = unit === 'in' ? 1 / 25.4 : 1;
                  const dec = unit === 'in' ? 2 : 1;
                  return (
                    <tr key={tp.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2">
                        <div className="font-medium text-slate-900">
                          {formatTubeToolingName(tp, unit)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Clamp {(tp.minClampStraightMm * sc).toFixed(dec)} {unit} · Mandrel {tp.mandrelType}
                        </div>
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-right text-slate-700">
                        {(tp.clrMm * sc).toFixed(dec)}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-right text-blue-700 font-semibold">
                        {tp.springbackScale.toFixed(2)}× + {(tp.baseOffsetDeg ?? 0).toFixed(1)}°
                      </td>
                      <td className="px-4 py-2 text-right">
                        {onApplyTubeToolingProfile && (
                          <button
                            type="button"
                            onClick={() => onApplyTubeToolingProfile(tp)}
                            className="px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded cursor-pointer whitespace-nowrap"
                          >
                            Load Die
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Press-Brake &amp; Folder Springback Profiles
            </h2>
            <span className="text-[11px] font-mono text-slate-500">
              {sheetProfiles.length} saved setups
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2 font-semibold">Punch &amp; Die Profile</th>
                  <th className="px-3 py-2 font-semibold">Process</th>
                  <th className="px-3 py-2 font-semibold text-right">V-Die / R<sub>i</sub> ({unit})</th>
                  <th className="px-3 py-2 font-semibold text-right">Springback</th>
                  <th className="px-4 py-2 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {sheetProfiles.map((sp) => {
                  const sc = unit === 'in' ? 1 / 25.4 : 1;
                  const dec = unit === 'in' ? 3 : 1;
                  return (
                    <tr key={sp.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2 font-medium text-slate-900">
                        {formatSheetToolingName(sp, unit)}
                      </td>
                      <td className="px-3 py-2 capitalize text-slate-600">{sp.process}</td>
                      <td className="px-3 py-2 font-mono tabular-nums text-right text-slate-700">
                        {(sp.vDieOpeningMm * sc).toFixed(dec)} / {(sp.insideRadiusMm * sc).toFixed(dec)}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-right text-blue-700 font-semibold">
                        {sp.springbackScale.toFixed(2)}×
                      </td>
                      <td className="px-4 py-2 text-right">
                        {onApplySheetToolingProfile && (
                          <button
                            type="button"
                            onClick={() => onApplySheetToolingProfile(sp)}
                            className="px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded cursor-pointer whitespace-nowrap"
                          >
                            Load Brake
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Governing Equations */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">
          Governing Engineering Equations Used by FormMet
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs text-slate-600 leading-relaxed">
          <div className="space-y-1.5">
            <h3 className="font-semibold text-slate-900">Sheet Metal Bending</h3>
            <p className="font-mono text-[11px] text-slate-800 bg-slate-50 p-2 rounded border border-slate-200">
              BA = (π / 180) · θ · (R<sub>i</sub> + K · T)
              <br />
              OSSB = tan(θ / 2) · (R<sub>i</sub> + T)
              <br />
              BD = 2 · OSSB − BA
            </p>
            <p>
              K-factor defines the radial fraction t/T where the neutral fiber experiences zero net longitudinal strain during bending.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-semibold text-slate-900">Tube Rotary Draw Bending</h3>
            <p className="font-mono text-[11px] text-slate-800 bg-slate-50 p-2 rounded border border-slate-200">
              Thinning % = D / (2 · CLR + D) × 100
              <br />
              Elongation % = (D / 2) / CLR × 100
              <br />
              Gain = 2 · CLR · tan(θ / 2) − Arc
            </p>
            <p>
              Mandrel necessity is evaluated from the Wall Factor (D/t) and Bend Ratio (CLR/D) to prevent intrados buckling and extrados fracture.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-semibold text-slate-900">3D Joint Profiling &amp; Bevel</h3>
            <p className="font-mono text-[11px] text-slate-800 bg-slate-50 p-2 rounded border border-slate-200">
              z(s) = [Z<sub>main</sub>(y(s)) − z<sub>0</sub>(s)] / sin(α) + g
              <br />
              β(s) = atan2(z<sub>outer</sub>(s) − z<sub>inner</sub>(s), t)
            </p>
            <p>
              Solves exact ray-surface intersections for both outer and inner branch walls, capturing true thickness bevel angles and ID fouling zones.
            </p>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  );
};
