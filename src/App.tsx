import { useEffect, useMemo, useState } from 'react';
import { CageAssemblyWorkspace } from './components/CageAssemblyWorkspace';
import { ExportModal } from './components/ExportModal';
import { Header } from './components/Header';
import { JointProfilingWorkspace } from './components/JointProfilingWorkspace';
import { MaterialSpecView } from './components/MaterialSpecView';
import { SheetBendingWorkspace } from './components/SheetBendingWorkspace';
import { TubeBendingWorkspace } from './components/TubeBendingWorkspace';
import {
  DEFAULT_TOOLING_PROFILES,
  mergeTubeToolingProfiles,
  STANDARD_TUBE_PRESETS,
} from './data/materials';
import {
  CageAssemblyInput,
  JointProfileInput,
  SheetBendInput,
  TubeBendInput,
  TubeToolingProfile,
  UnitSystem,
  WorkspaceTab,
} from './types/engineering';
import { calculateCageAssembly } from './utils/cageAssemblyMath';
import { createDefaultCageInput } from './utils/cageTemplates';
import { calculateJointProfile } from './utils/jointProfileMath';
import { calculateSheetBend } from './utils/sheetBendMath';
import { calculateTubeBend } from './utils/tubeBendMath';

const STORAGE_KEY = 'formmet.workspace.v1';
const TUBE_TOOLING_KEY = 'formmet.tubeTooling.v1';

function loadSavedTubeTooling(): TubeToolingProfile[] {
  try {
    const raw = window.localStorage.getItem(TUBE_TOOLING_KEY);
    if (!raw) return DEFAULT_TOOLING_PROFILES;
    return mergeTubeToolingProfiles(JSON.parse(raw));
  } catch {
    return DEFAULT_TOOLING_PROFILES;
  }
}

interface SavedWorkspaceState {
  activeTab?: WorkspaceTab;
  unit?: UnitSystem;
  sheetInput?: SheetBendInput;
  tubeInput?: TubeBendInput;
  jointInput?: JointProfileInput;
  cageInput?: CageAssemblyInput;
}

function loadSavedWorkspace(): SavedWorkspaceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function createDefaultSheetInput(unit: UnitSystem): SheetBendInput {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(dec));
  return {
    materialId: 'mild-steel-a36',
    customUtsMPa: 400,
    customYieldMPa: 250,
    customModulusGPa: 200,
    thickness: r(2.0),
    insideRadius: r(2.5),
    bendWidth: r(120, unit === 'in' ? 2 : 1),
    process: 'air',
    kFactorMode: 'auto',
    manualKFactor: 0.42,
    vDieOpening: r(16, unit === 'in' ? 2 : 1),
    autoVDie: true,
    dimensionRef: 'outside',
    flanges: [
      { id: 'f1', length: r(35, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
      { id: 'f2', length: r(70, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
      { id: 'f3', length: r(35, unit === 'in' ? 2 : 1), bendAngle: 90, direction: 'up' },
    ],
  };
}

function createDefaultTubeInput(unit: UnitSystem): TubeBendInput {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(dec));
  const od = r(44.45);
  return {
    materialId: 'chromoly-4130',
    shape: 'round',
    outerDiameter: od,
    widthPerp: od,
    wallThickness: r(3.05),
    centerlineRadius: r(127.0, unit === 'in' ? 2 : 1),
    mandrelType: 'plug',
    bends: [
      { id: 'tb1', straightBefore: r(220, unit === 'in' ? 2 : 0), bendAngle: 90, rotationDeg: 0 },
      { id: 'tb2', straightBefore: r(180, unit === 'in' ? 2 : 0), bendAngle: 45, rotationDeg: 90 },
    ],
    trailingStraight: r(200, unit === 'in' ? 2 : 0),
    fabMethod: 'rotary-draw',
    preformed: {
      presetId: 'elbow-90-lr',
      stockAngleDeg: 90,
      stockClr: r(44.45 * 1.5),
      stockLegLength: 0,
      sawKerf: r(1.6),
      weldGap: r(1.0),
    },
    minClampStraight: 0,
    dieStartOffset: 0,
    springbackScale: 1.0,
    fixedStock: {
      enabled: false,
      stockLength: r(1000, unit === 'in' ? 2 : 0),
      mode: 'center',
      leftLegTarget: r(250, unit === 'in' ? 2 : 0),
    },
  };
}

function createDefaultJointInput(unit: UnitSystem): JointProfileInput {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(dec));
  return {
    branch: {
      shape: 'round',
      height: r(44.45),
      width: r(44.45),
      wallThickness: r(3.05),
      cornerRadius: r(6),
      clockingDeg: 0,
    },
    main: {
      shape: 'round',
      height: r(50.8),
      width: r(50.8),
      wallThickness: r(3.05),
      cornerRadius: r(8),
      clockingDeg: 0,
    },
    intersectionAngleDeg: 55,
    lateralOffset: 0,
    rootGap: r(1.0),
    cutMode: 'saddle',
    weldBevelDeg: 30,
    rootLand: r(1.0),
    branchLength: r(150, unit === 'in' ? 2 : 0),
    mainLength: r(220, unit === 'in' ? 2 : 0),
    dualEndEnabled: false,
    endBRotationDeg: 90,
    overallLength: r(320, unit === 'in' ? 2 : 0),
    lengthRef: 'tip-to-tip',
    endB: {
      main: {
        shape: 'round',
        height: r(50.8),
        width: r(50.8),
        wallThickness: r(3.05),
        cornerRadius: r(8),
        clockingDeg: 0,
      },
      intersectionAngleDeg: 60,
      lateralOffset: 0,
      rootGap: r(1.0),
      cutMode: 'saddle',
      weldBevelDeg: 30,
      rootLand: r(1.0),
    },
  };
}

export default function App() {
  const [saved] = useState<SavedWorkspaceState>(() => loadSavedWorkspace());
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(saved.activeTab ?? 'sheet');
  const [unit, setUnit] = useState<UnitSystem>(saved.unit ?? 'mm');
  const [exportOpen, setExportOpen] = useState(false);

  const [sheetInput, setSheetInput] = useState<SheetBendInput>(
    () => saved.sheetInput ?? createDefaultSheetInput(saved.unit ?? 'mm')
  );
  const [tubeInput, setTubeInput] = useState<TubeBendInput>(
    () => saved.tubeInput ?? createDefaultTubeInput(saved.unit ?? 'mm')
  );
  const [jointInput, setJointInput] = useState<JointProfileInput>(
    () => saved.jointInput ?? createDefaultJointInput(saved.unit ?? 'mm')
  );
  const [cageInput, setCageInput] = useState<CageAssemblyInput>(
    () => saved.cageInput ?? createDefaultCageInput(saved.unit ?? 'mm')
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ activeTab, unit, sheetInput, tubeInput, jointInput, cageInput })
      );
    } catch {
      // Ignore storage quota or private mode restrictions
    }
  }, [activeTab, unit, sheetInput, tubeInput, jointInput, cageInput]);

  const handleUnitChange = (nextUnit: UnitSystem) => {
    if (nextUnit === unit) return;
    const factor = nextUnit === 'in' ? 1 / 25.4 : 25.4;
    const dec = nextUnit === 'in' ? 3 : 2;
    const conv = (val: number) => Number((val * factor).toFixed(dec));

    setSheetInput((prev) => ({
      ...prev,
      thickness: conv(prev.thickness),
      insideRadius: conv(prev.insideRadius),
      bendWidth: conv(prev.bendWidth),
      vDieOpening: conv(prev.vDieOpening),
      flanges: prev.flanges.map((f) => ({
        ...f,
        length: conv(f.length),
        insideRadius: f.insideRadius !== undefined ? conv(f.insideRadius) : undefined,
      })),
    }));

    setTubeInput((prev) => ({
      ...prev,
      outerDiameter: conv(prev.outerDiameter),
      widthPerp: conv(prev.widthPerp),
      wallThickness: conv(prev.wallThickness),
      centerlineRadius: conv(prev.centerlineRadius),
      trailingStraight: conv(prev.trailingStraight),
      bends: prev.bends.map((b) => ({
        ...b,
        straightBefore: conv(b.straightBefore),
        clrOverride: b.clrOverride !== undefined ? conv(b.clrOverride) : undefined,
      })),
      preformed: prev.preformed
        ? {
            ...prev.preformed,
            stockClr: conv(prev.preformed.stockClr),
            stockLegLength: conv(prev.preformed.stockLegLength),
            sawKerf: conv(prev.preformed.sawKerf),
            weldGap: conv(prev.preformed.weldGap),
          }
        : undefined,
      minClampStraight:
        prev.minClampStraight !== undefined ? conv(prev.minClampStraight) : undefined,
      dieStartOffset:
        prev.dieStartOffset !== undefined ? conv(prev.dieStartOffset) : undefined,
      fixedStock: prev.fixedStock
        ? {
            ...prev.fixedStock,
            stockLength: conv(prev.fixedStock.stockLength),
            leftLegTarget: conv(prev.fixedStock.leftLegTarget),
          }
        : undefined,
    }));

    setJointInput((prev) => ({
      ...prev,
      branch: {
        ...prev.branch,
        height: conv(prev.branch.height),
        width: conv(prev.branch.width),
        wallThickness: conv(prev.branch.wallThickness),
        cornerRadius: conv(prev.branch.cornerRadius),
      },
      main: {
        ...prev.main,
        height: conv(prev.main.height),
        width: conv(prev.main.width),
        wallThickness: conv(prev.main.wallThickness),
        cornerRadius: conv(prev.main.cornerRadius),
      },
      lateralOffset: conv(prev.lateralOffset),
      rootGap: conv(prev.rootGap),
      rootLand: conv(prev.rootLand),
      branchLength: conv(prev.branchLength),
      mainLength: conv(prev.mainLength),
      overallLength: prev.overallLength !== undefined ? conv(prev.overallLength) : undefined,
      endB: prev.endB
        ? {
            ...prev.endB,
            main: {
              ...prev.endB.main,
              height: conv(prev.endB.main.height),
              width: conv(prev.endB.main.width),
              wallThickness: conv(prev.endB.main.wallThickness),
              cornerRadius: conv(prev.endB.main.cornerRadius),
            },
            lateralOffset: conv(prev.endB.lateralOffset),
            rootGap: conv(prev.endB.rootGap),
            rootLand: conv(prev.endB.rootLand),
          }
        : undefined,
    }));

    setCageInput((prev) => {
      const convLen = (val: number) => Number((val * factor).toFixed(nextUnit === 'in' ? 2 : 0));
      return {
        ...prev,
        stockStickLength: convLen(prev.stockStickLength),
        sawKerf: conv(prev.sawKerf),
        weldGap: conv(prev.weldGap),
        primarySpec: {
          ...prev.primarySpec,
          outerDiameter: conv(prev.primarySpec.outerDiameter),
          wallThickness: conv(prev.primarySpec.wallThickness),
        },
        secondarySpec: {
          ...prev.secondarySpec,
          outerDiameter: conv(prev.secondarySpec.outerDiameter),
          wallThickness: conv(prev.secondarySpec.wallThickness),
        },
        dimensions: {
          ...prev.dimensions,
          width: convLen(prev.dimensions.width),
          roofWidth: convLen(prev.dimensions.roofWidth),
          height: convLen(prev.dimensions.height),
          cabinLength: convLen(prev.dimensions.cabinLength),
          frontLength: convLen(prev.dimensions.frontLength),
          rearLength: convLen(prev.dimensions.rearLength),
          harnessHeight: convLen(prev.dimensions.harnessHeight),
        },
        nodes: prev.nodes.map((n) => ({
          ...n,
          x: convLen(n.x),
          y: convLen(n.y),
          z: convLen(n.z),
        })),
        members: prev.members.map((m) => ({
          ...m,
          outerDiameter: conv(m.outerDiameter),
          wallThickness: conv(m.wallThickness),
          clr: conv(m.clr),
        })),
        kitSpec: prev.kitSpec
          ? {
              ...prev.kitSpec,
              frontTrack: convLen(prev.kitSpec.frontTrack),
              rearTrack: convLen(prev.kitSpec.rearTrack),
              rideHeight: convLen(prev.kitSpec.rideHeight),
            }
          : undefined,
      };
    });

    setUnit(nextUnit);
  };

  const sheetResult = useMemo(
    () => calculateSheetBend(sheetInput, unit),
    [sheetInput, unit]
  );
  const tubeResult = useMemo(
    () => calculateTubeBend(tubeInput, unit),
    [tubeInput, unit]
  );
  const jointResult = useMemo(
    () => calculateJointProfile(jointInput),
    [jointInput]
  );
  const cageResult = useMemo(
    () => calculateCageAssembly(cageInput, unit, loadSavedTubeTooling()),
    [cageInput, unit, activeTab]
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenExport={() => setExportOpen(true)}
      />

      <main className="flex-1 print-full">
        {activeTab === 'sheet' && (
          <SheetBendingWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={sheetInput}
            onChange={setSheetInput}
            result={sheetResult}
            onReset={() => setSheetInput(createDefaultSheetInput(unit))}
          />
        )}

        {activeTab === 'tube' && (
          <TubeBendingWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={tubeInput}
            onChange={setTubeInput}
            result={tubeResult}
            onReset={() => setTubeInput(createDefaultTubeInput(unit))}
          />
        )}

        {activeTab === 'joint' && (
          <JointProfilingWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={jointInput}
            onChange={setJointInput}
            result={jointResult}
            onReset={() => setJointInput(createDefaultJointInput(unit))}
          />
        )}

        {activeTab === 'cage' && (
          <CageAssemblyWorkspace
            unit={unit}
            onUnitChange={handleUnitChange}
            input={cageInput}
            onChange={setCageInput}
            result={cageResult}
            onReset={() => setCageInput(createDefaultCageInput(unit))}
            onSendToTubeBender={(nextTube) => {
              setTubeInput(nextTube);
              setActiveTab('tube');
            }}
            onSendToJointNotcher={(nextJoint) => {
              setJointInput(nextJoint);
              setActiveTab('joint');
            }}
            onSendToSheetBender={(nextSheet) => {
              setSheetInput(nextSheet);
              setActiveTab('sheet');
            }}
          />
        )}

        {activeTab === 'materials' && (
          <MaterialSpecView
            unit={unit}
            onUnitChange={handleUnitChange}
            onApplyMaterialToSheet={(materialId) => {
              setSheetInput((prev) => ({ ...prev, materialId }));
              setActiveTab('sheet');
            }}
            onApplyMaterialToTube={(materialId) => {
              setTubeInput((prev) => ({ ...prev, materialId }));
              setActiveTab('tube');
            }}
            onApplyTubeToJoint={(presetIdx) => {
              const p = STANDARD_TUBE_PRESETS[presetIdx];
              if (!p) return;
              const sc = unit === 'in' ? 1 / 25.4 : 1;
              const dec = unit === 'in' ? 3 : 2;
              setJointInput((prev) => ({
                ...prev,
                branch: {
                  ...prev.branch,
                  shape: p.shape,
                  height: Number((p.height * sc).toFixed(dec)),
                  width: Number((p.width * sc).toFixed(dec)),
                  wallThickness: Number((p.wall * sc).toFixed(dec)),
                  cornerRadius: Number((p.radius * sc).toFixed(dec)),
                },
              }));
              setActiveTab('joint');
            }}
            onApplyTubeToolingProfile={(prof) => {
              const sc = unit === 'in' ? 1 / 25.4 : 1;
              const dec = unit === 'in' ? 3 : 2;
              setTubeInput((prev) => ({
                ...prev,
                toolingProfileId: prof.id,
                centerlineRadius: Number((prof.clrMm * sc).toFixed(dec)),
                minClampStraight: Number((prof.minClampStraightMm * sc).toFixed(dec)),
                dieStartOffset: Number((prof.dieStartOffsetMm * sc).toFixed(dec)),
                mandrelType: prof.mandrelType,
                springbackScale: prof.springbackScale,
                baseSpringbackOffsetDeg: prof.baseOffsetDeg ?? 0,
                materialId: prof.materialId ?? prev.materialId,
              }));
              setActiveTab('tube');
            }}
            onApplySheetToolingProfile={(prof) => {
              const sc = unit === 'in' ? 1 / 25.4 : 1;
              const dec = unit === 'in' ? 3 : 2;
              setSheetInput((prev) => ({
                ...prev,
                toolingProfileId: prof.id,
                process: prof.process,
                autoVDie: false,
                vDieOpening: Number((prof.vDieOpeningMm * sc).toFixed(dec)),
                insideRadius: Number((prof.insideRadiusMm * sc).toFixed(dec)),
                kFactorMode: prof.kFactorMode,
                manualKFactor: prof.manualKFactor,
                springbackScale: prof.springbackScale,
                materialId: prof.materialId ?? prev.materialId,
              }));
              setActiveTab('sheet');
            }}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-3 px-6 text-xs text-slate-500 no-print">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <span>FormMet Fabrication Engineering Suite</span>
          <span className="font-mono">
            DIN 6935 K-Factor · Rotary Draw Wall Mechanics · 3D Parametric Tube &amp; Rollcage Assembly
          </span>
        </div>
      </footer>

      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        activeTab={activeTab}
        unit={unit}
        sheetInput={sheetInput}
        sheetResult={sheetResult}
        tubeResult={tubeResult}
        jointInput={jointInput}
        jointResult={jointResult}
        cageInput={cageInput}
        cageResult={cageResult}
      />
    </div>
  );
}
