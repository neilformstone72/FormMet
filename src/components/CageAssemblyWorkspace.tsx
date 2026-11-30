import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  CAGE_STICK_PRESETS,
  DEFAULT_TOOLING_PROFILES,
  formatTubeToolingName,
  MATERIAL_DATABASE,
  mergeTubeToolingProfiles,
  SAW_KERF_PRESETS,
} from '../data/materials';
import {
  CageAssemblyInput,
  CageAssemblyResult,
  CageDimensions,
  CageMemberSpec,
  CageNode,
  CageRuleStandard,
  CageTemplateId,
  ComputedCageMember,
  JointProfileInput,
  LocostAxleType,
  LocostEnginePreset,
  LocostHoodStyle,
  LocostKitSpec,
  LocostScreenStyle,
  LocostSheetPanelSpec,
  SheetBendInput,
  TubeBendInput,
  TubeToolingProfile,
  UnitSystem,
} from '../types/engineering';
import { buildStepIsometricSvgString } from '../utils/cageStepDiagram';
import {
  buildCageGeometryFromTemplate,
  CAGE_TEMPLATE_LIST,
  createDefaultCageDimensions,
  createDefaultFiaPrimarySpec,
  createDefaultFiaSecondarySpec,
  createDefaultLocostDimensions,
  createDefaultLocostKitSpec,
  createDefaultLocostSquareSpec,
  createDefaultPrimarySpec,
  createDefaultSecondarySpec,
} from '../utils/cageTemplates';
import { exportCageCutListCSV, exportCageWorkbookHTML } from '../utils/exporters';
import { convertMassFromKg, formatMass, massUnitLabel } from '../utils/units';
import { Cage3DViewport } from './Cage3DViewport';

const TOOLING_STORAGE_KEY = 'formmet.tubeTooling.v1';
const WORKBOOK_CHECKS_KEY = 'formmet.cageWorkbookChecks.v1';

function loadTubeToolingProfiles(): TubeToolingProfile[] {
  try {
    const raw = window.localStorage.getItem(TOOLING_STORAGE_KEY);
    if (!raw) return DEFAULT_TOOLING_PROFILES;
    return mergeTubeToolingProfiles(JSON.parse(raw));
  } catch {
    return DEFAULT_TOOLING_PROFILES;
  }
}

function loadCheckedSteps(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(WORKBOOK_CHECKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

interface CageAssemblyWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: CageAssemblyInput;
  onChange: (next: CageAssemblyInput) => void;
  result: CageAssemblyResult;
  onReset: () => void;
  onSendToTubeBender: (tubeInput: TubeBendInput) => void;
  onSendToJointNotcher: (jointInput: JointProfileInput) => void;
  onSendToSheetBender?: (sheetInput: SheetBendInput) => void;
}

type CageSubView = '3d' | 'workbook' | 'cutlist' | 'nodes' | 'panels';

export const CageAssemblyWorkspace: React.FC<CageAssemblyWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  result,
  onReset,
  onSendToTubeBender,
  onSendToJointNotcher,
  onSendToSheetBender,
}) => {
  const [subView, setSubView] = useState<CageSubView>('3d');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(
    result.members[0]?.spec.id ?? null
  );
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>(() =>
    loadCheckedSteps()
  );
  const [toolingProfiles, setToolingProfiles] = useState<TubeToolingProfile[]>(() =>
    loadTubeToolingProfiles()
  );

  // Add-member inline composer
  const [showAddMember, setShowAddMember] = useState(false);
  const [newName, setNewName] = useState('Gusset Brace');
  const [newStartNode, setNewStartNode] = useState(input.nodes[0]?.id ?? '');
  const [newMidNode, setNewMidNode] = useState('');
  const [newEndNode, setNewEndNode] = useState(input.nodes[1]?.id ?? '');
  const [newStepNum, setNewStepNum] = useState(4);
  const [newUsePrimary, setNewUsePrimary] = useState(false);

  // Sync tooling profiles from localStorage whenever tab is mounted or focused
  useEffect(() => {
    const sync = () => setToolingProfiles(loadTubeToolingProfiles());
    window.addEventListener('focus', sync);
    return () => window.removeEventListener('focus', sync);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(WORKBOOK_CHECKS_KEY, JSON.stringify(checkedSteps));
    } catch {
      // ignore
    }
  }, [checkedSteps]);

  const dec = unit === 'in' ? 3 : 2;
  const dimDec = unit === 'in' ? 2 : 0;

  const selectedMember: ComputedCageMember | undefined = useMemo(
    () =>
      result.members.find((m) => m.spec.id === selectedMemberId) ??
      result.members[0],
    [result.members, selectedMemberId]
  );

  const rebuildFromDims = (
    templateId: CageTemplateId,
    dims: CageDimensions,
    primarySpec = input.primarySpec,
    secondarySpec = input.secondarySpec,
    kitOverride?: LocostKitSpec
  ) => {
    const allProfiles = [...toolingProfiles, ...DEFAULT_TOOLING_PROFILES];
    const pProf = allProfiles.find((p) => p.id === primarySpec.toolingProfileId);
    const sProf = allProfiles.find((p) => p.id === secondarySpec.toolingProfileId);
    const nextKit =
      templateId === 'locost-chassis'
        ? kitOverride ?? input.kitSpec ?? createDefaultLocostKitSpec(unit)
        : undefined;
    const built = buildCageGeometryFromTemplate(
      templateId,
      dims,
      primarySpec,
      secondarySpec,
      unit,
      pProf?.clrMm ?? (templateId === 'fia-6pt' ? 135 : 139.7),
      sProf?.clrMm ?? (templateId === 'fia-6pt' ? 120 : 114.3),
      nextKit
    );
    onChange({
      ...input,
      templateId,
      projectName: built.projectName,
      ruleStandard: built.ruleStandard,
      primarySpec,
      secondarySpec,
      dimensions: dims,
      nodes: built.nodes,
      members: built.members,
      kitSpec: built.kitSpec,
    });
    setActiveStep(null);
  };

  const handleTemplateSelect = (nextTemplate: CageTemplateId) => {
    if (nextTemplate !== 'locost-chassis' && subView === 'panels') {
      setSubView('3d');
    }
    if (nextTemplate === 'locost-chassis' && input.templateId !== 'locost-chassis') {
      const locDims = createDefaultLocostDimensions(unit);
      const locPrimary =
        input.templateId === 'fia-6pt' ? createDefaultPrimarySpec(unit) : input.primarySpec;
      const locSq = createDefaultLocostSquareSpec(unit);
      const locKit = createDefaultLocostKitSpec(unit);
      rebuildFromDims('locost-chassis', locDims, locPrimary, locSq, locKit);
      return;
    }
    if (nextTemplate === 'fia-6pt') {
      const dims =
        input.templateId === 'locost-chassis'
          ? createDefaultCageDimensions(unit)
          : input.dimensions;
      rebuildFromDims(
        'fia-6pt',
        dims,
        createDefaultFiaPrimarySpec(unit),
        createDefaultFiaSecondarySpec(unit),
        undefined
      );
      return;
    }
    if (
      nextTemplate !== 'locost-chassis' &&
      (input.templateId === 'locost-chassis' || input.templateId === 'fia-6pt')
    ) {
      const stdDims =
        input.templateId === 'locost-chassis'
          ? createDefaultCageDimensions(unit)
          : input.dimensions;
      rebuildFromDims(
        nextTemplate,
        stdDims,
        createDefaultPrimarySpec(unit),
        createDefaultSecondarySpec(unit),
        undefined
      );
      return;
    }
    rebuildFromDims(nextTemplate, input.dimensions);
  };

  const applyRulebookTubeSpecs = (targetRule: 'fia-appj' | 'scca') => {
    const nextPrimary =
      targetRule === 'fia-appj'
        ? createDefaultFiaPrimarySpec(unit)
        : createDefaultPrimarySpec(unit);
    const nextSecondary =
      targetRule === 'fia-appj'
        ? createDefaultFiaSecondarySpec(unit)
        : createDefaultSecondarySpec(unit);
    const allProfiles = [...toolingProfiles, ...DEFAULT_TOOLING_PROFILES];
    const pProf = allProfiles.find((p) => p.id === nextPrimary.toolingProfileId);
    const sProf = allProfiles.find((p) => p.id === nextSecondary.toolingProfileId);
    const s = unit === 'in' ? 1 / 25.4 : 1;
    const pClr = pProf
      ? Number((pProf.clrMm * s).toFixed(dec))
      : Number((nextPrimary.outerDiameter * 3).toFixed(dec));
    const sClr = sProf
      ? Number((sProf.clrMm * s).toFixed(dec))
      : Number((nextSecondary.outerDiameter * 3).toFixed(dec));

    const updatedMembers = input.members.map((m) => {
      if (m.shape === 'square' || m.role === 'suspension') return m;
      const isPrimary =
        m.role === 'hoop' ||
        m.role === 'pillar' ||
        (Math.abs(m.outerDiameter - input.primarySpec.outerDiameter) < 0.05 &&
          Math.abs(m.wallThickness - input.primarySpec.wallThickness) < 0.05);
      const spec = isPrimary ? nextPrimary : nextSecondary;
      const clr = isPrimary ? pClr : sClr;
      return {
        ...m,
        outerDiameter: spec.outerDiameter,
        wallThickness: spec.wallThickness,
        materialId: spec.materialId,
        toolingProfileId: spec.toolingProfileId,
        clr,
      };
    });

    onChange({
      ...input,
      ruleStandard: targetRule,
      primarySpec: nextPrimary,
      secondarySpec: nextSecondary,
      members: updatedMembers,
    });
  };

  const updateKitSpec = (patch: Partial<LocostKitSpec>, rebuildChassis = false) => {
    const base = input.kitSpec ?? createDefaultLocostKitSpec(unit);
    const nextKit = { ...base, ...patch };
    if (rebuildChassis) {
      rebuildFromDims(
        input.templateId,
        input.dimensions,
        input.primarySpec,
        input.secondarySpec,
        nextKit
      );
    } else {
      onChange({ ...input, kitSpec: nextKit });
    }
  };

  const openPanelInSheetBender = (panel: LocostSheetPanelSpec) => {
    if (!onSendToSheetBender) return;
    const s = unit === 'in' ? 1 / 25.4 : 1;
    const r = (mm: number, d = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(d));
    const flanges = panel.flangesMm.map((fl, idx) => ({
      id: `loc-${panel.id}-${idx}`,
      length: r(fl, unit === 'in' ? 2 : 1),
      bendAngle: panel.bendAngles[idx] ?? 90,
      direction: 'up' as const,
    }));
    onSendToSheetBender({
      materialId: panel.materialId,
      customUtsMPa: 228,
      customYieldMPa: 193,
      customModulusGPa: 70,
      thickness: r(panel.thicknessMm),
      insideRadius: r(panel.thicknessMm * 1.25),
      bendWidth: r(panel.flatLengthMm, unit === 'in' ? 2 : 1),
      process: 'air',
      kFactorMode: 'auto',
      manualKFactor: 0.42,
      vDieOpening: r(panel.thicknessMm * 8, unit === 'in' ? 2 : 1),
      autoVDie: true,
      dimensionRef: 'outside',
      flanges,
    });
  };

  const updateDimension = (key: keyof CageDimensions, val: number) => {
    const nextDims = { ...input.dimensions, [key]: val };
    rebuildFromDims(input.templateId, nextDims);
  };

  const updateGroupSpec = (
    group: 'primarySpec' | 'secondarySpec',
    patch: Partial<CageAssemblyInput['primarySpec']>
  ) => {
    const prevGroup = input[group];
    const nextGroup = { ...prevGroup, ...patch };
    const prof = toolingProfiles.find((p) => p.id === nextGroup.toolingProfileId);
    const s = unit === 'in' ? 1 / 25.4 : 1;
    const clrVal = prof
      ? Number((prof.clrMm * s).toFixed(dec))
      : Number((nextGroup.outerDiameter * 3).toFixed(dec));

    const updatedMembers = input.members.map((m) => {
      const matchesGroup =
        Math.abs(m.outerDiameter - prevGroup.outerDiameter) < 0.05 &&
        Math.abs(m.wallThickness - prevGroup.wallThickness) < 0.05;
      if (!matchesGroup) return m;
      return {
        ...m,
        outerDiameter: nextGroup.outerDiameter,
        wallThickness: nextGroup.wallThickness,
        materialId: nextGroup.materialId,
        toolingProfileId: nextGroup.toolingProfileId,
        clr: clrVal,
      };
    });

    onChange({
      ...input,
      [group]: nextGroup,
      members: updatedMembers,
    });
  };

  const updateNodeCoord = (
    nodeId: string,
    axis: 'x' | 'y' | 'z',
    val: number
  ) => {
    onChange({
      ...input,
      nodes: input.nodes.map((n) => (n.id === nodeId ? { ...n, [axis]: val } : n)),
    });
  };

  const updateMember = (memberId: string, patch: Partial<CageMemberSpec>) => {
    onChange({
      ...input,
      members: input.members.map((m) =>
        m.id === memberId ? { ...m, ...patch } : m
      ),
    });
  };

  const removeMember = (memberId: string) => {
    if (input.members.length <= 1) return;
    onChange({
      ...input,
      members: input.members.filter((m) => m.id !== memberId),
    });
    if (selectedMemberId === memberId) setSelectedMemberId(null);
  };

  const addCustomMember = () => {
    if (!newStartNode || !newEndNode || newStartNode === newEndNode) return;
    const spec = newUsePrimary ? input.primarySpec : input.secondarySpec;
    const prof = toolingProfiles.find((p) => p.id === spec.toolingProfileId);
    const s = unit === 'in' ? 1 / 25.4 : 1;
    const nextCode = `M${input.members.length + 1}`;
    const nodeIds =
      newMidNode && newMidNode !== newStartNode && newMidNode !== newEndNode
        ? [newStartNode, newMidNode, newEndNode]
        : [newStartNode, newEndNode];
    const nextMember: CageMemberSpec = {
      id: `custom-${Date.now()}`,
      code: nextCode,
      name: newName.trim() || `Custom Brace ${nextCode}`,
      role: 'brace',
      kind: nodeIds.length >= 3 ? 'bent' : 'straight',
      nodeIds,
      outerDiameter: spec.outerDiameter,
      wallThickness: spec.wallThickness,
      materialId: spec.materialId,
      clr: prof ? Number((prof.clrMm * s).toFixed(dec)) : Number((spec.outerDiameter * 3).toFixed(dec)),
      toolingProfileId: spec.toolingProfileId,
      stepOrder: Math.max(1, newStepNum),
      copeStart: true,
      copeEnd: true,
    };
    onChange({
      ...input,
      members: [...input.members, nextMember],
    });
    setSelectedMemberId(nextMember.id);
    setShowAddMember(false);
  };

  const stepNumbers = result.steps.map((s) => s.stepNumber);
  const completedCount = result.steps.filter(
    (s) => checkedSteps[`${input.templateId}:${s.stepNumber}`]
  ).length;
  const passedRulesCount = result.ruleChecks.filter((r) => r.status === 'pass').length;

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* LEFT ENGINEERING SIDEBAR */}
        <aside className="w-full lg:w-[345px] shrink-0 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200 no-print">
          {/* Header & Units */}
          <div className="p-4 flex items-center justify-between gap-2">
            <div>
              <h1 className="text-sm font-semibold text-slate-900">
                Rollcage &amp; Chassis Builder
              </h1>
              <p className="text-[11px] text-slate-500">
                3D assembly, cut nesting &amp; step workbook
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="flex items-center bg-slate-100 p-0.5 rounded border border-slate-200">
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
                    className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer whitespace-nowrap ${
                      unit === u.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {u.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onReset}
                title="Reset assembly template"
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded border border-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Template & Rulebook */}
          <div className="p-4 space-y-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Chassis / Cage Template
              </label>
              <select
                value={input.templateId}
                onChange={(e) =>
                  handleTemplateSelect(e.target.value as CageTemplateId)
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-2 focus:outline-blue-600"
              >
                {CAGE_TEMPLATE_LIST.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Rulebook Spec
                </label>
                <select
                  value={input.ruleStandard}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      ruleStandard: e.target.value as CageRuleStandard,
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="fia-appj">FIA Appendix J (Art. 253 — Intl)</option>
                  <option value="scca">SCCA / NASA GCR (USA)</option>
                  <option value="nhra">NHRA Drag (USA)</option>
                  <option value="ultra4">Ultra4 Off-Road</option>
                  <option value="custom">Custom / Locost</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Project Title
                </label>
                <input
                  type="text"
                  value={input.projectName}
                  onChange={(e) =>
                    onChange({ ...input, projectName: e.target.value })
                  }
                  className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                />
              </div>
            </div>
            {input.templateId !== 'locost-chassis' &&
              (input.ruleStandard === 'fia-appj' || input.ruleStandard === 'scca') && (
                <button
                  type="button"
                  onClick={() =>
                    applyRulebookTubeSpecs(
                      input.ruleStandard === 'fia-appj' ? 'fia-appj' : 'scca'
                    )
                  }
                  className="w-full px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
                >
                  {input.ruleStandard === 'fia-appj'
                    ? unit === 'in'
                      ? 'Apply FIA Art. 253 Tubes (1.772"×.098" / 1.575"×.079" CDS)'
                      : 'Apply FIA Art. 253 Tubes (45×2.5 / 40×2.0 mm CDS)'
                    : unit === 'in'
                      ? 'Apply SCCA/NASA Tubes (1.75"×.120" / 1.50"×.095" 4130)'
                      : 'Apply SCCA/NASA Tubes (44.5×3.05 / 38.1×2.41 mm 4130)'}
                </button>
              )}
          </div>

          {/* Parametric Overall Dimensions */}
          <div className="p-4 space-y-2.5">
            <div className="text-xs font-semibold text-slate-900">
              Parametric Envelope ({unit})
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['width', input.kitSpec ? 'Cockpit Width' : 'Floor Width'],
                  ['roofWidth', input.kitSpec ? 'Hoop Width' : 'Roof Width'],
                  ['height', 'Hoop Height'],
                  ['cabinLength', input.kitSpec ? 'Cockpit Span' : 'Cabin Span'],
                  ['frontLength', input.kitSpec ? 'Engine/Nose Bay' : 'Front Extension'],
                  ['rearLength', input.kitSpec ? 'Rear Tail Bay' : 'Rear Strut'],
                  ['harnessHeight', input.kitSpec ? 'Tub Side Height' : 'Harness Ht'],
                ] as Array<[keyof CageDimensions, string]>
              ).map(([key, label]) => (
                <label key={key} className="block">
                  <span className="block text-[11px] text-slate-600 mb-0.5">
                    {label}
                  </span>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.25 : 10}
                    value={Number(input.dimensions[key].toFixed(dimDec))}
                    onChange={(e) =>
                      updateDimension(key, Math.max(1, Number(e.target.value) || 0))
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Locost Seven Full-Car Configuration Panel */}
          {input.kitSpec && (
            <div className="p-4 space-y-3 bg-emerald-50/40">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">
                  Locost Kit Car Sub-Assemblies
                </span>
                <span className="text-[10px] font-mono text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                  RON CHAMPION BOOK
                </span>
              </div>

              <div className="space-y-2">
                <label className="block">
                  <span className="block text-[11px] text-slate-600 mb-0.5">
                    Engine &amp; Gearbox Donor
                  </span>
                  <select
                    value={input.kitSpec.enginePreset}
                    onChange={(e) =>
                      updateKitSpec({
                        enginePreset: e.target.value as LocostEnginePreset,
                      })
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  >
                    <option value="ford-zetec-t9">Ford Zetec 2.0 + Type-9 5-Spd</option>
                    <option value="mazda-miata">Mazda MX-5 / Miata BP 1.8</option>
                    <option value="bike-hayabusa">Suzuki Hayabusa 1340 BEC</option>
                  </select>
                </label>

                <label className="block">
                  <span className="block text-[11px] text-slate-600 mb-0.5">
                    Rear Axle &amp; Links
                  </span>
                  <select
                    value={input.kitSpec.rearAxleType}
                    onChange={(e) =>
                      updateKitSpec(
                        { rearAxleType: e.target.value as LocostAxleType },
                        true
                      )
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  >
                    <option value="live-axle">Escort Live Axle (4-Link + Panhard)</option>
                    <option value="irs-diff">Sierra IRS Diff (Double Wishbone)</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <label className="block">
                  <span className="block text-[10px] text-slate-500">
                    F Track ({unit})
                  </span>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.25 : 5}
                    value={Number(input.kitSpec.frontTrack.toFixed(dimDec))}
                    onChange={(e) =>
                      updateKitSpec(
                        { frontTrack: Math.max(20, Number(e.target.value) || 20) },
                        true
                      )
                    }
                    className="w-full px-1.5 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] text-slate-500">
                    R Track ({unit})
                  </span>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.25 : 5}
                    value={Number(input.kitSpec.rearTrack.toFixed(dimDec))}
                    onChange={(e) =>
                      updateKitSpec(
                        { rearTrack: Math.max(20, Number(e.target.value) || 20) },
                        true
                      )
                    }
                    className="w-full px-1.5 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] text-slate-500">
                    Ride Ht ({unit})
                  </span>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.25 : 5}
                    value={Number(input.kitSpec.rideHeight.toFixed(dimDec))}
                    onChange={(e) =>
                      updateKitSpec({
                        rideHeight: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full px-1.5 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="block text-[10px] text-slate-500">Wheel Rim</span>
                  <select
                    value={input.kitSpec.wheelDiameterIn}
                    onChange={(e) =>
                      updateKitSpec({ wheelDiameterIn: Number(e.target.value) })
                    }
                    className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                  >
                    <option value={13}>13&quot; Minilite</option>
                    <option value={14}>14&quot; Alloy</option>
                    <option value={15}>15&quot; Track</option>
                  </select>
                </label>
                <label className="block">
                  <span className="block text-[10px] text-slate-500">Tire Width</span>
                  <select
                    value={input.kitSpec.tireWidthMm}
                    onChange={(e) =>
                      updateKitSpec({ tireWidthMm: Number(e.target.value) })
                    }
                    className="w-full px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                  >
                    <option value={185}>185 Section</option>
                    <option value={195}>195 Section</option>
                    <option value={205}>205 Section</option>
                    <option value={225}>225 Semi-Slick</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="block text-[10px] text-slate-500">Bonnet / Hood</span>
                  <select
                    value={input.kitSpec.hoodStyle}
                    onChange={(e) =>
                      updateKitSpec({ hoodStyle: e.target.value as LocostHoodStyle })
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  >
                    <option value="open">Open Engine Bay</option>
                    <option value="alloy-louvered">Louvered Alloy</option>
                    <option value="painted">Painted GRP</option>
                  </select>
                </label>
                <label className="block">
                  <span className="block text-[10px] text-slate-500">Screen</span>
                  <select
                    value={input.kitSpec.screenStyle}
                    onChange={(e) =>
                      updateKitSpec({
                        screenStyle: e.target.value as LocostScreenStyle,
                      })
                    }
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                  >
                    <option value="full-windscreen">Full Windscreen</option>
                    <option value="aero-screen">Race Aeroscreen</option>
                  </select>
                </label>
              </div>

              {/* Paint Swatches */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-600">Body Paint</span>
                <div className="flex items-center gap-1">
                  {[
                    { hex: '#14532d', name: 'British Racing Green' },
                    { hex: '#eab308', name: 'Caterham Yellow' },
                    { hex: '#b91c1c', name: 'Lotus Red' },
                    { hex: '#0284c7', name: 'Gulf Blue' },
                    { hex: '#1e293b', name: 'Obsidian Black' },
                    { hex: '#cbd5e1', name: 'Raw Alloy' },
                  ].map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.name}
                      onClick={() => updateKitSpec({ bodyColor: sw.hex })}
                      style={{ backgroundColor: sw.hex }}
                      className={`w-4 h-4 rounded-xs border cursor-pointer ${
                        input.kitSpec?.bodyColor === sw.hex
                          ? 'ring-2 ring-blue-600 border-white'
                          : 'border-slate-300'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={input.kitSpec.bodyColor}
                    onChange={(e) => updateKitSpec({ bodyColor: e.target.value })}
                    title="Custom paint color"
                    className="w-5 h-5 p-0 border border-slate-300 rounded cursor-pointer"
                  />
                </div>
              </div>

              {/* Visibility Toggles */}
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {(
                  [
                    ['showSuspension', 'Suspension'],
                    ['showDrivetrain', 'Drivetrain'],
                    ['showAlloySkins', 'Alloy Skins'],
                    ['showBodywork', 'Bodywork'],
                    ['showWheels', 'Wheels'],
                  ] as const
                ).map(([k, lbl]) => {
                  const active = input.kitSpec![k];
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => updateKitSpec({ [k]: !active })}
                      className={`px-2 py-0.5 text-[11px] rounded border cursor-pointer ${
                        active
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tube Specs & Springback Profiles */}
          <div className="p-4 space-y-3">
            <div className="text-xs font-semibold text-slate-900">
              Tube Specs &amp; Springback Profiles
            </div>

            {/* Primary Hoop Spec */}
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md space-y-2">
              <div className="text-[11px] font-semibold text-slate-800">
                Primary Hoops &amp; Pillars
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="block text-[10px] text-slate-500">OD ({unit})</span>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.0625 : 0.5}
                    value={input.primarySpec.outerDiameter}
                    onChange={(e) =>
                      updateGroupSpec('primarySpec', {
                        outerDiameter: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] text-slate-500">Wall ({unit})</span>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.primarySpec.wallThickness}
                    onChange={(e) =>
                      updateGroupSpec('primarySpec', {
                        wallThickness: Math.max(0.1, Number(e.target.value) || 0.1),
                      })
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={input.primarySpec.materialId}
                  onChange={(e) =>
                    updateGroupSpec('primarySpec', { materialId: e.target.value })
                  }
                  className="px-2 py-1 text-[11px] bg-white border border-slate-300 rounded"
                >
                  {MATERIAL_DATABASE.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <select
                  value={input.primarySpec.toolingProfileId ?? ''}
                  onChange={(e) =>
                    updateGroupSpec('primarySpec', {
                      toolingProfileId: e.target.value || undefined,
                    })
                  }
                  title="Assigned Die & Springback Profile"
                  className="px-2 py-1 text-[11px] bg-white border border-slate-300 rounded"
                >
                  <option value="">Default 3×D Die</option>
                  {toolingProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {formatTubeToolingName(p, unit)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Secondary Bracing Spec */}
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md space-y-2">
              <div className="text-[11px] font-semibold text-slate-800">
                Secondary Bracing &amp; Struts
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="block text-[10px] text-slate-500">OD ({unit})</span>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.0625 : 0.5}
                    value={input.secondarySpec.outerDiameter}
                    onChange={(e) =>
                      updateGroupSpec('secondarySpec', {
                        outerDiameter: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] text-slate-500">Wall ({unit})</span>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.secondarySpec.wallThickness}
                    onChange={(e) =>
                      updateGroupSpec('secondarySpec', {
                        wallThickness: Math.max(0.1, Number(e.target.value) || 0.1),
                      })
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={input.secondarySpec.materialId}
                  onChange={(e) =>
                    updateGroupSpec('secondarySpec', { materialId: e.target.value })
                  }
                  className="px-2 py-1 text-[11px] bg-white border border-slate-300 rounded"
                >
                  {MATERIAL_DATABASE.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <select
                  value={input.secondarySpec.toolingProfileId ?? ''}
                  onChange={(e) =>
                    updateGroupSpec('secondarySpec', {
                      toolingProfileId: e.target.value || undefined,
                    })
                  }
                  title="Assigned Die & Springback Profile"
                  className="px-2 py-1 text-[11px] bg-white border border-slate-300 rounded"
                >
                  <option value="">Default 3×D Die</option>
                  {toolingProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {formatTubeToolingName(p, unit)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Stick Stock & Saw Kerf */}
          <div className="p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">
                Raw Stock Sticks &amp; Saw Kerf
              </span>
              <span className="text-[10px] font-mono text-slate-500 uppercase">
                {unit === 'in' ? 'Imperial' : 'Metric'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {CAGE_STICK_PRESETS.filter((st) => st.system === unit).map((st) => {
                const targetVal = Number(
                  (unit === 'in' ? st.lengthMm / 25.4 : st.lengthMm).toFixed(
                    unit === 'in' ? 1 : 0
                  )
                );
                const active = Math.abs(input.stockStickLength - targetVal) < (unit === 'in' ? 0.5 : 10);
                return (
                  <button
                    key={st.id}
                    type="button"
                    title={st.label}
                    onClick={() =>
                      onChange({ ...input, stockStickLength: targetVal })
                    }
                    className={`px-2 py-1 text-[11px] font-mono rounded border cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {st.shortLabel}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="block text-[10px] text-slate-500">
                  Stick ({unit})
                </span>
                <input
                  type="number"
                  value={input.stockStickLength}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      stockStickLength: Math.max(50, Number(e.target.value) || 100),
                    })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block">
                <span className="block text-[10px] text-slate-500">
                  Kerf ({unit})
                </span>
                <input
                  type="number"
                  step={unit === 'in' ? 0.01 : 0.2}
                  value={input.sawKerf}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      sawKerf: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
              <label className="block">
                <span className="block text-[10px] text-slate-500">
                  Root Gap ({unit})
                </span>
                <input
                  type="number"
                  step={unit === 'in' ? 0.01 : 0.2}
                  value={input.weldGap}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      weldGap: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-1">
              {SAW_KERF_PRESETS.map((kp) => (
                <button
                  key={kp.id}
                  type="button"
                  title={unit === 'in' ? kp.descIn : kp.descMm}
                  onClick={() =>
                    onChange({
                      ...input,
                      sawKerf: unit === 'in' ? kp.kerfIn : kp.kerfMm,
                    })
                  }
                  className="px-1.5 py-0.5 text-[10px] bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded cursor-pointer"
                >
                  {unit === 'in' ? kp.labelIn : kp.labelMm}
                </button>
              ))}
            </div>
          </div>

          {/* Add Member & Member Quick List */}
          <div className="p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">
                Tube Members ({result.members.length})
              </span>
              <button
                type="button"
                onClick={() => setShowAddMember((v) => !v)}
                className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                Add Tube
              </button>
            </div>

            {showAddMember && (
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md space-y-2">
                <input
                  type="text"
                  placeholder="Member name (e.g. Rear X-Brace)"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <select
                    value={newStartNode}
                    onChange={(e) => setNewStartNode(e.target.value)}
                    className="px-1.5 py-1 text-[11px] bg-white border border-slate-300 rounded"
                  >
                    {input.nodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        Start: {n.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newMidNode}
                    onChange={(e) => setNewMidNode(e.target.value)}
                    className="px-1.5 py-1 text-[11px] bg-white border border-slate-300 rounded"
                  >
                    <option value="">Straight</option>
                    {input.nodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        Bend @ {n.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newEndNode}
                    onChange={(e) => setNewEndNode(e.target.value)}
                    className="px-1.5 py-1 text-[11px] bg-white border border-slate-300 rounded"
                  >
                    {input.nodes.map((n) => (
                      <option key={n.id} value={n.id}>
                        End: {n.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1 text-[11px] text-slate-600">
                    Step
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={newStepNum}
                      onChange={(e) => setNewStepNum(Number(e.target.value) || 1)}
                      className="w-12 px-1.5 py-0.5 text-xs font-mono bg-white border border-slate-300 rounded"
                    />
                  </label>
                  <label className="flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newUsePrimary}
                      onChange={(e) => setNewUsePrimary(e.target.checked)}
                    />
                    Primary OD
                  </label>
                  <button
                    type="button"
                    onClick={addCustomMember}
                    className="px-2.5 py-1 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>
            )}

            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-md">
              {result.members.map((m) => {
                const isSel = selectedMember?.spec.id === m.spec.id;
                return (
                  <div
                    key={m.spec.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs cursor-pointer ${
                      isSel ? 'bg-amber-50 text-slate-900' : 'hover:bg-slate-50'
                    }`}
                    onClick={() => setSelectedMemberId(m.spec.id)}
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-slate-900 mr-1.5">
                        {m.spec.code}
                      </span>
                      <span className="truncate text-slate-700">{m.spec.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-[11px] tabular-nums text-slate-500">
                        {m.cutLength.toFixed(0)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeMember(m.spec.id);
                        }}
                        title="Remove tube"
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* MAIN RIGHT ENGINEERING STAGE */}
        <section className="flex-1 min-w-0 w-full space-y-4">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
            <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
              <div className="text-[11px] text-slate-500">Total Cut Stock</div>
              <div className="text-base font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                {result.totalCutStockLength.toFixed(1)} {unit}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
              <div className="text-[11px] text-slate-500">Sticks Required</div>
              <div className="text-base font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                {result.totalSticksNeeded} sticks ({result.overallWastePct.toFixed(1)}% drop)
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
              <div className="text-[11px] text-slate-500">Dry Cage Mass</div>
              <div className="text-base font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                {formatMass(result.totalWeightKg, unit, 1)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
              <div className="text-[11px] text-slate-500">Bends / Coped Ends</div>
              <div className="text-base font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                {result.totalBends} bends · {result.totalCopedEnds} copes
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
              <div className="text-[11px] text-slate-500">Weld Nodes</div>
              <div className="text-base font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                {result.totalWeldNodes} nodes
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5">
              <div className="text-[11px] text-slate-500">Rule Audit</div>
              <div className="text-base font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                {passedRulesCount}/{result.ruleChecks.length} pass
              </div>
            </div>
          </div>

          {/* Locost Seven Complete Vehicle Curb Weight & Balance Banner */}
          {result.kitSummary && (
            <div className="bg-slate-900 text-slate-100 rounded-lg px-4 py-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 items-center">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Est. Curb Weight
                </div>
                <div className="text-base font-mono font-bold text-emerald-400 tabular-nums">
                  {formatMass(result.kitSummary.totalCurbWeightKg, unit, 1)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  F / R Balance
                </div>
                <div className="text-sm font-mono font-semibold tabular-nums">
                  {result.kitSummary.frontWeightPct.toFixed(1)}% /{' '}
                  {(100 - result.kitSummary.frontWeightPct).toFixed(1)}%
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Wheelbase
                </div>
                <div className="text-sm font-mono font-semibold tabular-nums">
                  {result.kitSummary.wheelbase} {unit}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Spaceframe
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-200">
                  {formatMass(result.kitSummary.chassisWeightKg, unit, 1)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Suspension
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-200">
                  {formatMass(result.kitSummary.suspensionWeightKg, unit, 1)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Drivetrain
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-200">
                  {formatMass(result.kitSummary.drivetrainWeightKg, unit, 1)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Alloy + Body
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-200">
                  {formatMass(
                    result.kitSummary.alloyPanelsWeightKg +
                      result.kitSummary.cosmeticWeightKg,
                    unit,
                    1
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Warnings */}
          {result.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 text-xs text-amber-900 space-y-1 no-print">
              {result.warnings.slice(0, 3).map((w, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* View Switcher & Quick Exports */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg px-3 py-2 no-print">
            <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md">
              {(
                [
                  ['3d', '3D Assembly'],
                  ['workbook', `Build Workbook (${result.steps.length})`],
                  ['cutlist', 'Cut List & Stick Nesting'],
                  ...(result.kitSummary
                    ? [['panels', `Alloy Panels & Car BOM (${result.kitSummary.sheetPanels.length})`] as [CageSubView, string]]
                    : []),
                  ['nodes', 'Nodes & Rule Checks'],
                ] as Array<[CageSubView, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSubView(id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    subView === id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => exportCageCutListCSV(input, result, unit)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                Master Cut CSV
              </button>
              <button
                type="button"
                onClick={() => exportCageWorkbookHTML(input, result, unit)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Download Assembly Workbook (.html)
              </button>
            </div>
          </div>

          {/* VIEW 1: 3D ASSEMBLY VIEWPORT + MEMBER INSPECTOR */}
          {subView === '3d' && (
            <div className="space-y-4">
              {/* Step Playback Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-4 py-2.5 no-print">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium text-slate-600 mr-1">
                    Build Step:
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveStep(null)}
                    className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                      activeStep === null
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    All Complete
                  </button>
                  {stepNumbers.map((sn) => (
                    <button
                      key={sn}
                      type="button"
                      onClick={() => setActiveStep(sn)}
                      className={`px-2.5 py-1 text-xs font-mono font-medium rounded cursor-pointer whitespace-nowrap ${
                        activeStep === sn
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {String(sn).padStart(2, '0')}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (activeStep === null) {
                        setActiveStep(stepNumbers[0] ?? 1);
                      } else {
                        const idx = stepNumbers.indexOf(activeStep);
                        setActiveStep(idx > 0 ? stepNumbers[idx - 1] : null);
                      }
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeStep === null) {
                        setActiveStep(stepNumbers[0] ?? 1);
                      } else {
                        const idx = stepNumbers.indexOf(activeStep);
                        setActiveStep(
                          idx < stepNumbers.length - 1 ? stepNumbers[idx + 1] : null
                        );
                      }
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <Cage3DViewport
                result={result}
                nodes={input.nodes}
                unit={unit}
                selectedMemberId={selectedMemberId}
                onSelectMember={setSelectedMemberId}
                activeStep={activeStep}
                kitSpec={input.kitSpec}
                dimensions={input.dimensions}
              />

              {/* Selected Member Engineering Card */}
              {selectedMember && (
                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-bold text-slate-900">
                          {selectedMember.spec.code}
                        </span>
                        <span>·</span>
                        <span>Step {selectedMember.spec.stepOrder}</span>
                        <span>·</span>
                        <span>Stick {selectedMember.assignedStickId ?? '-'}</span>
                        {selectedMember.toolingName && (
                          <>
                            <span>·</span>
                            <span>Die: {selectedMember.toolingName}</span>
                          </>
                        )}
                      </div>
                      <h2 className="text-base font-semibold text-slate-900 mt-0.5">
                        {selectedMember.spec.name}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {selectedMember.tubeInput && (
                        <button
                          type="button"
                          onClick={() => onSendToTubeBender(selectedMember.tubeInput!)}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Open in Tube Bender
                        </button>
                      )}
                      {selectedMember.dualJointInput && (
                        <button
                          type="button"
                          onClick={() =>
                            onSendToJointNotcher(selectedMember.dualJointInput!)
                          }
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Open 1:1 Cope Wrap
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    {/* Cut & Geometry */}
                    <div className="space-y-1.5">
                      <div className="font-semibold text-slate-800">
                        Stock &amp; Step Assignment
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Physical Cut Length</span>
                        <span className="font-mono font-semibold tabular-nums">
                          {selectedMember.cutLength.toFixed(2)} {unit}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Centerline Span</span>
                        <span className="font-mono tabular-nums">
                          {selectedMember.centerlineLength.toFixed(2)} {unit}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Section / Weight</span>
                        <span className="font-mono tabular-nums">
                          {selectedMember.spec.outerDiameter.toFixed(2)}×
                          {selectedMember.spec.wallThickness.toFixed(2)} {unit} ·{' '}
                          {formatMass(selectedMember.weightKg, unit, 2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-slate-500">Assembly Step #</span>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={selectedMember.spec.stepOrder}
                          onChange={(e) =>
                            updateMember(selectedMember.spec.id, {
                              stepOrder: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-16 px-2 py-0.5 text-xs font-mono text-right border border-slate-300 rounded"
                        />
                      </div>
                    </div>

                    {/* Bend & Springback */}
                    <div className="space-y-1.5">
                      <div className="font-semibold text-slate-800">
                        Bend &amp; Springback Marks
                      </div>
                      {selectedMember.bends.length === 0 ? (
                        <p className="text-slate-500">
                          Straight tube — zero rotary bends required.
                        </p>
                      ) : (
                        <div className="space-y-1">
                          {selectedMember.bends.map((b, i) => (
                            <div
                              key={i}
                              className="flex items-center justify-between bg-slate-50 px-2 py-1 rounded border border-slate-200 font-mono text-[11px] tabular-nums"
                            >
                              <span>
                                B{i + 1}: {b.bendAngleDeg.toFixed(1)}° → Pull{' '}
                                <strong className="text-blue-700">
                                  {b.overbendAngleDeg.toFixed(1)}°
                                </strong>
                              </span>
                              <span className="text-slate-500">
                                SOB {b.sobPosition.toFixed(1)} {unit}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Coping & Clocking */}
                    <div className="space-y-1.5">
                      <div className="font-semibold text-slate-800">
                        Compound Coping &amp; Twist
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Start Cope</span>
                        <span className="font-mono tabular-nums">
                          {selectedMember.startCope
                            ? `${selectedMember.startCope.targetMemberCode} @ ${selectedMember.startCope.intersectionAngleDeg.toFixed(1)}°`
                            : 'Square / Floor Box'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">End Cope</span>
                        <span className="font-mono tabular-nums">
                          {selectedMember.endCope
                            ? `${selectedMember.endCope.targetMemberCode} @ ${selectedMember.endCope.intersectionAngleDeg.toFixed(1)}°`
                            : 'Square / Floor Box'}
                        </span>
                      </div>
                      {selectedMember.startCope &&
                        selectedMember.endCope &&
                        selectedMember.spec.kind === 'straight' && (
                          <div className="flex justify-between">
                            <span className="text-slate-500">End-to-End Twist</span>
                            <span className="font-mono font-semibold text-blue-700 tabular-nums">
                              {selectedMember.endBRotationDeg.toFixed(1)}°
                            </span>
                          </div>
                        )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* VIEW 2: STEP-BY-STEP ASSEMBLY BUILD WORKBOOK */}
          {subView === 'workbook' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg px-4 py-3 no-print">
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Shop Assembly Workbook — {input.projectName}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {completedCount} of {result.steps.length} assembly stages verified
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCheckedSteps({})}
                    className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md cursor-pointer"
                  >
                    Clear Checks
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-blue-600" />
                    Print Booklet
                  </button>
                  <button
                    type="button"
                    onClick={() => exportCageWorkbookHTML(input, result, unit)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Save HTML Manual
                  </button>
                </div>
              </div>

              {result.steps.map((step) => {
                const checkKey = `${input.templateId}:${step.stepNumber}`;
                const isChecked = Boolean(checkedSteps[checkKey]);
                const svgMarkup = buildStepIsometricSvgString(result, step, 440, 250);

                return (
                  <article
                    key={step.stepNumber}
                    className={`bg-white border rounded-lg p-5 space-y-4 ${
                      isChecked ? 'border-emerald-300' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-1 text-xs font-mono font-bold text-white bg-slate-900 rounded">
                          STEP {String(step.stepNumber).padStart(2, '0')}
                        </span>
                        <div>
                          <h3 className="text-base font-semibold text-slate-900">
                            {step.title}
                          </h3>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {step.stageSummary} · +{formatMass(step.stepWeightKg, unit, 1)} (Cumulative{' '}
                            {formatMass(step.cumulativeWeightKg, unit, 1)})
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 no-print">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveStep(step.stepNumber);
                            setSubView('3d');
                          }}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer"
                        >
                          Inspect in 3D
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCheckedSteps((prev) => ({
                              ...prev,
                              [checkKey]: !prev[checkKey],
                            }))
                          }
                          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                            isChecked
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          {isChecked ? 'Verified & Tacked' : 'Mark Complete'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-[400px_1fr] gap-5 items-start">
                      <div
                        className="border border-slate-200 rounded-md overflow-hidden bg-slate-50"
                        dangerouslySetInnerHTML={{ __html: svgMarkup }}
                      />

                      <div className="space-y-3 min-w-0">
                        <div className="overflow-x-auto border border-slate-200 rounded-md">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                              <tr>
                                <th className="px-3 py-2 font-semibold">Part</th>
                                <th className="px-3 py-2 font-semibold">Tube &amp; Stick</th>
                                <th className="px-3 py-2 font-semibold text-right">
                                  Cut ({unit})
                                </th>
                                <th className="px-3 py-2 font-semibold">Bends / Overbend</th>
                                <th className="px-3 py-2 font-semibold">Coping &amp; Twist</th>
                                <th className="px-3 py-2 font-semibold text-right no-print">
                                  Shop View
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                              {step.members.map((m) => (
                                <tr key={m.spec.id} className="hover:bg-slate-50">
                                  <td className="px-3 py-2 font-mono font-bold text-slate-900 whitespace-nowrap">
                                    {m.spec.code}
                                  </td>
                                  <td className="px-3 py-2">
                                    <div className="font-medium text-slate-900">
                                      {m.spec.name}
                                    </div>
                                    <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                                      {m.spec.outerDiameter.toFixed(2)}×
                                      {m.spec.wallThickness.toFixed(2)} ·{' '}
                                      {m.assignedStickId ?? '-'}
                                    </div>
                                  </td>
                                  <td className="px-3 py-2 font-mono font-semibold text-right tabular-nums whitespace-nowrap">
                                    {m.cutLength.toFixed(1)}
                                  </td>
                                  <td className="px-3 py-2 text-[11px] font-mono tabular-nums">
                                    {m.bends.length > 0 ? (
                                      m.bends.map((b, i) => (
                                        <div key={i}>
                                          B{i + 1}: {b.bendAngleDeg.toFixed(1)}° (Pull{' '}
                                          <span className="font-bold text-blue-700">
                                            {b.overbendAngleDeg.toFixed(1)}°
                                          </span>{' '}
                                          @SOB {b.sobPosition.toFixed(1)})
                                        </div>
                                      ))
                                    ) : (
                                      <span className="text-slate-500 font-sans">
                                        Straight
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-2 text-[11px] font-mono tabular-nums">
                                    <div>
                                      A:{' '}
                                      {m.startCope
                                        ? `${m.startCope.targetMemberCode} ${m.startCope.intersectionAngleDeg.toFixed(0)}°`
                                        : 'Plate'}
                                    </div>
                                    <div>
                                      B:{' '}
                                      {m.endCope
                                        ? `${m.endCope.targetMemberCode} ${m.endCope.intersectionAngleDeg.toFixed(0)}°`
                                        : 'Plate'}
                                      {m.startCope &&
                                        m.endCope &&
                                        m.spec.kind === 'straight' &&
                                        ` · Twist ${m.endBRotationDeg.toFixed(1)}°`}
                                    </div>
                                  </td>
                                  <td className="px-3 py-2 text-right whitespace-nowrap no-print">
                                    <div className="inline-flex items-center gap-1">
                                      {m.tubeInput && (
                                        <button
                                          type="button"
                                          onClick={() => onSendToTubeBender(m.tubeInput!)}
                                          className="px-2 py-1 text-[11px] text-blue-700 bg-blue-50 hover:bg-blue-100 rounded cursor-pointer"
                                        >
                                          Bend
                                        </button>
                                      )}
                                      {m.dualJointInput && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            onSendToJointNotcher(m.dualJointInput!)
                                          }
                                          className="px-2 py-1 text-[11px] text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                                        >
                                          Cope
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-md text-slate-800">
                            <span className="font-semibold text-blue-900">
                              Tack Sequence:{' '}
                            </span>
                            {step.tackNote}
                          </div>
                          <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-slate-700">
                            <span className="font-semibold text-slate-900">
                              Weld Nodes ({step.weldNodes.join(', ') || 'Base'}):{' '}
                            </span>
                            {step.weldNote}
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* VIEW 3: MASTER CUT LIST & BAR-STOCK STICK NESTING */}
          {subView === 'cutlist' && (
            <div className="space-y-4">
              {/* Bar-Stock Nesting Bars */}
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Bar-Stock Nesting Plan ({result.totalSticksNeeded} Sticks)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Optimized First-Fit Decreasing cut layout accounting for{' '}
                      {input.sawKerf.toFixed(dec)} {unit} kerf per cut
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-600">
                    Stock: {input.stockStickLength} {unit} · Overall Waste{' '}
                    {result.overallWastePct.toFixed(1)}%
                  </span>
                </div>

                <div className="space-y-2.5">
                  {result.sticks.map((st) => (
                    <div
                      key={st.stickId}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-900">
                          <span className="font-mono mr-2">{st.stickId}</span>
                          {st.outerDiameter.toFixed(2)}×{st.wallThickness.toFixed(2)}{' '}
                          {unit} · {st.materialName}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-slate-600">
                          Used {st.usedLength.toFixed(1)} / {st.stockLength.toFixed(0)}{' '}
                          {unit} · Drop {st.remainingDrop.toFixed(1)} {unit} (
                          {st.wastePct.toFixed(1)}% waste)
                        </span>
                      </div>

                      <div className="relative h-7 bg-white border border-slate-300 rounded overflow-hidden">
                        {st.cuts.map((c) => {
                          const left = (c.startPos / st.stockLength) * 100;
                          const width = Math.max(2, (c.cutLength / st.stockLength) * 100);
                          const isSel = selectedMember?.spec.id === c.memberId;
                          return (
                            <button
                              key={c.memberId}
                              type="button"
                              onClick={() => setSelectedMemberId(c.memberId)}
                              style={{
                                left: `${left.toFixed(2)}%`,
                                width: `${width.toFixed(2)}%`,
                              }}
                              title={`${c.memberCode} — ${c.memberName}: ${c.cutLength.toFixed(1)} ${unit}`}
                              className={`absolute top-0.5 bottom-0.5 px-1 text-[10px] font-mono font-semibold truncate rounded-xs border cursor-pointer ${
                                isSel
                                  ? 'bg-amber-500 text-slate-950 border-amber-600'
                                  : 'bg-blue-600 text-white border-blue-700 hover:bg-blue-700'
                              }`}
                            >
                              {c.memberCode} ({c.cutLength.toFixed(0)})
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Complete Master Cut List Table */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Complete Chassis Member Schedule
                  </h2>
                  <button
                    type="button"
                    onClick={() => exportCageCutListCSV(input, result, unit)}
                    className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                    Export CSV
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2.5 font-semibold">Step</th>
                        <th className="px-3 py-2.5 font-semibold">Code</th>
                        <th className="px-3 py-2.5 font-semibold">Member</th>
                        <th className="px-3 py-2.5 font-semibold text-right">
                          Cut ({unit})
                        </th>
                        <th className="px-3 py-2.5 font-semibold text-right">
                          Mass ({massUnitLabel(unit)})
                        </th>
                        <th className="px-3 py-2.5 font-semibold">Stick</th>
                        <th className="px-3 py-2.5 font-semibold">Bends (Springback)</th>
                        <th className="px-3 py-2.5 font-semibold">Cope A / B / Twist</th>
                        <th className="px-3 py-2.5 font-semibold text-right no-print">
                          Send To
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {result.members.map((m) => (
                        <tr
                          key={m.spec.id}
                          onClick={() => setSelectedMemberId(m.spec.id)}
                          className={`cursor-pointer ${
                            selectedMember?.spec.id === m.spec.id
                              ? 'bg-amber-50/70'
                              : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="px-3 py-2 font-mono tabular-nums text-slate-600">
                            {String(m.spec.stepOrder).padStart(2, '0')}
                          </td>
                          <td className="px-3 py-2 font-mono font-bold text-slate-900">
                            {m.spec.code}
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-medium text-slate-900">
                              {m.spec.name}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {m.spec.outerDiameter.toFixed(2)}×
                              {m.spec.wallThickness.toFixed(2)} {unit}
                            </div>
                          </td>
                          <td className="px-3 py-2 font-mono font-semibold text-right tabular-nums">
                            {m.cutLength.toFixed(2)}
                          </td>
                          <td className="px-3 py-2 font-mono text-right tabular-nums text-slate-700">
                            {convertMassFromKg(m.weightKg, unit).toFixed(2)}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-700">
                            {m.assignedStickId ?? '-'}
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] tabular-nums">
                            {m.bends.length > 0
                              ? m.bends
                                  .map(
                                    (b, i) =>
                                      `B${i + 1} ${b.bendAngleDeg.toFixed(0)}°→${b.overbendAngleDeg.toFixed(1)}°`
                                  )
                                  .join(', ')
                              : '—'}
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] tabular-nums">
                            {m.startCope
                              ? `${m.startCope.targetMemberCode} ${m.startCope.intersectionAngleDeg.toFixed(0)}°`
                              : 'Sq'}{' '}
                            /{' '}
                            {m.endCope
                              ? `${m.endCope.targetMemberCode} ${m.endCope.intersectionAngleDeg.toFixed(0)}°`
                              : 'Sq'}
                            {m.startCope &&
                              m.endCope &&
                              m.spec.kind === 'straight' &&
                              ` · ${m.endBRotationDeg.toFixed(0)}°`}
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap no-print">
                            <div className="inline-flex gap-1">
                              {m.tubeInput && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSendToTubeBender(m.tubeInput!);
                                  }}
                                  className="px-2 py-0.5 text-[11px] text-blue-700 bg-blue-50 hover:bg-blue-100 rounded cursor-pointer"
                                >
                                  Tube
                                </button>
                              )}
                              {m.dualJointInput && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSendToJointNotcher(m.dualJointInput!);
                                  }}
                                  className="px-2 py-0.5 text-[11px] text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                                >
                                  Notch
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 4: 3D NODES & RULEBOOK COMPLIANCE */}
          {subView === 'nodes' && (
            <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_1fr] gap-4 items-start">
              {/* Editable 3D Nodes */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      3D Chassis Node Coordinates ({unit})
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      +X = Front · +Y = Driver/Left · +Z = Height above floor datum
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto max-h-[460px]">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Node</th>
                        <th className="px-3 py-2 font-semibold">X (Fore/Aft)</th>
                        <th className="px-3 py-2 font-semibold">Y (L/R)</th>
                        <th className="px-3 py-2 font-semibold">Z (Height)</th>
                        <th className="px-3 py-2 font-semibold">Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {input.nodes.map((node: CageNode) => (
                        <tr key={node.id} className="hover:bg-slate-50">
                          <td className="px-3 py-1.5 font-mono font-bold text-slate-900">
                            {node.label}
                          </td>
                          {(['x', 'y', 'z'] as const).map((axis) => (
                            <td key={axis} className="px-2 py-1">
                              <input
                                type="number"
                                step={unit === 'in' ? 0.25 : 5}
                                value={node[axis]}
                                onChange={(e) =>
                                  updateNodeCoord(
                                    node.id,
                                    axis,
                                    Number(e.target.value) || 0
                                  )
                                }
                                className="w-20 px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                              />
                            </td>
                          ))}
                          <td className="px-3 py-1.5 text-[11px] text-slate-500">
                            {node.note ?? ''}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Structural Rule Audit & Center of Gravity */}
              <div className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      {input.ruleStandard === 'fia-appj'
                        ? 'FIA APPENDIX J (ART. 253)'
                        : input.ruleStandard === 'scca'
                          ? 'SCCA / NASA GCR (USA)'
                          : input.ruleStandard === 'nhra'
                            ? 'NHRA DRAG (USA)'
                            : input.ruleStandard === 'ultra4'
                              ? 'ULTRA4 OFF-ROAD'
                              : 'CUSTOM FRAME'}{' '}
                      Structural Compliance Audit
                    </h2>
                    <span className="text-xs font-mono tabular-nums text-slate-600">
                      {passedRulesCount}/{result.ruleChecks.length} Passed
                    </span>
                  </div>
                  <div className="divide-y divide-slate-200">
                    {result.ruleChecks.map((rc) => (
                      <div key={rc.id} className="py-2.5 flex items-start gap-2.5">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            rc.status === 'pass'
                              ? 'text-emerald-600'
                              : rc.status === 'warn'
                                ? 'text-amber-600'
                                : 'text-red-600'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                            <span>{rc.label}</span>
                            <span className="font-mono text-[11px] text-slate-500">
                              [{rc.status.toUpperCase()}]
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">{rc.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Calculated Center of Gravity (CG)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Mass-weighted 3D centroid of all welded tubular members
                  </p>
                  <div className="grid grid-cols-3 gap-2 pt-1 font-mono text-xs tabular-nums">
                    <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                      <span className="text-slate-500 block text-[10px]">CG X</span>
                      <strong>
                        {result.centerOfGravity.x.toFixed(1)} {unit}
                      </strong>
                    </div>
                    <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                      <span className="text-slate-500 block text-[10px]">CG Y</span>
                      <strong>
                        {result.centerOfGravity.y.toFixed(1)} {unit}
                      </strong>
                    </div>
                    <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                      <span className="text-slate-500 block text-[10px]">CG Z</span>
                      <strong>
                        {result.centerOfGravity.z.toFixed(1)} {unit}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          {/* VIEW 5: LOCOST ALLOY SHEET PANELS & FULL CAR BOM */}
          {subView === 'panels' && result.kitSummary && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Fabricated 5052-H32 Aluminum Sheet Panels ({result.kitSummary.sheetPanels.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Parametric flat blanks &amp; brake bend flanges derived from chassis envelope — open any bent panel directly in the Sheet Bending workbench
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-semibold text-slate-700">
                    Total Alloy Skin Mass:{' '}
                    {formatMass(result.kitSummary.alloyPanelsWeightKg, unit, 1)}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2.5 font-semibold">Panel Assembly</th>
                        <th className="px-3 py-2.5 font-semibold">Gauge</th>
                        <th className="px-3 py-2.5 font-semibold text-right">
                          Flat Blank ({unit})
                        </th>
                        <th className="px-3 py-2.5 font-semibold">Brake Flanges</th>
                        <th className="px-3 py-2.5 font-semibold text-right">
                          Mass ({massUnitLabel(unit)})
                        </th>
                        <th className="px-3 py-2.5 font-semibold text-right no-print">
                          Sheet Bender
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {result.kitSummary.sheetPanels.map((p) => {
                        const s = unit === 'in' ? 1 / 25.4 : 1;
                        const d = unit === 'in' ? 2 : 0;
                        return (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2.5">
                              <div className="font-semibold text-slate-900">{p.name}</div>
                              <div className="text-[11px] text-slate-500">{p.notes}</div>
                            </td>
                            <td className="px-3 py-2.5 font-mono tabular-nums whitespace-nowrap">
                              {(p.thicknessMm * s).toFixed(unit === 'in' ? 3 : 1)} {unit}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-right tabular-nums whitespace-nowrap">
                              {(p.flatLengthMm * s).toFixed(d)} × {(p.widthMm * s).toFixed(d)}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] tabular-nums">
                              {p.bendsCount > 0
                                ? `${p.bendsCount} bends (${p.flangesMm.map((f) => (f * s).toFixed(d)).join(' / ')})`
                                : 'Flat shear'}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-right tabular-nums">
                              {convertMassFromKg(p.weightKg, unit).toFixed(2)}
                            </td>
                            <td className="px-3 py-2.5 text-right whitespace-nowrap no-print">
                              {p.bendsCount > 0 && onSendToSheetBender ? (
                                <button
                                  type="button"
                                  onClick={() => openPanelInSheetBender(p)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  Bend Panel
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400">Flat Blank</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Non-Tubular Donor &amp; Cosmetic Hardware Bill of Materials
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                    <div className="font-semibold text-slate-900">
                      Front Suspension &amp; Steering
                    </div>
                    <p className="text-slate-600 mt-1">
                      Ford Cortina/Sierra uprights &amp; vented discs, 4-pot calipers, Escort Mk2 quick steering rack, 4× adjustable coilover dampers, M18 rod-ends &amp; polyurethane wishbone bushes.
                    </p>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                    <div className="font-semibold text-slate-900">
                      Drivetrain &amp; Cooling
                    </div>
                    <p className="text-slate-600 mt-1">
                      {input.kitSpec?.enginePreset === 'bike-hayabusa'
                        ? 'Hayabusa 1340cc inline-4 + 6-spd sequential + reverse diff box, 4-into-1 stainless sidepipe & alloy radiator.'
                        : input.kitSpec?.enginePreset === 'mazda-miata'
                          ? 'Mazda BP 1.8L twin-cam + 5-spd gearbox, 4-into-1 stainless sidepipe, shortened propshaft & alloy radiator.'
                          : 'Ford Zetec 2.0L DOHC + ITB trumpets + Type-9 5-spd gearbox, 4-into-1 stainless sidepipe & alloy radiator.'}
                    </p>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                    <div className="font-semibold text-slate-900">
                      Bodywork, Trim &amp; Wheels
                    </div>
                    <p className="text-slate-600 mt-1">
                      GRP nosecone &amp; grille, cycle front wings + stays, flared rear arches, {input.kitSpec?.screenStyle === 'full-windscreen' ? 'heated laminated windscreen' : 'twin-bubble race aeroscreen'}, twin bucket seats, 4-pt harnesses, 5.75&quot; chrome headlights &amp; 4× {input.kitSpec?.wheelDiameterIn}&quot; alloys ({input.kitSpec?.tireWidthMm} tires).
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
