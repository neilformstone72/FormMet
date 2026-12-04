import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  ExternalLink,
  FileCode2,
  FileSpreadsheet,
  Flame,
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
  EscortEnginePreset,
  EscortFrontLocateType,
  EscortRearLinkageType,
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
  createDefaultEscortDimensions,
  createDefaultFiaPrimarySpec,
  createDefaultFiaSecondarySpec,
  createDefaultHaynesDimensions,
  createDefaultHaynesKitSpec,
  createDefaultHaynesSquareSpec,
  createDefaultLocostDimensions,
  createDefaultLocostKitSpec,
  createDefaultLocostSquareSpec,
  createDefaultMiataDomSpec,
  createDefaultPeugeot205Dimensions,
  createDefaultPrimarySpec,
  createDefaultSecondarySpec,
  createDefaultSpecMiataDimensions,
  switchEscortRearLinkage,
} from '../utils/cageTemplates';
import {
  exportCageCAD,
  exportCageCutListCSV,
  exportCageWorkbookHTML,
  exportSuspensionPartsPDF,
} from '../utils/exporters';
import { convertMassFromKg, formatMass, massUnitLabel } from '../utils/units';
import { Cage3DViewport } from './Cage3DViewport';
import { DesignDrawingsView } from './DesignDrawingsView';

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
  onOpenEscortSamples?: () => void;
}

type CageSubView = '3d' | 'workbook' | 'cutlist' | 'nodes' | 'panels' | 'drawings';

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
  onOpenEscortSamples,
}) => {
  const [subView, setSubView] = useState<CageSubView>('3d');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(
    result.members[0]?.spec.id ?? null
  );
  const [selectedWeldJointId, setSelectedWeldJointId] = useState<string | null>(null);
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
    const isKitTemplate =
      templateId === 'locost-chassis' || templateId === 'haynes-roadster';
    const isFiaTemplate =
      templateId === 'fia-6pt' ||
      templateId === 'escort-gr4' ||
      templateId === 'peugeot-205-pts';
    const nextKit = isKitTemplate
      ? kitOverride ??
        input.kitSpec ??
        (templateId === 'haynes-roadster'
          ? createDefaultHaynesKitSpec(unit)
          : createDefaultLocostKitSpec(unit))
      : undefined;
    const defaultPClr = isFiaTemplate
      ? 135
      : templateId === 'spec-miata'
        ? 114.3
        : 139.7;
    const defaultSClr = isFiaTemplate
      ? 120
      : 114.3;
    const escortLinkage: EscortRearLinkageType =
      input.escortRearLinkage ?? '5-link-panhard';
    const built = buildCageGeometryFromTemplate(
      templateId,
      dims,
      primarySpec,
      secondarySpec,
      unit,
      pProf?.clrMm ?? defaultPClr,
      sProf?.clrMm ?? defaultSClr,
      nextKit,
      escortLinkage
    );
    const escortFrontLocate: EscortFrontLocateType =
      input.escortFrontLocate ?? 'compression-strut';
    const escortEnginePreset: EscortEnginePreset =
      input.escortEnginePreset ?? 'gm-ls-60-t5';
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
      escortRearLinkage: templateId === 'escort-gr4' ? escortLinkage : input.escortRearLinkage,
      escortFrontLocate: templateId === 'escort-gr4' ? escortFrontLocate : input.escortFrontLocate,
      escortEnginePreset: templateId === 'escort-gr4' ? escortEnginePreset : input.escortEnginePreset,
    });
    setActiveStep(null);
    setSelectedWeldJointId(null);
  };

  const handleEscortLinkageChange = (nextLinkage: EscortRearLinkageType) => {
    const current = input.escortRearLinkage ?? '5-link-panhard';
    if (current === nextLinkage && input.templateId === 'escort-gr4') return;
    const swapped = switchEscortRearLinkage(
      input.nodes,
      input.members,
      nextLinkage,
      unit,
      input.dimensions
    );
    onChange({
      ...input,
      escortRearLinkage: nextLinkage,
      nodes: swapped.nodes,
      members: swapped.members,
    });
  };

  const handleEscortFrontLocateChange = (nextLocate: EscortFrontLocateType) => {
    const current = input.escortFrontLocate ?? 'compression-strut';
    if (current === nextLocate && input.templateId === 'escort-gr4') return;
    onChange({
      ...input,
      escortFrontLocate: nextLocate,
    });
  };

  const handleEscortEngineChange = (nextPreset: EscortEnginePreset) => {
    const current = input.escortEnginePreset ?? 'none';
    if (current === nextPreset && input.templateId === 'escort-gr4') return;
    onChange({
      ...input,
      escortEnginePreset: nextPreset,
    });
  };

  const handleTemplateSelect = (nextTemplate: CageTemplateId) => {
    const hasPanelsTab =
      nextTemplate === 'locost-chassis' ||
      nextTemplate === 'haynes-roadster' ||
      nextTemplate === 'escort-gr4' ||
      nextTemplate === 'peugeot-205-pts' ||
      nextTemplate === 'spec-miata';
    if (!hasPanelsTab && subView === 'panels') {
      setSubView('3d');
    }
    if (nextTemplate === 'locost-chassis') {
      const locDims = createDefaultLocostDimensions(unit);
      const locPrimary =
        input.templateId === 'locost-chassis'
          ? input.primarySpec
          : createDefaultPrimarySpec(unit);
      const locSq = createDefaultLocostSquareSpec(unit);
      const locKit = createDefaultLocostKitSpec(unit);
      rebuildFromDims('locost-chassis', locDims, locPrimary, locSq, locKit);
      return;
    }
    if (nextTemplate === 'haynes-roadster') {
      const haynesDims = createDefaultHaynesDimensions(unit);
      const haynesPrimary = createDefaultFiaPrimarySpec(unit);
      const haynesSq = createDefaultHaynesSquareSpec(unit);
      const haynesKit = createDefaultHaynesKitSpec(unit);
      rebuildFromDims('haynes-roadster', haynesDims, haynesPrimary, haynesSq, haynesKit);
      return;
    }
    if (nextTemplate === 'peugeot-205-pts') {
      rebuildFromDims(
        'peugeot-205-pts',
        createDefaultPeugeot205Dimensions(unit),
        createDefaultFiaPrimarySpec(unit),
        createDefaultFiaSecondarySpec(unit),
        undefined
      );
      return;
    }
    if (nextTemplate === 'spec-miata') {
      const miataDom = createDefaultMiataDomSpec(unit);
      rebuildFromDims('spec-miata', createDefaultSpecMiataDimensions(unit), miataDom, miataDom, undefined);
      return;
    }
    if (nextTemplate === 'escort-gr4') {
      rebuildFromDims(
        'escort-gr4',
        createDefaultEscortDimensions(unit),
        createDefaultFiaPrimarySpec(unit),
        createDefaultFiaSecondarySpec(unit),
        undefined
      );
      return;
    }
    const isPrevSpecialized =
      input.templateId === 'locost-chassis' ||
      input.templateId === 'haynes-roadster' ||
      input.templateId === 'escort-gr4' ||
      input.templateId === 'peugeot-205-pts' ||
      input.templateId === 'spec-miata';
    if (nextTemplate === 'fia-6pt') {
      const dims = isPrevSpecialized ? createDefaultCageDimensions(unit) : input.dimensions;
      rebuildFromDims(
        'fia-6pt',
        dims,
        createDefaultFiaPrimarySpec(unit),
        createDefaultFiaSecondarySpec(unit),
        undefined
      );
      return;
    }
    if (isPrevSpecialized || input.templateId === 'fia-6pt') {
      const stdDims = isPrevSpecialized ? createDefaultCageDimensions(unit) : input.dimensions;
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
    const isTopHat =
      panel.flangesMm.length === 5 &&
      (panel.id === 'escort-4link-inside-cover' || panel.id === 'escort-rear-shock-turret');
    const flanges = panel.flangesMm.map((fl, idx) => ({
      id: `loc-${panel.id}-${idx}`,
      length: r(fl, unit === 'in' ? 2 : 1),
      bendAngle: panel.bendAngles[idx] ?? 90,
      direction: (isTopHat && (idx === 1 || idx === 2) ? 'down' : 'up') as 'up' | 'down',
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
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleTemplateSelect('peugeot-205-pts')}
                  className={`px-2 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors ${
                    input.templateId === 'peugeot-205-pts'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-blue-50/70 text-blue-800 border-blue-200 hover:bg-blue-100'
                  }`}
                >
                  Peugeot 205 PTS
                </button>
                <button
                  type="button"
                  onClick={() => handleTemplateSelect('spec-miata')}
                  className={`px-2 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors ${
                    input.templateId === 'spec-miata'
                      ? 'bg-red-600 text-white border-red-600'
                      : 'bg-red-50/70 text-red-800 border-red-200 hover:bg-red-100'
                  }`}
                >
                  Spec Miata
                </button>
                <button
                  type="button"
                  onClick={() => handleTemplateSelect('haynes-roadster')}
                  className={`px-2 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors ${
                    input.templateId === 'haynes-roadster'
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-sky-50/70 text-sky-800 border-sky-200 hover:bg-sky-100'
                  }`}
                >
                  Haynes IRS
                </button>
                <button
                  type="button"
                  onClick={() => handleTemplateSelect('escort-gr4')}
                  className={`px-2 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors ${
                    input.templateId === 'escort-gr4'
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-amber-50/70 text-amber-800 border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  Escort Gr.4
                </button>
                <button
                  type="button"
                  onClick={() => handleTemplateSelect('locost-chassis')}
                  className={`px-2 py-1 text-[11px] font-medium rounded border cursor-pointer transition-colors ${
                    input.templateId === 'locost-chassis'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-emerald-50/70 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  Locost Seven
                </button>
                {onOpenEscortSamples && (
                  <button
                    type="button"
                    onClick={onOpenEscortSamples}
                    className="px-2 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Build Guide Samples...
                  </button>
                )}
              </div>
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
              input.templateId !== 'haynes-roadster' &&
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

            {input.templateId === 'escort-gr4' && (
              <div className="pt-1 space-y-2.5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                    <span>Rear Axle Lateral Linkage</span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {(input.escortRearLinkage ?? '5-link-panhard') === '6-link-watts'
                        ? 'Sec 5.12'
                        : 'Sec 5.13'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 bg-slate-100 p-0.5 rounded border border-slate-200">
                    {(
                      [
                        { id: '5-link-panhard', label: '5-Link Panhard' },
                        { id: '6-link-watts', label: '6-Link Watts' },
                      ] as const
                    ).map((opt) => {
                      const active =
                        (input.escortRearLinkage ?? '5-link-panhard') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleEscortLinkageChange(opt.id)}
                          className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-amber-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                    <span>Front TCA Location</span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {(input.escortFrontLocate ?? 'compression-strut') === 'double-width-arb'
                        ? 'Gr.4 Anti-Dive ARB'
                        : 'Sec 3.2'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 bg-slate-100 p-0.5 rounded border border-slate-200">
                    {(
                      [
                        { id: 'compression-strut', label: 'Compression Struts' },
                        { id: 'double-width-arb', label: 'Fwd Anti-Roll Bar' },
                      ] as const
                    ).map((opt) => {
                      const active =
                        (input.escortFrontLocate ?? 'compression-strut') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleEscortFrontLocateChange(opt.id)}
                          className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-amber-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                    <span>Engine &amp; Gearbox Bay Mockup</span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {(input.escortEnginePreset ?? 'none') === 'gm-ls-60-t5'
                        ? 'Fitment Study'
                        : 'Empty Bay'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1 bg-slate-100 p-0.5 rounded border border-slate-200">
                    {(
                      [
                        { id: 'none', label: 'Chassis Only' },
                        { id: 'gm-ls-60-t5', label: '6.0L LS + T5 5-Spd' },
                      ] as const
                    ).map((opt) => {
                      const active = (input.escortEnginePreset ?? 'none') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleEscortEngineChange(opt.id)}
                          className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-red-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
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
                  {input.templateId === 'haynes-roadster'
                    ? 'Haynes Roadster Sub-Assemblies'
                    : 'Locost Kit Car Sub-Assemblies'}
                </span>
                <span className="text-[10px] font-mono text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                  {input.templateId === 'haynes-roadster'
                    ? 'CHRIS GIBBS IRS'
                    : 'RON CHAMPION BOOK'}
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
                    onChange={(e) => {
                      const minOd = unit === 'in' ? 0.25 : 6;
                      updateGroupSpec('primarySpec', {
                        outerDiameter: Math.max(minOd, Number(e.target.value) || minOd),
                      });
                    }}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] text-slate-500">Wall ({unit})</span>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.primarySpec.wallThickness}
                    onChange={(e) => {
                      const minW = unit === 'in' ? 0.02 : 0.5;
                      updateGroupSpec('primarySpec', {
                        wallThickness: Math.max(minW, Number(e.target.value) || minW),
                      });
                    }}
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
                    onChange={(e) => {
                      const minOd = unit === 'in' ? 0.25 : 6;
                      updateGroupSpec('secondarySpec', {
                        outerDiameter: Math.max(minOd, Number(e.target.value) || minOd),
                      });
                    }}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] text-slate-500">Wall ({unit})</span>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.secondarySpec.wallThickness}
                    onChange={(e) => {
                      const minW = unit === 'in' ? 0.02 : 0.5;
                      updateGroupSpec('secondarySpec', {
                        wallThickness: Math.max(minW, Number(e.target.value) || minW),
                      });
                    }}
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
                  onChange={(e) => {
                    const minStick = unit === 'in' ? 12 : 300;
                    onChange({
                      ...input,
                      stockStickLength: Math.max(minStick, Number(e.target.value) || minStick),
                    });
                  }}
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

          {/* Weld Heatmap & Weld Gap Alert Banner */}
          {!input.kitSpec && (
            <div
              className={`rounded-lg border px-4 py-2.5 text-xs no-print ${
                result.weldGapAlertCount > 0
                  ? 'bg-red-50 border-red-200 text-red-950'
                  : result.weldCautionCount > 0
                    ? 'bg-amber-50 border-amber-200 text-amber-950'
                    : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold">
                  <Flame
                    className={`w-4 h-4 shrink-0 ${
                      result.weldGapAlertCount > 0
                        ? 'text-red-600'
                        : result.weldCautionCount > 0
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                    }`}
                  />
                  {result.weldGapAlertCount > 0 ? (
                    <span>
                      Weld Gap Alert: {result.weldGapAlertCount} unjoined or out-of-tolerance joint
                      {result.weldGapAlertCount > 1 ? 's' : ''} detected (max{' '}
                      {(unit === 'in'
                        ? result.maxJointGapMm / 25.4
                        : result.maxJointGapMm
                      ).toFixed(unit === 'in' ? 3 : 1)}{' '}
                      {unit})
                    </span>
                  ) : result.weldCautionCount > 0 ? (
                    <span>
                      Weld Heatmap: {result.weldCautionCount} tight/acute cope joint
                      {result.weldCautionCount > 1 ? 's' : ''} flagged for bevel check (0 critical gap alerts)
                    </span>
                  ) : (
                    <span>
                      Weld Heatmap Verified: All {result.weldJoints.length} cage cope &amp; plate miter joints seated flush (root gap{' '}
                      {input.weldGap.toFixed(dec)} {unit})
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] tabular-nums opacity-80">
                  {result.weldJoints.filter((j) => j.severity === 'optimal').length} OK ·{' '}
                  {result.weldCautionCount} Tight · {result.weldGapAlertCount} Alert
                </span>
              </div>

              {(result.weldGapAlertCount > 0 || result.weldCautionCount > 0) && (
                <div className="mt-2 space-y-1.5 max-h-36 overflow-y-auto">
                  {result.weldJoints
                    .filter((j) => j.severity !== 'optimal')
                    .map((j) => {
                      const mem = result.members.find((m) => m.spec.id === j.memberId);
                      const gapDisp = (
                        unit === 'in' ? j.effectiveGapMm / 25.4 : j.effectiveGapMm
                      ).toFixed(unit === 'in' ? 3 : 1);
                      return (
                        <div
                          key={j.id}
                          className={`flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded border bg-white/90 ${
                            j.severity === 'alert'
                              ? 'border-red-200'
                              : 'border-amber-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <span
                              className={`inline-block font-mono font-bold mr-1.5 ${
                                j.severity === 'alert' ? 'text-red-700' : 'text-amber-700'
                              }`}
                            >
                              {j.memberCode} ({j.end.toUpperCase()} @ {j.nodeLabel})
                            </span>
                            <span className="text-slate-700">{j.reason}</span>
                            {j.effectiveGapMm > 0 && (
                              <span className="ml-1.5 font-mono text-[11px] text-slate-500 tabular-nums">
                                [Gap {gapDisp} {unit}]
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {j.jointType === 'butt-unjoined' && j.hostMemberCode && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateMember(
                                    j.memberId,
                                    j.end === 'start' ? { copeStart: true } : { copeEnd: true }
                                  )
                                }
                                className="px-2 py-0.5 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                              >
                                Enable Cope
                              </button>
                            )}
                            {mem?.dualJointInput && (
                              <button
                                type="button"
                                onClick={() => onSendToJointNotcher(mem.dualJointInput!)}
                                className="px-2 py-0.5 text-[11px] font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded cursor-pointer"
                              >
                                Adjust Cope
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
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
                  ...(result.fabricatedPanels && result.fabricatedPanels.length > 0
                    ? [
                        [
                          'panels',
                          result.kitSummary
                            ? `Alloy Panels & Car BOM (${result.fabricatedPanels.length})`
                            : `Fabricated Plates & Panels (${result.fabricatedPanels.length})`,
                        ] as [CageSubView, string],
                      ]
                    : []),
                  ['drawings', 'Design Drawings'],
                  ['nodes', 'Nodes & Rule Checks'],
                ] as Array<[CageSubView, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSubView(id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    subView === id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => exportCageCAD(input, result, unit, '2d', 'dxf')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                2D DXF
              </button>
              <button
                type="button"
                onClick={() => exportCageCAD(input, result, unit, '2d', 'dwg')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                2D DWG
              </button>
              <button
                type="button"
                onClick={() => exportCageCAD(input, result, unit, '3d', 'dxf')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                3D DXF
              </button>
              <button
                type="button"
                onClick={() => exportCageCAD(input, result, unit, '3d', 'dwg')}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                3D DWG
              </button>
              <button
                type="button"
                onClick={() => exportCageCutListCSV(input, result, unit)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                Cut CSV
              </button>
              <button
                type="button"
                onClick={() => exportSuspensionPartsPDF(input, result, unit)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:text-slate-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-md cursor-pointer whitespace-nowrap"
                title="Download PDF parts & fasteners list for all suspension components"
              >
                <ClipboardList className="w-3.5 h-3.5 text-amber-700" />
                Parts List PDF
              </button>
              <button
                type="button"
                onClick={() => exportCageWorkbookHTML(input, result, unit)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Workbook (.html)
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = (
                    window as unknown as { __exportCage3DJpeg?: (filename?: string) => void }
                  ).__exportCage3DJpeg;
                  if (typeof fn === 'function') {
                    fn(`${input.projectName || 'FormMet-Rollcage'}-3D-Model.jpg`);
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-md cursor-pointer whitespace-nowrap shadow-xs"
                title="Export 3D Rollcage & Chassis Model image as JPEG (Visual representation only, no text overlays)"
              >
                <Camera className="w-3.5 h-3.5" />
                Export JPEG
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
                templateId={input.templateId}
                selectedMemberId={selectedMemberId}
                onSelectMember={(id) => {
                  setSelectedMemberId(id);
                  setSelectedWeldJointId(null);
                }}
                onSelectWeldJoint={setSelectedWeldJointId}
                activeStep={activeStep}
                kitSpec={input.kitSpec}
                dimensions={input.dimensions}
                escortFrontLocate={input.escortFrontLocate}
                escortEnginePreset={input.escortEnginePreset}
                onEscortEngineChange={handleEscortEngineChange}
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
                          Open Cope / Miter Wrap
                        </button>
                      )}
                    </div>
                  </div>

                  {selectedWeldJointId &&
                    (() => {
                      const j = result.weldJoints.find((w) => w.id === selectedWeldJointId);
                      if (!j) return null;
                      return (
                        <div
                          className={`px-3 py-2 rounded-md border text-xs flex flex-wrap items-center justify-between gap-2 ${
                            j.severity === 'alert'
                              ? 'bg-red-50 border-red-200 text-red-900'
                              : j.severity === 'caution'
                                ? 'bg-amber-50 border-amber-200 text-amber-900'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          }`}
                        >
                          <div>
                            <strong className="font-mono mr-1.5">
                              [{j.end.toUpperCase()} JOINT @ {j.nodeLabel}]
                            </strong>
                            <span>{j.reason}</span>
                            <span className="ml-2 text-slate-600">{j.suggestedFix}</span>
                          </div>
                          {j.jointType === 'butt-unjoined' && j.hostMemberCode && (
                            <button
                              type="button"
                              onClick={() =>
                                updateMember(
                                  j.memberId,
                                  j.end === 'start' ? { copeStart: true } : { copeEnd: true }
                                )
                              }
                              className="px-2 py-1 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                            >
                              Enable Cope
                            </button>
                          )}
                        </div>
                      );
                    })()}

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

                    {/* Coping & Plate Miters */}
                    <div className="space-y-1.5">
                      <div className="font-semibold text-slate-800">
                        Coping, Plate Miters &amp; Twist
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Start End</span>
                        <span className="font-mono tabular-nums text-right">
                          {selectedMember.startCope
                            ? `${selectedMember.startCope.targetMemberCode} @ ${selectedMember.startCope.intersectionAngleDeg.toFixed(1)}°`
                            : selectedMember.startPlateMiter
                              ? `Plate Miter ${selectedMember.startPlateMiter.miterAngleDeg.toFixed(1)}° (+${selectedMember.startPlateMiter.cutAllowance.toFixed(1)} ${unit})`
                              : 'Square / Bracket'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">End End</span>
                        <span className="font-mono tabular-nums text-right">
                          {selectedMember.endCope
                            ? `${selectedMember.endCope.targetMemberCode} @ ${selectedMember.endCope.intersectionAngleDeg.toFixed(1)}°`
                            : selectedMember.endPlateMiter
                              ? `Plate Miter ${selectedMember.endPlateMiter.miterAngleDeg.toFixed(1)}° (+${selectedMember.endPlateMiter.cutAllowance.toFixed(1)} ${unit})`
                              : 'Square / Bracket'}
                        </span>
                      </div>
                      {(selectedMember.startCope || selectedMember.startPlateMiter) &&
                        (selectedMember.endCope || selectedMember.endPlateMiter) &&
                        selectedMember.spec.kind === 'straight' && (
                          <div className="flex justify-between">
                            <span className="text-slate-500">End-to-End Twist</span>
                            <span className="font-mono font-semibold text-blue-700 tabular-nums">
                              {selectedMember.endBRotationDeg.toFixed(1)}°
                            </span>
                          </div>
                        )}
                      {selectedMember.spec.role !== 'suspension' &&
                        selectedMember.spec.role !== 'chassis-rail' && (
                          <div className="flex items-center justify-between pt-1 text-[11px] text-slate-600">
                            <label className="inline-flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selectedMember.spec.copeStart}
                                onChange={(e) =>
                                  updateMember(selectedMember.spec.id, {
                                    copeStart: e.target.checked,
                                  })
                                }
                              />
                              Cope Start
                            </label>
                            <label className="inline-flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selectedMember.spec.copeEnd}
                                onChange={(e) =>
                                  updateMember(selectedMember.spec.id, {
                                    copeEnd: e.target.checked,
                                  })
                                }
                              />
                              Cope End
                            </label>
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
                                        : m.startPlateMiter
                                          ? `Plate ${m.startPlateMiter.miterAngleDeg.toFixed(1)}° (+${m.startPlateMiter.cutAllowance.toFixed(1)})`
                                          : 'Sq'}
                                    </div>
                                    <div>
                                      B:{' '}
                                      {m.endCope
                                        ? `${m.endCope.targetMemberCode} ${m.endCope.intersectionAngleDeg.toFixed(0)}°`
                                        : m.endPlateMiter
                                          ? `Plate ${m.endPlateMiter.miterAngleDeg.toFixed(1)}° (+${m.endPlateMiter.cutAllowance.toFixed(1)})`
                                          : 'Sq'}
                                      {(m.startCope || m.startPlateMiter) &&
                                        (m.endCope || m.endPlateMiter) &&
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
                              : m.startPlateMiter
                                ? `Pl ${m.startPlateMiter.miterAngleDeg.toFixed(0)}° (+${m.startPlateMiter.cutAllowance.toFixed(1)})`
                                : 'Sq'}{' '}
                            /{' '}
                            {m.endCope
                              ? `${m.endCope.targetMemberCode} ${m.endCope.intersectionAngleDeg.toFixed(0)}°`
                              : m.endPlateMiter
                                ? `Pl ${m.endPlateMiter.miterAngleDeg.toFixed(0)}° (+${m.endPlateMiter.cutAllowance.toFixed(1)})`
                                : 'Sq'}
                            {(m.startCope || m.startPlateMiter) &&
                              (m.endCope || m.endPlateMiter) &&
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
          {/* VIEW 5: FABRICATED SHEET PANELS, PLATES & KIT BOM */}
          {subView === 'panels' &&
            result.fabricatedPanels &&
            result.fabricatedPanels.length > 0 && (
              <div className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">
                        {result.kitSummary
                          ? `Fabricated 5052-H32 Aluminum Sheet Panels (${result.fabricatedPanels.length})`
                          : input.templateId === 'peugeot-205-pts'
                            ? `Peugeot 205 PTS Group A — Sump Guard, Gussets & FIA Plates (${result.fabricatedPanels.length})`
                            : input.templateId === 'spec-miata'
                              ? `Spec Miata NA/NB — SCCA Sill Plinths, Shroud & Seat Brackets (${result.fabricatedPanels.length})`
                              : `Ford Escort Rally Manual — 5-Link Boxes, Turrets & Bodyshell Brackets (${result.fabricatedPanels.length})`}
                      </h2>
                      <p className="text-xs text-slate-500">
                        Flat blank cuts &amp; press-brake bend flanges derived from chassis drawings — click Bend Panel to load directly in Sheet Bending
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xs font-mono tabular-nums font-semibold text-slate-700">
                        Total Plate/Panel Mass:{' '}
                        {formatMass(
                          result.fabricatedPanels.reduce((a, p) => a + p.weightKg, 0),
                          unit,
                          1
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => exportSuspensionPartsPDF(input, result, unit)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-md cursor-pointer whitespace-nowrap no-print"
                      >
                        <ClipboardList className="w-3.5 h-3.5 text-amber-800" />
                        Suspension Parts &amp; Fasteners PDF
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2.5 font-semibold">Panel / Plate Assembly</th>
                          <th className="px-3 py-2.5 font-semibold">Alloy &amp; Gauge</th>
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
                        {result.fabricatedPanels.map((p) => {
                          const s = unit === 'in' ? 1 / 25.4 : 1;
                          const d = unit === 'in' ? 2 : 0;
                          const matName =
                            MATERIAL_DATABASE.find((m) => m.id === p.materialId)?.name ??
                            p.materialId;
                          return (
                            <tr key={p.id} className="hover:bg-slate-50">
                              <td className="px-3 py-2.5">
                                <div className="font-semibold text-slate-900">{p.name}</div>
                                <div className="text-[11px] text-slate-500">{p.notes}</div>
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap">
                                <div className="text-[11px] text-slate-700">{matName}</div>
                                <div className="font-mono text-[11px] tabular-nums text-slate-500">
                                  {(p.thicknessMm * s).toFixed(unit === 'in' ? 3 : 1)} {unit}
                                </div>
                              </td>
                              <td className="px-3 py-2.5 font-mono text-right tabular-nums whitespace-nowrap">
                                {(p.flatLengthMm * s).toFixed(d)} × {(p.widthMm * s).toFixed(d)}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[11px] tabular-nums">
                                {p.bendsCount > 0
                                  ? `${p.bendsCount} bend${p.bendsCount > 1 ? 's' : ''} (${p.flangesMm.map((f) => (f * s).toFixed(d)).join(' / ')})`
                                  : 'Flat shear / profile'}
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

                {result.kitSummary ? (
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
                ) : input.templateId === 'peugeot-205-pts' ? (
                  <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Peugeot Talbot Sport (PTS) Group A Fabrication Notes (FIA Form A-5213)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                        <div className="font-semibold text-slate-900">
                          12-Point FIA Cage &amp; Arch Plates
                        </div>
                        <p className="text-slate-600 mt-1">
                          45×2.5 mm E355 main hoop + front A-pillars tied with 40×2.0 mm windscreen gusset struts &amp; crossed door X-bars; 120 cm² × 3 mm FIA floor/arch plinths.
                        </p>
                      </div>
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                        <div className="font-semibold text-slate-900">
                          PTS 5 mm Alloy Sump Guard &amp; Subframe
                        </div>
                        <p className="text-slate-600 mt-1">
                          6061-T6 5 mm skid plate bolted to 38 mm PTS front transverse bar &amp; triangulated wishbone anti-dive tie bar protecting the alloy XU5/XU9 sump.
                        </p>
                      </div>
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                        <div className="font-semibold text-slate-900">
                          McPherson Strut Turrets &amp; Strut Brace
                        </div>
                        <p className="text-slate-600 mt-1">
                          3.0 mm stepped turret reinforcing rings seam-welded around inner wings &amp; tied via a zero-preload 38.1×2.0 mm upper Group A strut brace.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : input.templateId === 'spec-miata' ? (
                  <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Spec Miata NA / NB Fabrication Notes (SCCA GCR §9.4 / NASA CCR §15.6)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                        <div className="font-semibold text-slate-900">
                          1.500&quot;×0.095&quot; DOM Cage Tubing
                        </div>
                        <p className="text-slate-600 mt-1">
                          SCCA 1,501–2,500 lb weight bracket permits 1.500&quot;×0.095&quot; DOM contoured close inside NA/NB factory hardtops with 4.5&quot; CLR Pro-Tools bends.
                        </p>
                      </div>
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                        <div className="font-semibold text-slate-900">
                          Sill Step &amp; Package-Shelf Plinths
                        </div>
                        <p className="text-slate-600 mt-1">
                          6&quot;×6&quot;×0.080&quot; mild steel plinths formed to wrap the NA/NB inner rocker step; rear backstays mitered cleanly onto rear shock-well package shelves.
                        </p>
                      </div>
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                        <div className="font-semibold text-slate-900">
                          Bowed NASCAR Door Bars &amp; Cooling Duct
                        </div>
                        <p className="text-slate-600 mt-1">
                          25° outward-bowed twin driver NASCAR door bars into gutted shells give elbow room &amp; energy absorption; 0.050&quot; 5052 radiator shroud seals nose bypass.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Boreham Group 4 Fabrication Notes (Ford Escort Rally Preparation Manual)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                        <div className="font-semibold text-slate-900">
                          Roll Cage &amp; Bodyshell Gussets (Sec 1.1 &amp; 2.3–2.6)
                        </div>
                        <p className="text-slate-600 mt-1">
                          6&quot;×6&quot;×1/8&quot; arch/sill plates, 16 SWG front rail-to-bulkhead flitch gussets, 2½&quot; seat-rail L-brackets &amp; WCXM engine mount towers.
                        </p>
                      </div>
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                        <div className="font-semibold text-slate-900">
                          5-Link Boxes, Axle Brackets &amp; Turrets (Sec 5.4–5.13)
                        </div>
                        <p className="text-slate-600 mt-1">
                          23¼&quot; CDS 4-link arms, 16 SWG cockpit boxes/covers, 4 mm twin-hole axle brackets, 36½&quot; Panhard or 6-link Watts bellcrank kit, 460 mm rear coilover turrets &amp; lower clevises.
                        </p>
                      </div>
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                        <div className="font-semibold text-slate-900">
                          Works Sump Guard &amp; Bulkhead (Sec 2.7 &amp; 10.2)
                        </div>
                        <p className="text-slate-600 mt-1">
                          22½&quot;×24½&quot;×3/8&quot; Dural skid plate with 14° nose bend bolted via countersunk M10 bolts into 1⅛&quot; square tube cradles; 18 SWG dural firewall bulkhead sealed to parcel shelf.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

          {/* VIEW 6: FABRICATION DESIGN DRAWINGS & BLUEPRINTS */}
          {subView === 'drawings' && (
            <DesignDrawingsView
              unit={unit}
              input={input}
              result={result}
              onSwitchEscortLinkage={
                input.templateId === 'escort-gr4' ? handleEscortLinkageChange : undefined
              }
              onSwitchEscortFrontLocate={
                input.templateId === 'escort-gr4' ? handleEscortFrontLocateChange : undefined
              }
              onSendToSheetBender={onSendToSheetBender}
              onSendToTubeBender={onSendToTubeBender}
            />
          )}
        </section>
      </div>
    </div>
  );
};
