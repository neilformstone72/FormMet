import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  CircleDot,
  Download,
  FileCode2,
  FileSpreadsheet,
  Layers,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  DEFAULT_TOOLING_PROFILES,
  formatTubeToolingName,
  getMaterialById,
  MATERIAL_DATABASE,
} from '../data/materials';
import { TubeToolingProfile, UnitSystem } from '../types/engineering';
import {
  evaluateRotaryDieAnalysis,
  fitEmpiricalSpringbackCalibration,
  RotaryDieCompleteAnalysis,
} from '../utils/rotaryDieSpringbackMath';
import {
  exportRotaryDieSetupCardPDF,
  exportRotaryDieSetupCSV,
} from '../utils/rotaryDieExporters';
import {
  loadShopMachineLibrary,
  SHOP_MACHINE_LIBRARY_EVENT,
  ShopRotaryBenderProfile,
  upsertShopRotaryBenderProfile,
} from '../utils/shopMachineLibrary';
import { buildRotaryDieEquations } from '../utils/equationsCatalog';
import { EquationsVerifierDrawer } from './EquationsVerifierDrawer';

interface RotaryDieSpringbackWorkspaceProps {
  unit: UnitSystem;
  tubeOdMm: number;
  wallThicknessMm: number;
  centerlineRadiusMm: number;
  materialId: string;
  calibratedScale: number;
  slackOffsetDeg: number;
  activeProfileId?: string;
  toolingProfiles: TubeToolingProfile[];
  onApplyProfile: (profile: TubeToolingProfile) => void;
  onSaveProfile: (profile: TubeToolingProfile) => void;
  onDeleteProfile: (profileId: string) => void;
  onUpdateCalibration: (scale: number, slackDeg: number) => void;
}

export const RotaryDieSpringbackWorkspace: React.FC<RotaryDieSpringbackWorkspaceProps> = ({
  unit,
  tubeOdMm,
  wallThicknessMm,
  centerlineRadiusMm,
  materialId,
  calibratedScale,
  slackOffsetDeg,
  activeProfileId,
  toolingProfiles,
  onApplyProfile,
  onSaveProfile,
  onDeleteProfile,
  onUpdateCalibration,
}) => {
  const [selectedManufacturer, setSelectedManufacturer] = useState<string>('all');
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [customDieName, setCustomDieName] = useState('');
  const [calPulled1, setCalPulled1] = useState(95);
  const [calMeasured1, setCalMeasured1] = useState(90);
  const [useTwoPoint, setUseTwoPoint] = useState(true);
  const [calPulled2, setCalPulled2] = useState(48);
  const [calMeasured2, setCalMeasured2] = useState(45);
  const [shopBenders, setShopBenders] = useState<ShopRotaryBenderProfile[]>(
    () => loadShopMachineLibrary().rotaryBenders
  );

  React.useEffect(() => {
    const sync = () => setShopBenders(loadShopMachineLibrary().rotaryBenders);
    window.addEventListener(SHOP_MACHINE_LIBRARY_EVENT, sync);
    return () => window.removeEventListener(SHOP_MACHINE_LIBRARY_EVENT, sync);
  }, []);

  const s = unit === 'in' ? 1 / 25.4 : 1;
  const uLabel = unit === 'in' ? 'in' : 'mm';
  const fmt = (mm: number, d = unit === 'in' ? 3 : 1) => (mm * s).toFixed(d);

  const activeProf = toolingProfiles.find((p) => p.id === activeProfileId);

  const analysis: RotaryDieCompleteAnalysis = useMemo(() => {
    return evaluateRotaryDieAnalysis(
      tubeOdMm,
      wallThicknessMm,
      centerlineRadiusMm,
      materialId,
      calibratedScale,
      slackOffsetDeg,
      activeProfileId,
      activeProf?.name ?? 'Custom Rotary Die'
    );
  }, [tubeOdMm, wallThicknessMm, centerlineRadiusMm, materialId, calibratedScale, slackOffsetDeg, activeProfileId, activeProf]);

  const rotaryEquations = useMemo(
    () => buildRotaryDieEquations(analysis, unit),
    [analysis, unit]
  );

  const filteredProfiles = useMemo(() => {
    if (selectedManufacturer === 'all') return toolingProfiles;
    return toolingProfiles.filter((p) => p.manufacturer === selectedManufacturer);
  }, [toolingProfiles, selectedManufacturer]);

  const handleFitCalibration = () => {
    const points = [{ pulledDeg: calPulled1, measuredDeg: calMeasured1 }];
    if (useTwoPoint) {
      points.push({ pulledDeg: calPulled2, measuredDeg: calMeasured2 });
    }
    const res = fitEmpiricalSpringbackCalibration({
      odMm: tubeOdMm,
      wallMm: wallThicknessMm,
      clrMm: centerlineRadiusMm,
      materialId,
      points,
    });
    onUpdateCalibration(res.springbackScale, res.baseOffsetDeg);
  };

  const handleSaveCustomProfile = () => {
    const trimmed = customDieName.trim();
    if (!trimmed) return;
    const newProf: TubeToolingProfile = {
      id: `custom-die-${Date.now()}`,
      name: trimmed,
      clrMm: centerlineRadiusMm,
      minClampStraightMm: analysis.die.minClampLengthMm,
      dieStartOffsetMm: 0,
      mandrelType: analysis.mandrelWiper.mandrelType === 'none' ? 'none' : analysis.mandrelWiper.mandrelType === 'plug' ? 'plug' : 'ball',
      springbackScale: calibratedScale,
      baseOffsetDeg: slackOffsetDeg,
      materialId,
      manufacturer: 'Custom',
      tubeOdMm,
      tubeShape: 'round',
      notes: `Custom die for ${fmt(tubeOdMm)} ${uLabel} OD at ${fmt(centerlineRadiusMm)} ${uLabel} CLR`,
    };
    onSaveProfile(newProf);
    upsertShopRotaryBenderProfile({
      id: `shop-${newProf.id}`,
      name: trimmed,
      manufacturer: 'Custom',
      tubeOdMm,
      wallThicknessMm,
      clrMm: centerlineRadiusMm,
      minClampStraightMm: analysis.die.minClampLengthMm,
      mandrelType: newProf.mandrelType,
      springbackScale: calibratedScale,
      slackOffsetDeg,
      materialId,
      notes: newProf.notes,
    });
    setCustomDieName('');
    setShowSaveModal(false);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-6">
      {/* Top Header Row with Die Selector and Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <CircleDot className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">
              Rotary Draw Bender Die Tooling &amp; Elastic-Plastic Springback Engine
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Exact solid mechanics formulation [Δκ = Mp / (E·I)] for die blank turning, clamp lengths, internal mandrel/wiper sizing, and overbend dials
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportRotaryDieSetupCardPDF(analysis, unit)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer transition-colors"
            title="Download printable A4/Letter Rotary Bender Setup Card PDF"
          >
            <Printer className="w-3.5 h-3.5 text-amber-600" />
            Printable Setup Card
          </button>
          <button
            type="button"
            onClick={() => exportRotaryDieSetupCSV(analysis, unit)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer transition-colors"
            title="Export angle compensation lookup table as CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setShowSaveModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer transition-colors"
            title="Save current setup as custom die profile"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            Save Profile
          </button>
        </div>
      </div>

      {/* Save Profile Modal Drawer */}
      {showSaveModal && (
        <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-lg flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-[280px]">
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Save Current Tooling &amp; Calibrated Springback
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="e.g. JD2 1.75x5.5 4130 Cage Die"
                value={customDieName}
                onChange={(e) => setCustomDieName(e.target.value)}
                className="flex-1 px-2.5 py-1 text-xs bg-white border border-slate-300 rounded"
              />
              <button
                type="button"
                onClick={handleSaveCustomProfile}
                className="px-3 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
              >
                Save Die
              </button>
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="px-2 py-1 text-xs text-slate-600 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
          <div className="text-[11px] text-slate-600 font-mono">
            CLR: {fmt(centerlineRadiusMm)} {uLabel} · Scale: {calibratedScale.toFixed(2)}× · Slack: {slackOffsetDeg > 0 ? '+' : ''}{slackOffsetDeg.toFixed(1)}°
          </div>
        </div>
      )}

      {/* Shared Shop Machine Library Quick-Apply */}
      {shopBenders.length > 0 && (
        <div className="bg-amber-50/60 border border-amber-200 rounded-lg px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-amber-900 inline-flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5 text-amber-600" />
            Shared Shop Rotary Benders:
          </span>
          <select
            defaultValue=""
            onChange={(e) => {
              const sb = shopBenders.find((b) => b.id === e.target.value);
              if (!sb) return;
              const allowedManufacturers: Array<NonNullable<TubeToolingProfile['manufacturer']>> = [
                'JD2',
                'Pro-Tools',
                'Baileigh',
                'Rogue Fab',
                'Mittler Bros',
                'FIA / European',
                'Custom',
              ];
              const mfg: TubeToolingProfile['manufacturer'] = allowedManufacturers.includes(
                sb.manufacturer as NonNullable<TubeToolingProfile['manufacturer']>
              )
                ? (sb.manufacturer as TubeToolingProfile['manufacturer'])
                : 'Custom';
              onApplyProfile({
                id: sb.id,
                name: sb.name,
                clrMm: sb.clrMm,
                minClampStraightMm: sb.minClampStraightMm,
                dieStartOffsetMm: 0,
                mandrelType: sb.mandrelType,
                springbackScale: sb.springbackScale,
                baseOffsetDeg: sb.slackOffsetDeg,
                materialId: sb.materialId,
                manufacturer: mfg,
                tubeOdMm: sb.tubeOdMm,
                tubeShape: 'round',
                notes: sb.notes,
              });
            }}
            className="rounded border border-amber-300 bg-white px-2.5 py-1 text-xs text-slate-900"
          >
            <option value="">Load from Shop Library ({shopBenders.length})…</option>
            {shopBenders.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} — Ø{fmt(b.tubeOdMm)} / CLR {fmt(b.clrMm)} {uLabel} ({b.springbackScale.toFixed(2)}×)
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Die Manufacturer Filter & Quick Preset Selector */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-700 mr-1">Brand:</span>
            {(['all', 'JD2', 'Pro-Tools', 'Baileigh', 'Rogue Fab', 'FIA / European', 'Mittler Bros', 'Custom'] as const).map((mfg) => (
              <button
                key={mfg}
                type="button"
                onClick={() => setSelectedManufacturer(mfg)}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                  selectedManufacturer === mfg
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {mfg === 'all' ? 'All Brands' : mfg}
              </button>
            ))}
          </div>

          <div className="text-xs font-mono text-slate-500">
            {filteredProfiles.length} profiles available
          </div>
        </div>

        {/* Die Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[220px] overflow-y-auto pr-1">
          {filteredProfiles.map((p) => {
            const isSelected = activeProfileId === p.id;
            const isCustom = !DEFAULT_TOOLING_PROFILES.some((d) => d.id === p.id);
            return (
              <div
                key={p.id}
                onClick={() => onApplyProfile(p)}
                className={`p-2.5 rounded-md border text-xs cursor-pointer transition-colors flex flex-col justify-between gap-1.5 ${
                  isSelected
                    ? 'bg-blue-50 border-blue-400 ring-1 ring-blue-400'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-slate-900 truncate">{p.name}</div>
                  {isCustom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteProfile(p.id);
                      }}
                      className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer"
                      title="Delete custom profile"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-600">
                  <span>CLR {fmt(p.clrMm)} {uLabel}</span>
                  <span>Grip {fmt(p.minClampStraightMm)} {uLabel}</span>
                  <span className="text-blue-700 font-semibold">{p.springbackScale.toFixed(2)}×</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3 Main Engineering Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Card 1: Die Set Machining & Tooling Geometry */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                Die Set Machining &amp; Tooling Specs
              </span>
              <span className="text-[11px] font-mono text-blue-700 font-semibold">
                {analysis.die.clrOverDRatio}×D Ratio
              </span>
            </div>

            <div className="space-y-2 pt-2 text-xs font-mono tabular-nums">
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-600 font-sans">Centerline Radius (CLR)</span>
                <strong className="text-slate-900">{fmt(analysis.die.clrMm)} {uLabel}</strong>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-600 font-sans">Die Blank Outside Diameter</span>
                <strong className="text-blue-700">{fmt(analysis.die.dieBlankOdMm)} {uLabel}</strong>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-600 font-sans">Groove Radius (+0.15 mm clearance)</span>
                <span className="text-slate-800">R {fmt(analysis.die.grooveRadiusMm)} {uLabel}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-600 font-sans">Groove Depth / Tangent Lip</span>
                <span className="text-slate-800">{fmt(analysis.die.grooveDepthMm)} / {fmt(analysis.die.tangentLipHeightMm)} {uLabel}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-600 font-sans">Min Clamp Straight Grip</span>
                <strong className="text-emerald-700">{fmt(analysis.die.minClampLengthMm)} {uLabel}</strong>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-600 font-sans">Pressure Die Slide Length</span>
                <span className="text-slate-800">{fmt(analysis.die.minPressureDieLengthMm)} {uLabel}</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-600 font-sans">Center Spindle Drive Bore</span>
                <span className="text-slate-800">Ø{fmt(analysis.die.driveBoreDiaMm)} {uLabel} (PCD {fmt(analysis.die.drivePinPcdMm)})</span>
              </div>
            </div>
          </div>

          <div className="p-2.5 bg-white border border-slate-200 rounded text-[11px] text-slate-600 leading-snug">
            <strong>Toolmaking Guide:</strong> Turn the radius die blank to Ø{fmt(analysis.die.dieBlankOdMm)} {uLabel}. Form groove with a ground form tool to R{fmt(analysis.die.grooveRadiusMm)} {uLabel} to prevent tube wall crushing.
          </div>
        </div>

        {/* Card 2: Mandrel & Wiper Tooling Matrix */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                Mandrel &amp; Wiper Tooling Selection
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                  analysis.mandrelWiper.severityIndex < 15
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : analysis.mandrelWiper.severityIndex < 35
                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                      : 'bg-red-100 text-red-800 border border-red-300'
                }`}
              >
                Severity S={analysis.mandrelWiper.severityIndex}
              </span>
            </div>

            <div className="space-y-2 pt-2 text-xs font-mono tabular-nums">
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-600 font-sans">Mandrel Tooling Need</span>
                <strong className="text-slate-900 uppercase">{analysis.mandrelWiper.mandrelType}</strong>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-600 font-sans">Mandrel Shank OD</span>
                <span className="text-slate-800">Ø{fmt(analysis.mandrelWiper.mandrelShankDiaMm)} {uLabel}</span>
              </div>
              {analysis.mandrelWiper.ballCount > 0 && (
                <>
                  <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                    <span className="text-slate-600 font-sans">Flexible Balls / Diameter</span>
                    <span className="text-slate-800">{analysis.mandrelWiper.ballCount} ball(s) · Ø{fmt(analysis.mandrelWiper.mandrelBallDiaMm)} {uLabel}</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                    <span className="text-slate-600 font-sans">Ball Pitch</span>
                    <span className="text-slate-800">{fmt(analysis.mandrelWiper.ballPitchMm)} {uLabel}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-600 font-sans">Mandrel Lead Ahead of SOB</span>
                <strong className="text-blue-700">+{fmt(analysis.mandrelWiper.mandrelNoseProjectionMm)} {uLabel}</strong>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-600 font-sans">Wiper Die Requirement</span>
                <strong className={analysis.mandrelWiper.wiperRequired ? 'text-amber-700' : 'text-slate-700'}>
                  {analysis.mandrelWiper.wiperRequired ? 'Mandatory (1.0° Rake)' : 'Optional / Low Wrinkle'}
                </strong>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-600 font-sans">Extrados Thinning / Intrados</span>
                <span className="text-slate-800">-{analysis.springback.extradosThinningPct}% / +{analysis.springback.intradosThickeningPct}%</span>
              </div>
            </div>
          </div>

          <div className="p-2.5 bg-white border border-slate-200 rounded text-[11px] text-slate-600 leading-snug">
            <strong>Recommended Material:</strong> {analysis.mandrelWiper.recommendedWiperMaterial}.
          </div>
        </div>

        {/* Card 3: Elastic-Plastic Springback & Empirical Calibration */}
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                Springback Physics &amp; Calibration
              </span>
              <span className="text-[11px] font-mono text-emerald-700 font-semibold">
                Ks = {analysis.springback.effectiveKs.toFixed(4)}
              </span>
            </div>

            <div className="space-y-2 pt-2 text-xs font-mono tabular-nums">
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-600 font-sans">Theoretical Springback Fraction</span>
                <span className="text-slate-800">{(analysis.springback.theoreticalSpringbackPerDeg * 100).toFixed(2)}% / deg</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-600 font-sans">Spring-Open Relaxed Radius</span>
                <strong className="text-blue-700">{fmt(analysis.springback.springOpenRadiusMm)} {uLabel}</strong>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-600 font-sans">Radius Growth (ΔR)</span>
                <span className="text-amber-700">+{fmt(analysis.springback.radiusGrowthMm)} {uLabel}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-600 font-sans">Calibrated Slope Multiplier</span>
                <strong className="text-slate-900">{calibratedScale.toFixed(2)}×</strong>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-600 font-sans">Machine Slack / Pre-Load Offset</span>
                <strong className="text-slate-900">{slackOffsetDeg > 0 ? '+' : ''}{slackOffsetDeg.toFixed(1)}°</strong>
              </div>
            </div>
          </div>

          {/* Test Bend Empirical Calibration Form */}
          <div className="p-3 bg-white border border-slate-200 rounded-md space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800 text-[11px]">Empirical Test Coupon Fit</span>
              <button
                type="button"
                onClick={() => setUseTwoPoint((v) => !v)}
                className="text-[10px] text-blue-600 hover:text-blue-800 font-medium cursor-pointer"
              >
                {useTwoPoint ? '2-Point (Switch 1-Pt)' : '1-Point (Switch 2-Pt)'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <label className="text-slate-500 block">Test 1 Pulled (°)</label>
                <input
                  type="number"
                  step={0.5}
                  value={calPulled1}
                  onChange={(e) => setCalPulled1(Number(e.target.value))}
                  className="w-full px-2 py-0.5 border border-slate-300 rounded font-mono"
                />
              </div>
              <div>
                <label className="text-slate-500 block">Final Relaxed (°)</label>
                <input
                  type="number"
                  step={0.5}
                  value={calMeasured1}
                  onChange={(e) => setCalMeasured1(Number(e.target.value))}
                  className="w-full px-2 py-0.5 border border-slate-300 rounded font-mono"
                />
              </div>
            </div>

            {useTwoPoint && (
              <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-slate-100">
                <div>
                  <label className="text-slate-500 block">Test 2 Pulled (°)</label>
                  <input
                    type="number"
                    step={0.5}
                    value={calPulled2}
                    onChange={(e) => setCalPulled2(Number(e.target.value))}
                    className="w-full px-2 py-0.5 border border-slate-300 rounded font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block">Final Relaxed (°)</label>
                  <input
                    type="number"
                    step={0.5}
                    value={calMeasured2}
                    onChange={(e) => setCalMeasured2(Number(e.target.value))}
                    className="w-full px-2 py-0.5 border border-slate-300 rounded font-mono"
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleFitCalibration}
              className="w-full py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer transition-colors shadow-xs"
            >
              Fit Empirical Springback Curve
            </button>
          </div>
        </div>
      </div>

      {/* Comprehensive Angle Compensation Lookup Table */}
      <div className="border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Angle-by-Angle Pull / Dial Compensation Lookup Table
            </h3>
            <p className="text-xs text-slate-500">
              Set your bender's degree ring / stop dial to the Pull Angle to release cleanly at the Target Angle
            </p>
          </div>
          <span className="text-xs font-mono text-blue-700 font-semibold">
            {analysis.materialName} ({analysis.yieldMPa} MPa)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100/70 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Target Bend Angle</th>
                <th className="px-3 py-2.5 font-semibold text-right">Pull / Stop Dial Setting</th>
                <th className="px-3 py-2.5 font-semibold text-right">Springback Drop</th>
                <th className="px-3 py-2.5 font-semibold text-right">Relaxed Centerline Radius</th>
                <th className="px-3 py-2.5 font-semibold text-right">Radius Growth (ΔR)</th>
                <th className="px-3 py-2.5 font-semibold text-right">Loaded Arc Length</th>
                <th className="px-4 py-2.5 font-semibold text-right">Chord (SOB to EOB)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              {analysis.angleTable.map((row) => (
                <tr key={row.targetAngleDeg} className="hover:bg-slate-50">
                  <td className="px-4 py-2 font-bold text-slate-900">{row.targetAngleDeg.toFixed(0)}°</td>
                  <td className="px-3 py-2 text-right font-bold text-amber-700">
                    {row.overbendAngleDeg.toFixed(1)}°
                  </td>
                  <td className="px-3 py-2 text-right text-slate-600">
                    -{row.springbackDropDeg.toFixed(1)}°
                  </td>
                  <td className="px-3 py-2 text-right text-blue-700 font-semibold">
                    {fmt(row.relaxedRadiusMm)} {uLabel}
                  </td>
                  <td className="px-3 py-2 text-right text-amber-600">
                    +{fmt(row.relaxedRadiusMm - analysis.die.clrMm)} {uLabel}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-700">
                    {fmt(row.loadedArcLengthMm)} {uLabel}
                  </td>
                  <td className="px-4 py-2 text-right text-slate-900">
                    {fmt(row.chordLengthMm)} {uLabel}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <EquationsVerifierDrawer
        title="Rotary Die & Elastic-Plastic Springback Equations"
        subtitle="Hollow tube I & Zp, Δκ = σy·Zp/(E·I), spring-open radius, wall thinning & die blank OD"
        equations={rotaryEquations}
      />
    </div>
  );
};
