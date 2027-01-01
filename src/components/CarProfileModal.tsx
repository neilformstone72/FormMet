import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  BookOpen,
  Car,
  Check,
  Copy,
  Download,
  FileText,
  FolderOpen,
  Link2,
  Plus,
  Receipt,
  RefreshCw,
  Trash2,
  Unlink,
  Upload,
  X,
} from 'lucide-react';
import { EscortEnginePreset, UnitSystem } from '../types/engineering';
import {
  CAR_PROFILE_PRESETS,
  CarDriveType,
  CarFuelType,
  CarProfile,
  createCarProfileFromPreset,
  downloadCarPackFile,
  downloadCarProfileFile,
  estimateBarrelInnerDiaMm,
  estimateTireRadiusMm,
  parseUploadedCarProfile,
} from '../utils/carProfileStorage';
import { SavedProjectRecord } from '../utils/projectStorage';
import { exportCarProfileSpecPDF } from '../utils/carProfilePdf';
import { FiringOrderType } from '../utils/raceRallyExtendedMath2';
import { TRANSMISSION_PRESETS } from '../utils/transmissionMath';
import { ESCORT_ENGINE_PRESET_OPTIONS } from '../utils/escortEngineMockups3d';
import { analyzeCarCornerWeights } from '../utils/carCornerWeightMath';

interface CarProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  unit: UnitSystem;
  profiles: CarProfile[];
  activeProfile: CarProfile;
  onUpdateProfile: (next: CarProfile) => void;
  onSelectProfile: (id: string) => void;
  onAddProfile: (profile: CarProfile) => void;
  onDuplicateProfile: (id: string) => void;
  onDeleteProfile: (id: string) => void;
  onSyncToAllCalculators: (profile: CarProfile) => void;
  projects?: SavedProjectRecord[];
  activeProjectId?: string;
  onSwitchProject?: (projectId: string) => void;
  onAssignProjectToCar?: (projectId: string, carId: string | undefined) => void;
  onAttachActiveQuote?: (carId: string) => void;
  onExportWorkshopPacket?: (profile: CarProfile) => void;
  onExportCompleteBuildPackZip?: (profile: CarProfile) => void;
}

export const CarProfileModal: React.FC<CarProfileModalProps> = ({
  isOpen,
  onClose,
  unit,
  profiles,
  activeProfile,
  onUpdateProfile,
  onSelectProfile,
  onAddProfile,
  onDuplicateProfile,
  onDeleteProfile,
  onSyncToAllCalculators,
  projects = [],
  activeProjectId,
  onSwitchProject,
  onAssignProjectToCar,
  onAttachActiveQuote,
  onExportWorkshopPacket,
  onExportCompleteBuildPackZip,
}) => {
  const [tab, setTab] = useState<'edit' | 'garage'>('edit');
  const [draft, setDraft] = useState<CarProfile>(activeProfile);
  const [syncedFlash, setSyncedFlash] = useState(false);
  const [importErr, setImportErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(activeProfile);
      setSyncedFlash(false);
      setImportErr(null);
    }
  }, [isOpen, activeProfile]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const setField = <K extends keyof CarProfile>(key: K, val: CarProfile[K]) => {
    const next: CarProfile = {
      ...draft,
      [key]: val,
      updatedAt: new Date().toISOString(),
    };
    setDraft(next);
    onUpdateProfile(next);
  };

  const handleSync = () => {
    onUpdateProfile(draft);
    onSyncToAllCalculators(draft);
    setSyncedFlash(true);
    setTimeout(() => setSyncedFlash(false), 2200);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportErr(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseUploadedCarProfile(text);
      if (!parsed) {
        setImportErr('Invalid car profile file. Please select a valid .car.json file.');
        return;
      }
      onAddProfile(parsed);
      setTab('edit');
    } catch {
      setImportErr('Unable to read the selected file.');
    }
  };

  const hpPerTonne = Math.round((draft.targetHp / Math.max(1, draft.vehicleMassKg)) * 1000);
  const cw = analyzeCarCornerWeights(draft);
  const frontKg = Math.round(cw.frontAxleKg);
  const rearKg = Math.round(cw.rearAxleKg);
  const isMeasuredCw = draft.cornerWeightMode === 'measured';

  const enableMeasuredCornerWeights = () => {
    const next: CarProfile = {
      ...draft,
      cornerWeightMode: 'measured',
      cornerFlKg: draft.cornerFlKg ?? Number((cw.flKg).toFixed(1)),
      cornerFrKg: draft.cornerFrKg ?? Number((cw.frKg).toFixed(1)),
      cornerRlKg: draft.cornerRlKg ?? Number((cw.rlKg).toFixed(1)),
      cornerRrKg: draft.cornerRrKg ?? Number((cw.rrKg).toFixed(1)),
      targetCrossWeightPct: draft.targetCrossWeightPct ?? 50.0,
      updatedAt: new Date().toISOString(),
    };
    setDraft(next);
    onUpdateProfile(next);
  };

  const setCornerWeightField = (
    key: 'cornerFlKg' | 'cornerFrKg' | 'cornerRlKg' | 'cornerRrKg',
    val: number
  ) => {
    const safeVal = Number.isFinite(val) && val > 0 ? val : 10;
    const next: CarProfile = {
      ...draft,
      cornerWeightMode: 'measured',
      cornerFlKg: draft.cornerFlKg ?? cw.flKg,
      cornerFrKg: draft.cornerFrKg ?? cw.frKg,
      cornerRlKg: draft.cornerRlKg ?? cw.rlKg,
      cornerRrKg: draft.cornerRrKg ?? cw.rrKg,
      [key]: safeVal,
      updatedAt: new Date().toISOString(),
    };
    setDraft(next);
    onUpdateProfile(next);
  };

  const seedCornersFromMass = () => {
    const total = Math.max(100, draft.vehicleMassKg || 940);
    const fFrac = Math.max(0.1, Math.min(0.9, (draft.staticFrontPct || 52) / 100));
    const fSide = Number(((total * fFrac) / 2).toFixed(1));
    const rSide = Number(((total * (1 - fFrac)) / 2).toFixed(1));
    const next: CarProfile = {
      ...draft,
      cornerFlKg: fSide,
      cornerFrKg: fSide,
      cornerRlKg: rSide,
      cornerRrKg: rSide,
      updatedAt: new Date().toISOString(),
    };
    setDraft(next);
    onUpdateProfile(next);
  };

  const syncMassFromMeasuredScales = () => {
    const next: CarProfile = {
      ...draft,
      vehicleMassKg: Math.round(cw.totalMassKg),
      staticFrontPct: Number(cw.frontPct.toFixed(1)),
      updatedAt: new Date().toISOString(),
    };
    setDraft(next);
    onUpdateProfile(next);
  };

  // Top-down SVG CG marker normalized inside chassis rectangle (front at top, left at left)
  const cgSvgY = 28 + (cw.cgFromFrontAxleMm / Math.max(1, draft.wheelbaseMm)) * 116;
  const meanTrackMm = Math.max(1, (draft.frontTrackMm + draft.rearTrackMm) / 2);
  // Positive lateral offset = Left side (smaller SVG X)
  const cgSvgX = 110 - Math.max(-44, Math.min(44, (cw.cgLateralOffsetMm / (meanTrackMm * 0.5)) * 44));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="car-profile-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-slate-50/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Car className="w-4 h-4" />
            </div>
            <div>
              <h2 id="car-profile-modal-title" className="text-sm sm:text-base font-bold text-slate-900">
                Active Car Profile &amp; Workshop Garage
              </h2>
              <p className="text-[11px] text-slate-500">
                Define vehicle specs once — push to Suspension &amp; 16 Engineering Calculators in one click.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex bg-slate-200/75 p-0.5 rounded-md">
              <button
                type="button"
                onClick={() => setTab('edit')}
                className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                  tab === 'edit' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Active Car Specs
              </button>
              <button
                type="button"
                onClick={() => setTab('garage')}
                className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                  tab === 'garage' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Garage &amp; Presets ({profiles.length})
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close car profile modal"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-200/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {tab === 'edit' ? (
            <>
              {/* Live Summary Ribbon */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Mass &amp; Split</div>
                  <div className="text-sm font-bold font-mono text-slate-900">
                    {cw.totalMassKg} kg ({cw.frontPct.toFixed(1)}% F)
                  </div>
                  <div className="text-[10.5px] text-slate-500">
                    F {frontKg} · R {rearKg} · L {cw.leftPct.toFixed(1)}% / R {cw.rightPct.toFixed(1)}%
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Power-to-Weight</div>
                  <div className="text-sm font-bold font-mono text-blue-700">{hpPerTonne} HP/tonne</div>
                  <div className="text-[10.5px] text-slate-500">
                    {draft.targetHp} HP · {draft.engineTorqueNm} Nm
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Hub &amp; Wheel</div>
                  <div className="text-sm font-bold font-mono text-slate-900">
                    {draft.hubNumStuds}×{draft.hubPcdMm} · {draft.wheelRimDiaIn}&quot;
                  </div>
                  <div className="text-[10.5px] text-slate-500">
                    Barrel Ø{draft.wheelBarrelInnerDiaMm} · Spoke {draft.wheelSpokeXClearanceMm} mm
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Drivetrain &amp; Brakes</div>
                  <div className="text-sm font-bold font-mono text-slate-900">
                    {draft.finalDrive}:1 · Ø{draft.frontDiscDiaMm}F
                  </div>
                  <div className="text-[10.5px] text-slate-500">
                    Redline {draft.redlineRpm} · Bias {draft.frontBrakeBiasPct}% F
                  </div>
                </div>
              </div>

              {/* Section 1: Vehicle Identity */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-1">
                  1. Vehicle &amp; Job Identity
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <label className="block sm:col-span-2">
                    <span className="text-[11px] font-semibold text-slate-600">Vehicle / Build Name</span>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => setField('name', e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Customer / Driver</span>
                    <input
                      type="text"
                      value={draft.customerOrDriver}
                      onChange={(e) => setField('customerOrDriver', e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Chassis / Job #</span>
                    <input
                      type="text"
                      value={draft.chassisNo}
                      onChange={(e) => setField('chassisNo', e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="text-[11px] font-semibold text-slate-600">Class / Championship / Regulations</span>
                    <input
                      type="text"
                      value={draft.classOrSeries}
                      onChange={(e) => setField('classOrSeries', e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="text-[11px] font-semibold text-slate-600">Build Notes</span>
                    <input
                      type="text"
                      value={draft.notes}
                      onChange={(e) => setField('notes', e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                    />
                  </label>
                </div>
              </div>

              {/* Section 2: Chassis & Mass */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    2. Chassis Geometry &amp; Mass
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-slate-400">Escort Wet Weight Options:</span>
                    {[860, 900, 940].map((kg) => (
                      <button
                        key={kg}
                        type="button"
                        onClick={() => setField('vehicleMassKg', kg)}
                        className={`px-1.5 py-0.5 rounded border font-mono cursor-pointer ${
                          draft.vehicleMassKg === kg
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {kg} kg
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Mass (kg)</span>
                    <input
                      type="number"
                      min={300}
                      max={3000}
                      step={5}
                      value={draft.vehicleMassKg}
                      onChange={(e) => setField('vehicleMassKg', Number(e.target.value) || 950)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Front Wt (%)</span>
                    <input
                      type="number"
                      min={30}
                      max={75}
                      step={0.5}
                      value={draft.staticFrontPct}
                      onChange={(e) => setField('staticFrontPct', Number(e.target.value) || 52)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Wheelbase (mm)</span>
                    <input
                      type="number"
                      min={1500}
                      max={3500}
                      step={5}
                      value={draft.wheelbaseMm}
                      onChange={(e) => setField('wheelbaseMm', Number(e.target.value) || 2408)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">F Track (mm)</span>
                    <input
                      type="number"
                      min={1000}
                      max={2100}
                      step={5}
                      value={draft.frontTrackMm}
                      onChange={(e) => setField('frontTrackMm', Number(e.target.value) || 1400)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">R Track (mm)</span>
                    <input
                      type="number"
                      min={1000}
                      max={2100}
                      step={5}
                      value={draft.rearTrackMm}
                      onChange={(e) => setField('rearTrackMm', Number(e.target.value) || 1390)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">CG Height (mm)</span>
                    <input
                      type="number"
                      min={200}
                      max={900}
                      step={5}
                      value={draft.cgHeightMm}
                      onChange={(e) => setField('cgHeightMm', Number(e.target.value) || 455)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Drive</span>
                    <select
                      value={draft.driveType}
                      onChange={(e) => setField('driveType', e.target.value as CarDriveType)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
                    >
                      <option value="rwd">RWD</option>
                      <option value="fwd">FWD</option>
                      <option value="awd">AWD</option>
                    </select>
                  </label>
                </div>

                {/* Corner Weight & Side-to-Side Weight Distribution Analysis */}
                <div className="mt-3 border border-slate-200 rounded-md bg-slate-50/70 p-3 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-slate-700">
                        Corner Weight &amp; Side-to-Side Distribution
                      </span>
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-bold uppercase rounded ${
                          cw.balanceQuality === 'excellent'
                            ? 'bg-emerald-100 text-emerald-800'
                            : cw.balanceQuality === 'good'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        Cross {cw.crossWeightFlRrPct.toFixed(2)}% ({cw.balanceQuality === 'excellent' ? 'Balanced' : cw.balanceQuality === 'good' ? 'Fair' : 'Adjust'})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <div className="inline-flex bg-slate-200/80 p-0.5 rounded text-[10.5px] font-semibold">
                        <button
                          type="button"
                          onClick={() => setField('cornerWeightMode', 'theoretical')}
                          className={`px-2 py-0.5 rounded cursor-pointer ${
                            !isMeasuredCw ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                          }`}
                        >
                          Est. 50/50 L/R
                        </button>
                        <button
                          type="button"
                          onClick={enableMeasuredCornerWeights}
                          className={`px-2 py-0.5 rounded cursor-pointer ${
                            isMeasuredCw ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                          }`}
                        >
                          Measured Scales
                        </button>
                      </div>
                      {isMeasuredCw && (
                        <>
                          <button
                            type="button"
                            onClick={seedCornersFromMass}
                            className="px-2 py-0.5 text-[10.5px] font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded cursor-pointer"
                          >
                            Reset 50/50
                          </button>
                          <button
                            type="button"
                            onClick={syncMassFromMeasuredScales}
                            className="px-2 py-0.5 text-[10.5px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
                          >
                            Sync Mass &amp; F%
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                    {/* Inputs + Corner Breakdown */}
                    <div className="lg:col-span-5 space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            ['cornerFlKg', 'Front Left (FL)', cw.flKg, cw.flPct],
                            ['cornerFrKg', 'Front Right (FR)', cw.frKg, cw.frPct],
                            ['cornerRlKg', 'Rear Left (RL)', cw.rlKg, cw.rlPct],
                            ['cornerRrKg', 'Rear Right (RR)', cw.rrKg, cw.rrPct],
                          ] as const
                        ).map(([key, label, kgVal, pctVal]) => (
                          <div
                            key={key}
                            className="bg-white border border-slate-200 rounded p-2"
                          >
                            <div className="flex items-center justify-between text-[10.5px]">
                              <span className="font-semibold text-slate-600">{label}</span>
                              <span className="font-mono text-slate-400">{pctVal.toFixed(1)}%</span>
                            </div>
                            {isMeasuredCw ? (
                              <input
                                type="number"
                                min={10}
                                max={1500}
                                step={0.5}
                                value={draft[key] ?? kgVal}
                                onChange={(e) => setCornerWeightField(key, Number(e.target.value))}
                                className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-xs font-mono font-semibold text-slate-900"
                              />
                            ) : (
                              <div className="mt-1 text-sm font-bold font-mono text-slate-900">
                                {kgVal.toFixed(1)} kg
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-2 items-end">
                        <label className="block">
                          <span className="text-[10.5px] font-semibold text-slate-600">
                            Target Cross-Wt (%)
                          </span>
                          <input
                            type="number"
                            min={40}
                            max={60}
                            step={0.1}
                            value={draft.targetCrossWeightPct ?? 50.0}
                            onChange={(e) =>
                              setField('targetCrossWeightPct', Number(e.target.value) || 50.0)
                            }
                            className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono"
                          />
                        </label>
                        <div className="bg-white border border-slate-200 rounded px-2 py-1 text-[10.5px] font-mono text-slate-700">
                          <div className="text-slate-400 font-sans font-semibold text-[9.5px] uppercase">
                            Wedge vs Target
                          </div>
                          <div className="font-bold text-slate-900">
                            {cw.wedgeKg > 0 ? '+' : ''}
                            {cw.wedgeKg.toFixed(1)} kg ({cw.crossErrorPct > 0 ? '+' : ''}
                            {cw.crossErrorPct.toFixed(2)}%)
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Top-down 4-Corner SVG Diagram with live 2D CG marker */}
                    <div className="lg:col-span-3 flex flex-col items-center justify-center bg-white border border-slate-200 rounded p-2">
                      <svg
                        viewBox="0 0 220 172"
                        className="w-full max-w-[215px] h-auto"
                        aria-label="Top-down corner weight and center of gravity diagram"
                      >
                        <text x="110" y="12" textAnchor="middle" fontSize="9" fill="#64748b" fontWeight="700">
                          FRONT ({cw.frontAxleKg.toFixed(1)} kg · {cw.frontPct.toFixed(1)}%)
                        </text>
                        {/* Chassis outline */}
                        <rect x="64" y="24" width="92" height="124" rx="14" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
                        {/* Centerlines */}
                        <line x1="110" y1="24" x2="110" y2="148" stroke="#cbd5e1" strokeWidth="0.9" strokeDasharray="3,3" />
                        <line x1="64" y1="86" x2="156" y2="86" stroke="#cbd5e1" strokeWidth="0.9" strokeDasharray="3,3" />
                        {/* Diagonal cross-weight lines */}
                        <line x1="56" y1="34" x2="164" y2="138" stroke="#2563eb" strokeWidth="1.3" strokeOpacity="0.55" />
                        <line x1="164" y1="34" x2="56" y2="138" stroke="#64748b" strokeWidth="1.1" strokeDasharray="4,3" strokeOpacity="0.55" />
                        {/* Wheels */}
                        <rect x="46" y="26" width="16" height="28" rx="3" fill="#1e293b" />
                        <rect x="158" y="26" width="16" height="28" rx="3" fill="#1e293b" />
                        <rect x="46" y="118" width="16" height="28" rx="3" fill="#1e293b" />
                        <rect x="158" y="118" width="16" height="28" rx="3" fill="#1e293b" />
                        {/* Corner weight labels */}
                        <text x="41" y="38" textAnchor="end" fontSize="9.5" fill="#0f172a" fontWeight="700" fontFamily="monospace">
                          {cw.flKg.toFixed(0)}
                        </text>
                        <text x="41" y="49" textAnchor="end" fontSize="8" fill="#64748b" fontFamily="monospace">
                          {cw.flPct.toFixed(1)}%
                        </text>
                        <text x="179" y="38" textAnchor="start" fontSize="9.5" fill="#0f172a" fontWeight="700" fontFamily="monospace">
                          {cw.frKg.toFixed(0)}
                        </text>
                        <text x="179" y="49" textAnchor="start" fontSize="8" fill="#64748b" fontFamily="monospace">
                          {cw.frPct.toFixed(1)}%
                        </text>
                        <text x="41" y="130" textAnchor="end" fontSize="9.5" fill="#0f172a" fontWeight="700" fontFamily="monospace">
                          {cw.rlKg.toFixed(0)}
                        </text>
                        <text x="41" y="141" textAnchor="end" fontSize="8" fill="#64748b" fontFamily="monospace">
                          {cw.rlPct.toFixed(1)}%
                        </text>
                        <text x="179" y="130" textAnchor="start" fontSize="9.5" fill="#0f172a" fontWeight="700" fontFamily="monospace">
                          {cw.rrKg.toFixed(0)}
                        </text>
                        <text x="179" y="141" textAnchor="start" fontSize="8" fill="#64748b" fontFamily="monospace">
                          {cw.rrPct.toFixed(1)}%
                        </text>
                        {/* Live 2D CG Marker */}
                        <circle cx={cgSvgX} cy={cgSvgY} r="7" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                        <text x={cgSvgX} y={cgSvgY + 2.8} textAnchor="middle" fontSize="6.5" fill="#ffffff" fontWeight="700">
                          CG
                        </text>
                        <text x="110" y="164" textAnchor="middle" fontSize="9" fill="#64748b" fontWeight="700">
                          REAR ({cw.rearAxleKg.toFixed(1)} kg · {cw.rearPct.toFixed(1)}%)
                        </text>
                      </svg>
                    </div>

                    {/* Side-to-Side Distribution, CG & Target Analysis */}
                    <div className="lg:col-span-4 space-y-2 text-[11px]">
                      {/* Left vs Right Bar */}
                      <div className="bg-white border border-slate-200 rounded p-2 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-700">Side-to-Side (L / R)</span>
                          <span className="font-mono font-bold text-slate-900">
                            {cw.leftPct.toFixed(2)}% / {cw.rightPct.toFixed(2)}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded bg-slate-200 overflow-hidden flex">
                          <div
                            className="bg-blue-600 h-full"
                            style={{ width: `${Math.max(15, Math.min(85, cw.leftPct))}%` }}
                          />
                          <div className="bg-slate-400 h-full flex-1" />
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-600">
                          <span>L: {cw.leftSideKg.toFixed(1)} kg</span>
                          <span>
                            {cw.heavierSide === 'balanced'
                              ? 'Balanced (0.0 kg)'
                              : `${cw.heavierSide === 'left' ? 'L' : 'R'} +${Math.abs(cw.sideDeltaKg).toFixed(1)} kg (${Math.abs(cw.sideDeltaPct).toFixed(2)}%)`}
                          </span>
                          <span>R: {cw.rightSideKg.toFixed(1)} kg</span>
                        </div>
                      </div>

                      {/* Axle L/R Splits */}
                      <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                        <div className="bg-white border border-slate-200 rounded p-1.5">
                          <div className="font-sans font-semibold text-slate-500 text-[9.5px] uppercase">
                            Front Axle L/R
                          </div>
                          <div className="font-bold text-slate-900">
                            {cw.frontLeftPctOfAxle.toFixed(1)}% / {cw.frontRightPctOfAxle.toFixed(1)}%
                          </div>
                          <div className="text-slate-500">
                            Δ {cw.frontSideDeltaKg > 0 ? '+' : ''}
                            {cw.frontSideDeltaKg.toFixed(1)} kg
                          </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded p-1.5">
                          <div className="font-sans font-semibold text-slate-500 text-[9.5px] uppercase">
                            Rear Axle L/R
                          </div>
                          <div className="font-bold text-slate-900">
                            {cw.rearLeftPctOfAxle.toFixed(1)}% / {cw.rearRightPctOfAxle.toFixed(1)}%
                          </div>
                          <div className="text-slate-500">
                            Δ {cw.rearSideDeltaKg > 0 ? '+' : ''}
                            {cw.rearSideDeltaKg.toFixed(1)} kg
                          </div>
                        </div>
                      </div>

                      {/* Diagonal Cross & 2D CG */}
                      <div className="bg-white border border-slate-200 rounded p-2 space-y-1 font-mono text-[10px]">
                        <div className="flex justify-between">
                          <span className="text-blue-700 font-semibold">FL+RR Diagonal:</span>
                          <span className="font-bold text-slate-900">
                            {cw.diagFlRrKg.toFixed(1)} kg ({cw.crossWeightFlRrPct.toFixed(2)}%)
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-600 font-semibold">FR+RL Diagonal:</span>
                          <span className="font-bold text-slate-900">
                            {cw.diagFrRlKg.toFixed(1)} kg ({cw.crossWeightFrRlPct.toFixed(2)}%)
                          </span>
                        </div>
                        <div className="border-t border-slate-100 pt-1 flex justify-between">
                          <span className="text-slate-500">CG (from F axle):</span>
                          <span className="font-bold text-slate-900">{cw.cgFromFrontAxleMm.toFixed(1)} mm</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">CG lateral offset:</span>
                          <span className="font-bold text-slate-900">
                            {Math.abs(cw.cgLateralOffsetMm) < 0.1
                              ? '0.0 mm (centered)'
                              : `${Math.abs(cw.cgLateralOffsetMm).toFixed(1)} mm ${cw.cgLateralOffsetMm > 0 ? 'Left' : 'Right'}`}
                          </span>
                        </div>
                        {cw.heavierSide !== 'balanced' && (
                          <div className="flex justify-between text-amber-700">
                            <span>Ballast to 50/50 L/R:</span>
                            <span className="font-bold">
                              Move {cw.lateralBallastToCenterKg.toFixed(1)} kg {cw.heavierSide === 'left' ? 'L→R' : 'R→L'}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Achievable Zero-Wedge Corner Targets */}
                      {cw.targetZeroWedge.feasible && Math.abs(cw.wedgeKg) >= 0.5 && (
                        <div className="bg-blue-50/70 border border-blue-200 rounded p-2 text-[10px] font-mono">
                          <div className="font-sans font-bold text-blue-800 mb-0.5">
                            Exact {cw.targetCrossWeightPct.toFixed(1)}% Cross Target (perch adj. only)
                          </div>
                          <div className="grid grid-cols-2 gap-x-3 text-slate-700">
                            <span>
                              FL: {cw.targetZeroWedge.flKg.toFixed(1)} ({cw.targetZeroWedge.deltaFlKg >= 0 ? '+' : ''}
                              {cw.targetZeroWedge.deltaFlKg.toFixed(1)})
                            </span>
                            <span>
                              FR: {cw.targetZeroWedge.frKg.toFixed(1)} ({cw.targetZeroWedge.deltaFrKg >= 0 ? '+' : ''}
                              {cw.targetZeroWedge.deltaFrKg.toFixed(1)})
                            </span>
                            <span>
                              RL: {cw.targetZeroWedge.rlKg.toFixed(1)} ({cw.targetZeroWedge.deltaRlKg >= 0 ? '+' : ''}
                              {cw.targetZeroWedge.deltaRlKg.toFixed(1)})
                            </span>
                            <span>
                              RR: {cw.targetZeroWedge.rrKg.toFixed(1)} ({cw.targetZeroWedge.deltaRrKg >= 0 ? '+' : ''}
                              {cw.targetZeroWedge.deltaRrKg.toFixed(1)})
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Wheels, Hubs & Uprights */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    3. Wheels, Tires, Hub &amp; Upright
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next: CarProfile = {
                          ...draft,
                          wheelRimDiaIn: 15,
                          tireWidthMm: 195,
                          tireAspectPct: 50,
                          tireRadiusMm: estimateTireRadiusMm(195, 50, 15),
                          wheelBarrelInnerDiaMm: estimateBarrelInnerDiaMm(15),
                          updatedAt: new Date().toISOString(),
                        };
                        setDraft(next);
                        onUpdateProfile(next);
                      }}
                      className="px-2 py-0.5 text-[11px] font-mono font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded cursor-pointer"
                    >
                      195/50R15 (279 mm)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next: CarProfile = {
                          ...draft,
                          tireRadiusMm: estimateTireRadiusMm(
                            draft.tireWidthMm,
                            draft.tireAspectPct,
                            draft.wheelRimDiaIn
                          ),
                          wheelBarrelInnerDiaMm: estimateBarrelInnerDiaMm(draft.wheelRimDiaIn),
                          updatedAt: new Date().toISOString(),
                        };
                        setDraft(next);
                        onUpdateProfile(next);
                      }}
                      className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                    >
                      Auto-Estimate Tire Radius &amp; Rim Barrel ID
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Rim Dia (in)</span>
                    <input
                      type="number"
                      min={10}
                      max={22}
                      step={1}
                      value={draft.wheelRimDiaIn}
                      onChange={(e) => setField('wheelRimDiaIn', Number(e.target.value) || 15)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Barrel ID (mm)</span>
                    <input
                      type="number"
                      min={220}
                      max={540}
                      step={1}
                      value={draft.wheelBarrelInnerDiaMm}
                      onChange={(e) => setField('wheelBarrelInnerDiaMm', Number(e.target.value) || 353)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Spoke X (mm)</span>
                    <input
                      type="number"
                      min={15}
                      max={100}
                      step={1}
                      value={draft.wheelSpokeXClearanceMm}
                      onChange={(e) => setField('wheelSpokeXClearanceMm', Number(e.target.value) || 46)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Tire W (mm)</span>
                    <input
                      type="number"
                      min={135}
                      max={355}
                      step={5}
                      value={draft.tireWidthMm}
                      onChange={(e) => setField('tireWidthMm', Number(e.target.value) || 205)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Aspect (%)</span>
                    <input
                      type="number"
                      min={25}
                      max={80}
                      step={5}
                      value={draft.tireAspectPct}
                      onChange={(e) => setField('tireAspectPct', Number(e.target.value) || 50)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Roll Rad (mm)</span>
                    <input
                      type="number"
                      min={200}
                      max={450}
                      step={1}
                      value={draft.tireRadiusMm}
                      onChange={(e) => setField('tireRadiusMm', Number(e.target.value) || 290)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Hub PCD (mm)</span>
                    <input
                      type="number"
                      min={80}
                      max={170}
                      step={0.1}
                      value={draft.hubPcdMm}
                      onChange={(e) => setField('hubPcdMm', Number(e.target.value) || 108)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Hub Studs</span>
                    <input
                      type="number"
                      min={3}
                      max={8}
                      step={1}
                      value={draft.hubNumStuds}
                      onChange={(e) => setField('hubNumStuds', Number(e.target.value) || 4)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Spigot Ø (mm)</span>
                    <input
                      type="number"
                      min={40}
                      max={110}
                      step={0.1}
                      value={draft.hubSpigotDiaMm}
                      onChange={(e) => setField('hubSpigotDiaMm', Number(e.target.value) || 63.5)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Flange Ø (mm)</span>
                    <input
                      type="number"
                      min={100}
                      max={200}
                      step={1}
                      value={draft.hubFlangeDiaMm}
                      onChange={(e) => setField('hubFlangeDiaMm', Number(e.target.value) || 142)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Stud Hole Ø</span>
                    <input
                      type="number"
                      min={10}
                      max={18}
                      step={0.1}
                      value={draft.hubStudHoleDiaMm}
                      onChange={(e) => setField('hubStudHoleDiaMm', Number(e.target.value) || 12.5)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Lug Ctrs (mm)</span>
                    <input
                      type="number"
                      min={50}
                      max={200}
                      step={0.5}
                      value={draft.knuckleLugsCentersMm}
                      onChange={(e) => setField('knuckleLugsCentersMm', Number(e.target.value) || 82.55)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Lug Bolt Ø</span>
                    <input
                      type="number"
                      min={8}
                      max={16}
                      step={1}
                      value={draft.knuckleBoltDiaMm}
                      onChange={(e) => setField('knuckleBoltDiaMm', Number(e.target.value) || 10)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Lug Rad (mm)</span>
                    <input
                      type="number"
                      min={80}
                      max={200}
                      step={1}
                      value={draft.knuckleRadiusFromAxleMm}
                      onChange={(e) => setField('knuckleRadiusFromAxleMm', Number(e.target.value) || 128)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                </div>
              </div>

              {/* Section 4: Engine, Drivetrain & Brakes */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-1">
                  4. Engine, Drivetrain &amp; Target Brakes
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Engine (cc)</span>
                    <input
                      type="number"
                      min={600}
                      max={8000}
                      step={10}
                      value={draft.engineDisplacementCc}
                      onChange={(e) => setField('engineDisplacementCc', Number(e.target.value) || 1998)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Cylinders</span>
                    <input
                      type="number"
                      min={3}
                      max={12}
                      step={1}
                      value={draft.cylinders}
                      onChange={(e) => setField('cylinders', Number(e.target.value) || 4)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Target HP</span>
                    <input
                      type="number"
                      min={50}
                      max={1500}
                      step={5}
                      value={draft.targetHp}
                      onChange={(e) => setField('targetHp', Number(e.target.value) || 240)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Torque (Nm)</span>
                    <input
                      type="number"
                      min={60}
                      max={1500}
                      step={5}
                      value={draft.engineTorqueNm}
                      onChange={(e) => setField('engineTorqueNm', Number(e.target.value) || 230)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Redline RPM</span>
                    <input
                      type="number"
                      min={4500}
                      max={13000}
                      step={100}
                      value={draft.redlineRpm}
                      onChange={(e) => setField('redlineRpm', Number(e.target.value) || 8000)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Peak Trq RPM</span>
                    <input
                      type="number"
                      min={2500}
                      max={10000}
                      step={100}
                      value={draft.peakTorqueRpm}
                      onChange={(e) => setField('peakTorqueRpm', Number(e.target.value) || 6000)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="text-[11px] font-semibold text-slate-600">
                      Gearbox Preset (Syncs Ratios)
                    </span>
                    <select
                      value={draft.gearboxPresetId ?? ''}
                      onChange={(e) =>
                        setField('gearboxPresetId', e.target.value || undefined)
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
                    >
                      <option value="">Keep Current Ratios (No Override)</option>
                      {TRANSMISSION_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="text-[11px] font-semibold text-slate-600">
                      3D Engine Bay Mockup (Syncs Escort Model)
                    </span>
                    <select
                      value={draft.escortEnginePreset ?? ''}
                      onChange={(e) =>
                        setField(
                          'escortEnginePreset',
                          (e.target.value || undefined) as EscortEnginePreset | undefined
                        )
                      }
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
                    >
                      <option value="">Keep Current 3D Engine (No Override)</option>
                      {ESCORT_ENGINE_PRESET_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="block">
                    <label className="block">
                      <span className="text-[11px] font-semibold text-slate-600">Final Drive</span>
                      <input
                        type="number"
                        min={2.2}
                        max={6.5}
                        step={0.01}
                        value={draft.finalDrive}
                        onChange={(e) => setField('finalDrive', Number(e.target.value) || 4.11)}
                        className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                      />
                    </label>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {[3.77, 3.89, 4.11, 4.44].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setField('finalDrive', r)}
                          className={`px-1 py-0.5 text-[10px] font-mono rounded border cursor-pointer ${
                            Math.abs(draft.finalDrive - r) < 0.005
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {r.toFixed(2)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Firing Order</span>
                    <select
                      value={draft.firingOrder}
                      onChange={(e) => setField('firingOrder', e.target.value as FiringOrderType)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
                    >
                      <option value="1-3-4-2">1-3-4-2 (I4 Std)</option>
                      <option value="1-2-4-3">1-2-4-3 (Kent/Pinto)</option>
                      <option value="1-5-3-6-2-4">1-5-3-6-2-4 (I6)</option>
                      <option value="1-8-4-3-6-5-7-2">1-8-4-3-6-5-7-2 (V8)</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Fuel Type</span>
                    <select
                      value={draft.fuelType}
                      onChange={(e) => setField('fuelType', e.target.value as CarFuelType)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs bg-white"
                    >
                      <option value="petrol-na">Petrol N/A</option>
                      <option value="petrol-turbo">Petrol Turbo</option>
                      <option value="e85">E85 Ethanol</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">F Disc Ø (mm)</span>
                    <input
                      type="number"
                      min={220}
                      max={410}
                      step={1}
                      value={draft.frontDiscDiaMm}
                      onChange={(e) => setField('frontDiscDiaMm', Number(e.target.value) || 304)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">R Disc Ø (mm)</span>
                    <input
                      type="number"
                      min={200}
                      max={380}
                      step={1}
                      value={draft.rearDiscDiaMm}
                      onChange={(e) => setField('rearDiscDiaMm', Number(e.target.value) || 260)}
                      className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Bias %F / Decel g</span>
                    <div className="mt-1 grid grid-cols-2 gap-1">
                      <input
                        type="number"
                        min={50}
                        max={85}
                        step={1}
                        value={draft.frontBrakeBiasPct}
                        onChange={(e) => setField('frontBrakeBiasPct', Number(e.target.value) || 68)}
                        className="w-full rounded border border-slate-300 px-1.5 py-1.5 text-xs font-mono"
                        title="Front brake bias %"
                      />
                      <input
                        type="number"
                        min={0.5}
                        max={2.2}
                        step={0.05}
                        value={draft.targetDecelG}
                        onChange={(e) => setField('targetDecelG', Number(e.target.value) || 1.15)}
                        className="w-full rounded border border-slate-300 px-1.5 py-1.5 text-xs font-mono"
                        title="Target braking deceleration (g)"
                      />
                    </div>
                  </label>
                </div>
              </div>

              {/* Section 5: Linked Projects & Active Quote Summary */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    5. Linked Workshop Projects &amp; Quote BOM
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {activeProjectId &&
                      onAssignProjectToCar &&
                      !projects.find((p) => p.id === activeProjectId && p.carProfileId === draft.id) && (
                        <button
                          type="button"
                          onClick={() => onAssignProjectToCar(activeProjectId, draft.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
                        >
                          <Link2 className="w-3 h-3" />
                          Link Current Model
                        </button>
                      )}
                    {onAttachActiveQuote && (
                      <button
                        type="button"
                        onClick={() => onAttachActiveQuote(draft.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded cursor-pointer"
                      >
                        <Receipt className="w-3 h-3" />
                        Attach Current Job Quote
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Linked Projects Card */}
                  <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                        <FolderOpen className="w-3.5 h-3.5 text-blue-600" />
                        Linked Models ({projects.filter((p) => p.carProfileId === draft.id).length})
                      </span>
                    </div>
                    {projects.filter((p) => p.carProfileId === draft.id).length === 0 ? (
                      <div className="text-[11px] text-slate-500">
                        No cage/chassis project linked yet. Click &ldquo;Link Current Model&rdquo; to associate the open workspace with this car.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-[115px] overflow-y-auto">
                        {projects
                          .filter((p) => p.carProfileId === draft.id)
                          .map((p) => (
                            <div
                              key={p.id}
                              className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded px-2 py-1 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900 truncate">{p.name}</div>
                                <div className="text-[10px] text-slate-500 font-mono">
                                  {p.unit} · {p.id === activeProjectId ? 'Currently Open' : 'Saved'}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {p.id !== activeProjectId && onSwitchProject && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onSwitchProject(p.id);
                                      onClose();
                                    }}
                                    className="px-2 py-0.5 text-[10.5px] font-semibold bg-slate-900 text-white rounded hover:bg-slate-800 cursor-pointer"
                                  >
                                    Open
                                  </button>
                                )}
                                {onAssignProjectToCar && (
                                  <button
                                    type="button"
                                    onClick={() => onAssignProjectToCar(p.id, undefined)}
                                    title="Unlink from car"
                                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                  >
                                    <Unlink className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>

                  {/* Attached Quote Summary Card */}
                  <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                        <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                        Attached Job Quote Summary
                      </span>
                    </div>
                    {draft.lastQuoteSummary ? (
                      <div className="bg-white border border-slate-200 rounded p-2 text-xs space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 truncate">
                            {draft.lastQuoteSummary.jobTitle}
                          </span>
                          <span className="font-mono font-bold text-emerald-700 shrink-0">
                            {draft.lastQuoteSummary.currency}
                            {draft.lastQuoteSummary.grandTotal.toFixed(2)}
                          </span>
                        </div>
                        <div className="text-[10.5px] text-slate-500 font-mono">
                          Ref {draft.lastQuoteSummary.quoteRef} · {draft.lastQuoteSummary.itemCount} line items
                        </div>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-500">
                        No quote attached yet. Build a BOM in Job Quote Estimator and click &ldquo;Attach Current Job Quote&rdquo;.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* GARAGE & STARTER PRESETS TAB */
            <div className="space-y-5">
              {/* Saved Customer Cars */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Saved Workshop Cars ({profiles.length})
                  </h3>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".json,.car.json,application/json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-blue-600" />
                      Import .car.json
                    </button>
                  </div>
                </div>

                {importErr && (
                  <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
                    {importErr}
                  </div>
                )}

                <div className="divide-y divide-slate-200 border border-slate-200 rounded-md overflow-hidden">
                  {profiles.map((p) => {
                    const isActive = p.id === activeProfile.id;
                    return (
                      <div
                        key={p.id}
                        className={`p-3 flex flex-wrap items-center justify-between gap-3 ${
                          isActive ? 'bg-blue-50/60' : 'bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 truncate">
                              {p.name}
                            </span>
                            {isActive && (
                              <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-blue-600 text-white rounded">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {p.vehicleMassKg} kg ({p.staticFrontPct}% F) · {p.engineDisplacementCc} cc / {p.targetHp} HP · {p.hubNumStuds}×{p.hubPcdMm} · {p.wheelRimDiaIn}&quot; wheels
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isActive && (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectProfile(p.id);
                                setTab('edit');
                              }}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded cursor-pointer"
                            >
                              Set Active
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDuplicateProfile(p.id)}
                            title="Duplicate car profile"
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadCarProfileFile(p)}
                            title="Export .car.json"
                            className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          {profiles.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeleteProfile(p.id)}
                              title="Delete car profile"
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Starter Presets */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Add New Car from Motorsport Starter Presets
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CAR_PROFILE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        const created = createCarProfileFromPreset(preset.id);
                        onAddProfile(created);
                        setTab('edit');
                      }}
                      className="text-left p-3 rounded-md border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-colors cursor-pointer flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900">{preset.label}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{preset.subtitle}</div>
                      </div>
                      <Plus className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportCarProfileSpecPDF(draft, unit)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5 text-amber-600" />
              Build Spec PDF
            </button>
            {onExportWorkshopPacket && (
              <button
                type="button"
                onClick={() => onExportWorkshopPacket(draft)}
                title="Download combined multi-page Shop-Floor Workshop Build Packet PDF (Car Spec, Cut Lists, Bend Charts, Cope Wraps, Bracket & Sheet Drawings)"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                Workshop Packet PDF
              </button>
            )}
            <button
              type="button"
              onClick={() => downloadCarProfileFile(draft)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              Save .car.json
            </button>
            <button
              type="button"
              onClick={() =>
                downloadCarPackFile(
                  draft,
                  projects.filter((p) => p.carProfileId === draft.id)
                )
              }
              title="Download combined Car Profile + linked workspace projects backup"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5 text-emerald-600" />
              Car Pack Backup
            </button>
            <button
              type="button"
              onClick={() => {
                if (onExportCompleteBuildPackZip) {
                  onExportCompleteBuildPackZip(draft);
                  return;
                }
                void import('../utils/carBuildPackExporter').then(
                  ({ exportOneClickCarBuildPack }) => {
                    exportOneClickCarBuildPack(
                      draft,
                      projects.filter((p) => p.carProfileId === draft.id)
                    );
                  }
                );
              }}
              title="Download One-Click Complete Car Build Pack (.ZIP) containing Dossier HTML, JSON Manifest, Build Packet PDF, Nested Kerf-Compensated DXFs, 3D STEP solids & CadQuery/OpenSCAD scripts"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              One-Click Build Pack (.ZIP)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-500 font-mono tabular-nums hidden md:inline">
              Sync preview: {draft.wheelbaseMm}mm WB · {draft.frontTrackMm}/{draft.rearTrackMm}mm Track · {draft.vehicleMassKg}kg · {draft.finalDrive}:1
            </span>
            <button
              type="button"
              onClick={handleSync}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                syncedFlash
                  ? 'bg-emerald-600 text-white'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {syncedFlash ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Synced to Suspension &amp; 16 Calculators!
                </>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Sync to All Calculators
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200/70 rounded-md cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
