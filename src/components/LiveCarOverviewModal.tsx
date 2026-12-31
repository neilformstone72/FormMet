import React, { useMemo } from 'react';
import {
  Activity,
  ArrowRight,
  Car,
  Disc,
  Flag,
  FolderOpen,
  Gauge,
  RefreshCw,
  Sliders,
  X,
} from 'lucide-react';
import { CarProfile } from '../utils/carProfileStorage';
import { buildSyncedCarSetupOverview } from '../utils/carSetupOverviewMath';
import { RaceRallyRefState } from '../utils/raceRallyRefMath';
import {
  createDefaultPerformanceSimInput,
  PerformanceSimInput,
  simulateVehiclePerformance,
  syncPerformanceInputFromCarAndTransmission,
} from '../utils/performanceSimMath';
import {
  calculateBrakeSystem,
  createDefaultBrakeSystemInput,
  BrakeSystemInput,
  syncBrakeInputFromCarProfile,
} from '../utils/brakeSystemMath';
import { TransmissionWorkspaceInput } from '../utils/transmissionMath';
import { WorkspaceTab } from '../types/engineering';

interface LiveCarOverviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: CarProfile[];
  activeProfile: CarProfile;
  linkedProjectCount: number;
  performanceSimInput?: PerformanceSimInput;
  brakeSystemInput?: BrakeSystemInput;
  transmissionInput?: TransmissionWorkspaceInput;
  onSelectProfile: (id: string) => void;
  onSyncProfile: (profile: CarProfile) => void;
  onOpenCarProfile: () => void;
  onOpenProjects: () => void;
  onNavigateTool: (tab: WorkspaceTab, refToolId?: string) => void;
}

const REF_STORAGE_KEY = 'formmet.engineeringRefs.v4';

function readSavedRaceRallyRefs(): Partial<RaceRallyRefState> | undefined {
  try {
    const raw = window.localStorage.getItem(REF_STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    return parsed?.raceRally;
  } catch {
    return undefined;
  }
}

export const LiveCarOverviewModal: React.FC<LiveCarOverviewModalProps> = ({
  isOpen,
  onClose,
  profiles,
  activeProfile,
  linkedProjectCount,
  performanceSimInput,
  brakeSystemInput,
  transmissionInput,
  onSelectProfile,
  onSyncProfile,
  onOpenCarProfile,
  onOpenProjects,
  onNavigateTool,
}) => {
  const overview = useMemo(() => {
    if (!isOpen) return null;
    return buildSyncedCarSetupOverview(activeProfile, readSavedRaceRallyRefs());
  }, [isOpen, activeProfile]);

  const liveSim = useMemo(() => {
    if (!isOpen || !overview) return null;
    const effBrakeIn =
      brakeSystemInput ??
      syncBrakeInputFromCarProfile(createDefaultBrakeSystemInput(), activeProfile);
    const brakeRes = calculateBrakeSystem(effBrakeIn);
    const effPerfIn =
      performanceSimInput ??
      syncPerformanceInputFromCarAndTransmission(
        createDefaultPerformanceSimInput(),
        activeProfile,
        transmissionInput,
        {
          frontRollStiffnessPct: overview.rideArb.frontRollStiffPct,
          frontBrakeBiasPct: brakeRes.actualFrontBiasPct,
        }
      );
    const perfRes = simulateVehiclePerformance(effPerfIn);
    return { perfRes, brakeRes };
  }, [isOpen, overview, activeProfile, performanceSimInput, brakeSystemInput, transmissionInput]);

  if (!isOpen || !overview || !liveSim) return null;

  const lockupTone =
    overview.brakes.lockupOrder === 'Rear Locks First (Unstable!)'
      ? 'text-red-700 bg-red-50 border-red-200'
      : overview.brakes.lockupOrder === 'Balanced Near Threshold'
        ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
        : 'text-blue-800 bg-blue-50 border-blue-200';

  const jump = (tab: WorkspaceTab, refToolId?: string) => {
    onNavigateTool(tab, refToolId);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Live Car Setup Overview"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
              <Car className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                Live Synced Car Setup Overview
              </h2>
              <p className="text-[11px] font-mono tabular-nums text-slate-500 truncate">
                {activeProfile.vehicleMassKg} kg ({activeProfile.staticFrontPct}% F) · WB {activeProfile.wheelbaseMm} mm · {activeProfile.tireWidthMm}/{activeProfile.tireAspectPct}R{activeProfile.wheelRimDiaIn} (r={activeProfile.tireRadiusMm} mm) · {activeProfile.targetHp} HP @ {activeProfile.redlineRpm} rpm
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {profiles.length > 1 && (
              <select
                aria-label="Switch Active Car"
                value={activeProfile.id}
                onChange={(e) => onSelectProfile(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => onSyncProfile(activeProfile)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync All Tools
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCarProfile();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              Edit Car
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Live Car Setup Overview"
              className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Verified 3-Column Setup Readout */}
        <div className="p-5 overflow-y-auto space-y-4 bg-slate-50">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* 1. Drivetrain & Gearing */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <Flag className="w-4 h-4 text-blue-600" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      Drivetrain &amp; Gearing
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    {overview.gearboxInput.finalDrive.toFixed(2)} diff
                  </span>
                </div>

                <div className="text-xs font-semibold text-slate-900">
                  {overview.gearboxPresetName}
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                    <div className="text-[10.5px] text-slate-500">70 mph Cruise</div>
                    <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                      {overview.gearbox.rpmAt70MphTopGear.toLocaleString()} rpm
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                    <div className="text-[10.5px] text-slate-500">Top Speed ({activeProfile.redlineRpm})</div>
                    <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                      {overview.gearbox.topSpeedMph.toFixed(1)} mph
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                    <div className="text-[10.5px] text-slate-500">Max Shift Drop</div>
                    <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                      {overview.maxShiftDropRpm !== null
                        ? `-${overview.maxShiftDropRpm.toLocaleString()} rpm`
                        : '—'}
                    </div>
                    {overview.maxShiftDropPair && (
                      <div className="text-[10px] font-mono text-slate-500">
                        Gear {overview.maxShiftDropPair}
                      </div>
                    )}
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                    <div className="text-[10.5px] text-slate-500">Loaded Circ.</div>
                    <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                      {Math.round(overview.gearbox.tireCircMm)} mm
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {overview.gearbox.rows.length} gears
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => jump('transmission')}
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                >
                  <span>Transmission</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => jump('engineering-ref', 'gearbox-ratios')}
                  className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <span>Ref 05 Ratios</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* 2. Brakes & Bias Balance */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <Disc className="w-4 h-4 text-blue-600" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      Brakes &amp; Bias Balance
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    Ø{activeProfile.frontDiscDiaMm} / Ø{activeProfile.rearDiscDiaMm}
                  </span>
                </div>

                <div className={`px-2.5 py-1.5 rounded border text-xs font-semibold ${lockupTone}`}>
                  {overview.brakes.lockupOrder}
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                    <div className="text-[10.5px] text-slate-500">Actual Front Bias</div>
                    <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                      {overview.brakes.actualFrontBiasPct.toFixed(1)}%
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                    <div className="text-[10.5px] text-slate-500">
                      Ideal @ {activeProfile.targetDecelG.toFixed(2)}g
                    </div>
                    <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                      {overview.brakes.idealFrontBiasAtTargetG.toFixed(1)}%
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-slate-500">
                      Margin {overview.biasMarginPct >= 0 ? '+' : ''}
                      {overview.biasMarginPct.toFixed(1)}%
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                    <div className="text-[10.5px] text-slate-500">1.0g Pedal Effort</div>
                    <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                      {Math.round(overview.brakes.pedalForceFor1G_N)} N
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-slate-500">
                      {Math.round(overview.brakes.pedalForceFor1G_N * 0.224809)} lbf · {overview.brakeInput.pedalRatio.toFixed(1)}:1
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                    <div className="text-[10.5px] text-slate-500">Master Cylinders</div>
                    <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                      {overview.brakeInput.frontMcDiaIn.toFixed(3)}&quot; / {overview.brakeInput.rearMcDiaIn.toFixed(3)}&quot;
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      Bar {overview.brakeInput.balanceBarFrontPct}% F
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => jump('brakes')}
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                >
                  <span>Brake System</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => jump('engineering-ref', 'brake-bias')}
                  className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <span>Ref 06</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => jump('engineering-ref', 'brake-bells-brackets')}
                  className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <span>Ref 22 Bells</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* 3. Suspension, Springs & Balance */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-blue-600" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      Suspension &amp; Ride Hz
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    {overview.rideArb.frontPct.toFixed(1)}% F
                  </span>
                </div>

                <div className="text-xs font-semibold text-slate-900">
                  {overview.rideArb.balanceVerdict}
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                    <div className="text-[10.5px] text-slate-500">Front Ride Freq</div>
                    <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                      {overview.rideArb.frontRideFreqHz.toFixed(2)} Hz
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-slate-500">
                      {overview.frontSpringLbIn} lb/in ({overview.rideArbInput.frontSpringNmm.toFixed(1)} N/mm)
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                    <div className="text-[10.5px] text-slate-500">Rear Ride Freq</div>
                    <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                      {overview.rideArb.rearRideFreqHz.toFixed(2)} Hz
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-slate-500">
                      {overview.rearSpringLbIn} lb/in ({overview.rideArbInput.rearSpringNmm.toFixed(1)} N/mm)
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                    <div className="text-[10.5px] text-slate-500">Roll Stiffness</div>
                    <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                      {overview.rideArb.frontRollStiffPct.toFixed(1)}% F
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-slate-500">
                      R/F Hz: {overview.rideArb.freqRatioRearToFront.toFixed(2)}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded p-2">
                    <div className="text-[10.5px] text-slate-500">Cross Weight</div>
                    <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                      {overview.rideArb.crossWeightPct.toFixed(1)}%
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {overview.rideArb.targetBandNote.split('(')[0].trim()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => jump('engineering-ref', 'ride-arb-corners')}
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                >
                  <span>Ref 07 Springs</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => jump('suspension')}
                  className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <span>4-Link</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => jump('engineering-ref', 'shop-alignment-stringbox')}
                  className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <span>Alignment</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* 4. Estimated Performance & Braking Strip */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <Gauge className="w-4 h-4 text-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Estimated Performance &amp; Hydraulic Braking
                </h3>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => jump('performance')}
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                >
                  <span>Performance &amp; Lap Sim</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => jump('brakes')}
                  className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <span>Brake System Sizer</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded p-2">
                <div className="text-[10.5px] text-slate-500">0–60 mph</div>
                <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                  {liveSim.perfRes.zeroTo60MphSec !== null
                    ? `${liveSim.perfRes.zeroTo60MphSec.toFixed(2)} s`
                    : '—'}
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-500">
                  0–100 kph:{' '}
                  {liveSim.perfRes.zeroTo100KmhSec !== null
                    ? `${liveSim.perfRes.zeroTo100KmhSec.toFixed(2)} s`
                    : '—'}
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded p-2">
                <div className="text-[10.5px] text-slate-500">0–100 mph</div>
                <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                  {liveSim.perfRes.zeroTo100MphSec !== null
                    ? `${liveSim.perfRes.zeroTo100MphSec.toFixed(2)} s`
                    : '—'}
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-500">
                  {Math.round(liveSim.perfRes.powerToWeightHpPerTonne)} hp/t
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded p-2">
                <div className="text-[10.5px] text-slate-500">¼ Mile (402 m)</div>
                <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                  {liveSim.perfRes.quarterMileTimeSec !== null
                    ? `${liveSim.perfRes.quarterMileTimeSec.toFixed(2)} s`
                    : '—'}
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-500">
                  {liveSim.perfRes.quarterMileTrapMph !== null
                    ? `Trap ${liveSim.perfRes.quarterMileTrapMph.toFixed(1)} mph`
                    : '—'}
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded p-2">
                <div className="text-[10.5px] text-slate-500">Calc Top Speed</div>
                <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                  {liveSim.perfRes.topSpeedMph.toFixed(1)} mph
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-500">
                  {liveSim.perfRes.topSpeedLimiter === 'gear-redline' ? 'Gear-Limited' : 'Aero-Limited'}
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded p-2">
                <div className="text-[10.5px] text-slate-500">Max Cornering G</div>
                <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                  {liveSim.perfRes.mechCorneringG.toFixed(2)} G
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-500">
                  @100 mph: {liveSim.perfRes.aeroCorneringGAt100Mph.toFixed(2)} G
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded p-2">
                <div className="text-[10.5px] text-slate-500">60–0 mph Brake</div>
                <div className="font-mono font-bold tabular-nums text-sm text-slate-900 mt-0.5">
                  {liveSim.perfRes.braking60To0M.toFixed(1)} m
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-500">
                  {liveSim.perfRes.braking60To0Ft.toFixed(0)} ft · Bias {liveSim.brakeRes.actualFrontBiasPct.toFixed(1)}% F
                </div>
              </div>
            </div>
          </div>

          {/* Linked Build Projects & Attached Quote Footer Strip */}
          <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-700">
              <span>
                Linked projects:{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {linkedProjectCount}
                </strong>
              </span>
              {activeProfile.lastQuoteSummary ? (
                <span>
                  Attached quote:{' '}
                  <strong className="font-mono tabular-nums text-slate-900">
                    {activeProfile.lastQuoteSummary.quoteRef} ·{' '}
                    {activeProfile.lastQuoteSummary.currency}
                    {activeProfile.lastQuoteSummary.grandTotal.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </strong>
                </span>
              ) : (
                <span className="text-slate-500">No job quote attached to this car yet</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenProjects();
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-slate-500" />
                Projects
              </button>
              <button
                type="button"
                onClick={() => jump('engineering-ref', 'job-quote-estimator')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded cursor-pointer"
              >
                <span>Open Quote BOM</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
