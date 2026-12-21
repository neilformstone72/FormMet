import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileCode2,
  FileSpreadsheet,
  Flame,
  Hammer,
  Layers,
  Printer,
  RotateCcw,
  Scissors,
  Search,
  Star,
  Wrench,
} from 'lucide-react';
import {
  BeadDieProfileType,
  BroachType,
  BroachWorkpieceAlloy,
  EnglishWheelActiveStation,
  EnglishWheelFrameType,
  EnglishWheelOptionId,
  JawFaceStyle,
  JawFrameStandard,
  JawMaterialId,
  JawToolAction,
  JoggleDieStyle,
  RingRollerDriveType,
  RingRollerProfileMode,
  SheetFolderAlloy,
  SheetFolderBraceType,
  SheetFolderStyle,
  SquarePilotMode,
  ToolMakingInput,
  ToolMakingResult,
  ToolMakingToolId,
  TSlotClampStyle,
  TSlotTableStandard,
  TSlotWorkpieceAlloy,
  TSlotWorkpieceShape,
  TubeNotcherBearingType,
  TubeNotcherClampStyle,
  UnitSystem,
} from '../types/engineering';
import {
  BROACH_WORKPIECE_SPECS,
  ENGLISH_WHEEL_ALL_OPTIONS,
  ENGLISH_WHEEL_BODYWORK_OPTIONS,
  ENGLISH_WHEEL_OPTIONS_CATALOG,
  getJawFramePresetDims,
  getRecommendedDinKeywayForBore,
  getTSlotStandardPresetDims,
  JAW_MATERIAL_SPECS,
  selectToolMakingTool,
  TOOL_MAKING_CATALOG,
  TSLOT_TABLE_STANDARDS,
  TSLOT_WORKPIECE_SPECS,
} from '../utils/toolMakingMath';
import {
  getDefaultExtendedParams,
  isExtendedToolId,
} from '../utils/toolMakingExtendedMath';
import {
  exportToolMakingAI,
  exportToolMakingBlueprintSVG,
  exportToolMakingCadQuery,
  exportToolMakingCSV,
  exportToolMakingDXF,
  exportToolMakingOpenScad,
} from '../utils/toolMakingExporters';
import {
  DEFAULT_PARAMETRIC_TOLERANCES,
  getToolingAssumptionRows,
  ParametricToolingTolerances,
} from '../utils/parametricCadScriptExporter';
import { exportToolMakingPDF } from '../utils/exporters';
import { convertMassFromKg, massUnitLabel } from '../utils/units';
import {
  buildQuoteItemsFromToolBom,
  extractToolBom1DCuts,
  extractToolBom2DPlates,
  formatDualStockEquivalent,
} from '../utils/toolMakingBomBridge';
import {
  pushFlatPartToSheetNest,
  pushQuoteItemsToEstimator,
  pushTubeCutsToStockOptimizer,
  createDefaultSheetNestConfig,
  SheetNestPart,
} from '../utils/workshopBridge';
import { calculateSheetNesting, NestedSheetResult } from '../utils/sheetNestingMath';
import { exportNestedPartTemplatePDF } from '../utils/templatePdfExporters';
import {
  upsertShopPressBrakeProfile,
  upsertShopRotaryBenderProfile,
} from '../utils/shopMachineLibrary';
import { CncGcodeWorkspaceModal } from './CncGcodeWorkspaceModal';
import { Jaw3DViewport } from './Jaw3DViewport';
import {
  ExtendedToolKpiRow,
  ExtendedToolParametersPanel,
  ExtendedToolSpecsPanel,
} from './ToolMakingExtendedPanels';
import { ToolMakingBlueprintView } from './ToolMakingBlueprints';
import { ToolMakingEngineeringHub } from './ToolMakingEngineeringHub';
import { EngineeringAssumptionTable } from './EngineeringAssumptionTable';
import { WorkspaceErrorBoundary } from './WorkspaceErrorBoundary';
import {
  clearChecklistScope,
  countCheckedInScope,
  loadShopChecklists,
  makeChecklistKey,
  saveShopChecklists,
  ShopChecklistMap,
} from '../utils/shopChecklistStorage';
import { EmergencySpannerPanel } from './EmergencySpannerPanel';
import { EverydayBenchJigsPanel } from './EverydayBenchJigsPanel';
import { FloorToolPostPanel } from './FloorToolPostPanel';
import { CncPlasmaTablePanel } from './CncPlasmaTablePanel';

type ToolCatalogBucket =
  | 'all'
  | 'pinned'
  | 'dies-forming'
  | 'tube-exhaust'
  | 'machining-cutting'
  | 'jigs-stands'
  | 'wiring-templates';

const TOOL_BUCKET_LABELS: { id: ToolCatalogBucket; label: string }[] = [
  { id: 'all', label: 'All Tools' },
  { id: 'pinned', label: 'Pinned' },
  { id: 'dies-forming', label: 'Dies & Forming' },
  { id: 'tube-exhaust', label: 'Tube & Rollers' },
  { id: 'machining-cutting', label: 'Shop Machines & Cut' },
  { id: 'jigs-stands', label: 'Tables, Jigs & Stands' },
  { id: 'wiring-templates', label: 'Wiring & Templates' },
];

import { safeStorageGetJson, safeStorageSetJson } from '../utils/safeStorage';

const TOOL_PIN_STORAGE_KEY = 'formmet.toolMakingPins.v1';

function loadPinnedToolIds(): ToolMakingToolId[] {
  const parsed = safeStorageGetJson<ToolMakingToolId[]>(TOOL_PIN_STORAGE_KEY);
  return Array.isArray(parsed) ? parsed : [];
}

function getToolCategoryBucket(id: ToolMakingToolId): Exclude<ToolCatalogBucket, 'all' | 'pinned'> {
  switch (id) {
    case 'cartridge-c-frame':
    case 'shrinker-stretcher-jaws':
    case 'joggling-dies':
    case 'bead-forming-dies':
    case 'sheet-metal-folder':
    case 'press-brake-kit':
    case 'slip-roll':
    case 'bead-roller-frame':
    case 'english-wheel':
    case 'planishing-hammer':
    case 'louvre-press-frame':
    case 'dimple-die-set':
    case 'sheet-punch-crimper':
    case 'matched-bending-seamers':
    case 'panel-slappers-dollies':
    case 'cleco-edge-pliers':
    case 'fluting-shrinking-pliers':
      return 'dies-forming';
    case 'ring-roller':
    case 'universal-compact-bender':
    case 'rotary-draw-bender':
    case 'tube-beader':
    case 'tube-saddle-protractor':
    case 'tube-notcher':
    case 'axle-narrowing-jig':
      return 'tube-exhaust';
    case 'fixture-welding-table':
    case 'chassis-datum-table':
    case 'weld-positioner':
    case 'vehicle-rotisserie':
    case 'engine-run-stand':
    case 'everyday-bench-jigs':
    case 'floor-tool-post':
    case 'drop-on-cnc-plasma':
      return 'jigs-stands';
    case 'connector-pin-tool':
    case 'cardboard-cad-template':
    case 'emergency-spanner-maker':
      return 'wiring-templates';
    default:
      return 'machining-cutting';
  }
}

interface ToolMakingWorkspaceProps {
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  input: ToolMakingInput;
  onChange: (next: ToolMakingInput) => void;
  result: ToolMakingResult;
  onReset: () => void;
  onOpenStockOptimizer?: () => void;
  onOpenSheetNesting?: () => void;
  onOpenJobQuote?: () => void;
}

type ToolViewMode = 'split' | '3d' | '2d' | 'ops';

export const ToolMakingWorkspace: React.FC<ToolMakingWorkspaceProps> = ({
  unit,
  onUnitChange,
  input,
  onChange,
  result,
  onReset,
  onOpenStockOptimizer,
  onOpenSheetNesting,
  onOpenJobQuote,
}) => {
  const [viewMode, setViewMode] = useState<ToolViewMode>('split');
  const [cadTolerances, setCadTolerances] = useState<ParametricToolingTolerances>(
    DEFAULT_PARAMETRIC_TOLERANCES
  );
  const [tolerancesVerified, setTolerancesVerified] = useState<boolean>(false);
  const [bomBridgeNotice, setBomBridgeNotice] = useState<{
    kind: 'cut' | 'nest' | 'quote';
    text: string;
  } | null>(null);
  const [catalogBucket, setCatalogBucket] = useState<ToolCatalogBucket>('all');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCollapsed, setCatalogCollapsed] = useState(false);
  const [pinnedToolIds, setPinnedToolIds] = useState<ToolMakingToolId[]>(() => loadPinnedToolIds());
  const [checklists, setChecklists] = useState<ShopChecklistMap>(() => loadShopChecklists());
  const [cncGcodeSheet, setCncGcodeSheet] = useState<NestedSheetResult | null>(null);
  const [showCncGcodeModal, setShowCncGcodeModal] = useState(false);
  const [cncMaterialInfo, setCncMaterialInfo] = useState<{ name: string; thicknessMm: number }>({
    name: 'Mild Steel Plate',
    thicknessMm: 8.0,
  });
  const [selectedTemplatePlateIdx, setSelectedTemplatePlateIdx] = useState<number>(0);
  const [shopSaveNotice, setShopSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    setSelectedTemplatePlateIdx(0);
    setShopSaveNotice(null);
  }, [input.toolId]);

  const canSaveBuiltMachineToShop =
    input.toolId === 'press-brake-kit' ||
    input.toolId === 'sheet-metal-folder' ||
    input.toolId === 'rotary-draw-bender';

  const handleSaveBuiltMachineToShop = () => {
    const ext = result.extendedSummary?.metrics;
    const toMmVal = unit === 'in' ? 25.4 : 1;
    if (input.toolId === 'press-brake-kit' || input.toolId === 'sheet-metal-folder') {
      const isFolder = input.toolId === 'sheet-metal-folder';
      const maxBendLengthMm = isFolder
        ? Math.round((input.folderBendWidth ?? 610) * toMmVal)
        : Math.round(typeof ext?.bendWidth === 'number' ? ext.bendWidth : 500);
      const maxTonnageKN = Math.max(
        20,
        Math.round(result.recommendedRamForceKN || (isFolder ? 45 : 200))
      );
      const vDieOpeningMm = isFolder
        ? 16
        : Number((typeof ext?.vDie === 'number' ? ext.vDie : 24).toFixed(1));
      const punchRadiusMm = isFolder
        ? Number(Math.max(1.5, ((input.folderMaxThickness ?? 1.6) * toMmVal) * 1.0).toFixed(2))
        : Number((typeof ext?.punchR === 'number' ? ext.punchR : 3.0).toFixed(2));
      const label = isFolder
        ? `Shop-Built Sheet Folder (${maxBendLengthMm} mm)`
        : `Shop-Built Press Brake Kit (${maxBendLengthMm} mm · ${Math.round(maxTonnageKN / 9.81)}T)`;
      upsertShopPressBrakeProfile({
        id: `tool-built-${input.toolId}-${maxBendLengthMm}`,
        name: label,
        machineModel: isFolder ? 'DIY Box & Pan Folder' : 'DIY H-Frame Press Brake Kit',
        process: isFolder ? 'folder' : 'air',
        maxTonnageKN,
        maxBendLengthMm,
        vDieOpeningMm,
        punchRadiusMm,
        kFactorMode: 'auto',
        measuredKFactor: isFolder ? 0.41 : 0.42,
        springbackScale: 1.0,
        notes: 'Saved directly from Tool Making workbench',
      });
      setShopSaveNotice(`Saved "${label}" to Shared Shop Machine Library (ready in Sheet Metal Bending).`);
    } else if (input.toolId === 'rotary-draw-bender') {
      const tubeOdMm = Number((typeof ext?.od === 'number' ? ext.od : 44.45).toFixed(2));
      const wallThicknessMm = Number((typeof ext?.wall === 'number' ? ext.wall : 2.5).toFixed(2));
      const clrMm = Number((typeof ext?.clr === 'number' ? ext.clr : 139.7).toFixed(1));
      const minClampStraightMm = Math.max(75, Math.round(tubeOdMm * 2.5));
      const label = `Shop-Built Rotary Bender · Ø${tubeOdMm}×${wallThicknessMm} @ ${clrMm} CLR`;
      upsertShopRotaryBenderProfile({
        id: `tool-built-rotary-${Math.round(tubeOdMm)}-${Math.round(clrMm)}`,
        name: label,
        manufacturer: 'Custom',
        tubeOdMm,
        wallThicknessMm,
        clrMm,
        minClampStraightMm,
        mandrelType: 'none',
        springbackScale: 1.0,
        slackOffsetDeg: 0,
        notes: 'Saved directly from Tool Making workbench',
      });
      setShopSaveNotice(`Saved "${label}" to Shared Shop Machine Library (ready in Tube Bending & Rotary Die).`);
    }
  };

  const handleOpenCncGcodeForPlates = (plates: Array<Omit<SheetNestPart, 'id'>>) => {
    if (plates.length === 0) return;
    const nestCfg = {
      ...createDefaultSheetNestConfig(),
      parts: plates.map((p, idx) => ({ ...p, id: `tool-plate-${idx}`, qty: p.qty ?? 1 })),
    };
    const nestRes = calculateSheetNesting(nestCfg);
    if (nestRes.sheets.length > 0) {
      setCncGcodeSheet(nestRes.sheets[0]);
      setCncMaterialInfo({
        name: plates[0].materialLabel ?? 'Mild Steel Plate',
        thicknessMm: plates[0].thicknessMm ?? 8.0,
      });
      setShowCncGcodeModal(true);
    }
  };

  useEffect(() => {
    const syncChecklists = () => setChecklists(loadShopChecklists());
    const syncPins = () => setPinnedToolIds(loadPinnedToolIds());
    window.addEventListener('formmet:checklists-updated', syncChecklists);
    window.addEventListener('formmet:tool-pins-updated', syncPins);
    return () => {
      window.removeEventListener('formmet:checklists-updated', syncChecklists);
      window.removeEventListener('formmet:tool-pins-updated', syncPins);
    };
  }, []);

  const togglePinnedTool = (id: ToolMakingToolId) => {
    setPinnedToolIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      safeStorageSetJson(TOOL_PIN_STORAGE_KEY, next, 'pinned workshop tools');
      return next;
    });
  };

  const toggleChecklistItem = (scope: string, itemId: string | number) => {
    const key = makeChecklistKey(scope, itemId);
    setChecklists((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      saveShopChecklists(next);
      return next;
    });
  };

  const clearChecklist = (scope: string) => {
    setChecklists((prev) => {
      const next = clearChecklistScope(prev, scope);
      saveShopChecklists(next);
      return next;
    });
  };

  const handleSelectTool = (nextId: ToolMakingToolId) => {
    onChange(selectToolMakingTool(input, nextId, unit));
  };

  const normalizedQuery = catalogSearch.trim().toLowerCase();
  const filteredCatalog = TOOL_MAKING_CATALOG.map((tool, index) => ({
    tool,
    index,
    bucket: getToolCategoryBucket(tool.id),
    pinned: pinnedToolIds.includes(tool.id),
  })).filter(({ tool, bucket, pinned }) => {
    if (catalogBucket === 'pinned' && !pinned) return false;
    if (catalogBucket !== 'all' && catalogBucket !== 'pinned' && bucket !== catalogBucket) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      tool.name.toLowerCase().includes(normalizedQuery) ||
      tool.shortName.toLowerCase().includes(normalizedQuery) ||
      tool.category.toLowerCase().includes(normalizedQuery) ||
      tool.summary.toLowerCase().includes(normalizedQuery)
    );
  });
  const activeToolEntry = TOOL_MAKING_CATALOG.find((t) => t.id === input.toolId);

  const dec = unit === 'in' ? 3 : 2;
  const smallDec = unit === 'in' ? 3 : 1;

  const setNum = (key: keyof ToolMakingInput, val: string, minVal = 0.01) => {
    const parsed = parseFloat(val);
    if (!Number.isFinite(parsed)) return;
    onChange({ ...input, [key]: Math.max(minVal, parsed) });
  };

  const applyToolPreset = (
    preset:
      | 'lancaster-shrink'
      | 'lancaster-stretch'
      | 'paired-o1'
      | 'non-marring-alu'
      | 'flush-joggle-18ga'
      | 'firewall-bead-8mm'
      | 'square-12mm-broach'
      | 'keyway-25mm-din'
      | 'tslot-swivel-toe'
      | 'tslot-bport-cam'
      | 'tslot-vjaw-strap'
      | 'tslot-wedge-dog'
      | 'folder-box-pan-610'
      | 'folder-truss-1220'
      | 'roller-pyramid-bar'
      | 'roller-tube-grooved'
      | 'wheel-bench-600'
      | 'wheel-floor-750'
      | 'notcher-45deg-50'
      | 'notcher-compound-45x30'
  ) => {
    const s = unit === 'in' ? 1 / 25.4 : 1;
    const r = (mm: number, d = unit === 'in' ? 3 : 2) => Number((mm * s).toFixed(d));

    if (preset === 'lancaster-shrink') {
      onChange({
        ...input,
        toolId: 'shrinker-stretcher-jaws',
        frameStandard: 'lancaster-standard',
        ...getJawFramePresetDims('lancaster-standard', unit),
        jawAction: 'shrink',
        faceStyle: 'serrated-steel',
        materialId: 'o1-tool-steel',
        housingMaterialId: 'chromoly-4140',
      });
    } else if (preset === 'lancaster-stretch') {
      onChange({
        ...input,
        toolId: 'shrinker-stretcher-jaws',
        frameStandard: 'lancaster-standard',
        ...getJawFramePresetDims('lancaster-standard', unit),
        jawAction: 'stretch',
        faceStyle: 'serrated-steel',
        materialId: 'o1-tool-steel',
        housingMaterialId: 'chromoly-4140',
      });
    } else if (preset === 'paired-o1') {
      onChange({
        ...input,
        toolId: 'shrinker-stretcher-jaws',
        frameStandard: 'lancaster-standard',
        ...getJawFramePresetDims('lancaster-standard', unit),
        jawAction: 'paired-set',
        faceStyle: 'serrated-steel',
        materialId: 'd2-tool-steel',
        housingMaterialId: 'chromoly-4140',
      });
    } else if (preset === 'non-marring-alu') {
      onChange({
        ...input,
        toolId: 'shrinker-stretcher-jaws',
        frameStandard: 'lancaster-standard',
        ...getJawFramePresetDims('lancaster-standard', unit),
        jawAction: 'shrink',
        faceStyle: 'smooth-radius',
        materialId: 'bronze-sae660',
        housingMaterialId: 'chromoly-4140',
        targetSheetThickness: r(1.2),
      });
    } else if (preset === 'flush-joggle-18ga') {
      onChange({
        ...input,
        toolId: 'joggling-dies',
        frameStandard: 'lancaster-standard',
        ...getJawFramePresetDims('lancaster-standard', unit),
        materialId: 'o1-tool-steel',
        joggleStyle: 'straight-lap',
        targetSheetThickness: r(1.0),
        joggleOffsetDepth: r(1.1),
        joggleRampLength: r(4.5, unit === 'in' ? 3 : 1),
        joggleLapWidth: r(14.0, unit === 'in' ? 3 : 1),
        joggleEdgeRadius: r(1.4),
      });
    } else if (preset === 'firewall-bead-8mm') {
      onChange({
        ...input,
        toolId: 'bead-forming-dies',
        frameStandard: 'lancaster-standard',
        ...getJawFramePresetDims('lancaster-standard', unit),
        materialId: 'o1-tool-steel',
        beadProfileType: 'round-rib',
        targetSheetThickness: r(1.0),
        beadWidth: r(8.0, unit === 'in' ? 3 : 1),
        beadDepth: r(2.6),
        beadCornerRadius: r(1.5),
        beadLeadCrownRadius: r(2.0),
      });
    } else if (preset === 'square-12mm-broach') {
      onChange({
        ...input,
        toolId: 'broaching-guide',
        broachType: 'square-hole',
        broachFlatSize: r(12.7),
        squarePilotMode: 'commercial-relieved',
        broachPilotOverride: 0,
        broachBossLength: r(25.0, unit === 'in' ? 3 : 1),
        broachHubOD: r(40.0, unit === 'in' ? 3 : 1),
        broachShimThickness: r(1.0),
        broachToothPitch: r(6.5, unit === 'in' ? 3 : 1),
        broachRisePerTooth: r(0.05, unit === 'in' ? 4 : 3),
        broachWorkAlloy: 'mild-steel',
      });
    } else if (preset === 'keyway-25mm-din') {
      onChange({
        ...input,
        toolId: 'broaching-guide',
        broachType: 'keyway',
        broachBoreDia: r(25.0, unit === 'in' ? 3 : 1),
        broachKeyWidth: r(8.0, unit === 'in' ? 3 : 1),
        broachKeyDepth: r(3.3),
        broachBossLength: r(30.0, unit === 'in' ? 3 : 1),
        broachHubOD: r(50.0, unit === 'in' ? 3 : 1),
        broachShimThickness: r(1.0),
        broachToothPitch: r(7.5, unit === 'in' ? 3 : 1),
        broachRisePerTooth: r(0.06, unit === 'in' ? 4 : 3),
        broachWorkAlloy: 'mild-steel',
      });
    } else if (preset === 'tslot-swivel-toe') {
      onChange({
        ...input,
        toolId: 't-slot-clamps',
        tslotClampStyle: 'swivel-toe-dog',
        tslotTableStandard: 'din650-14mm',
        ...getTSlotStandardPresetDims('din650-14mm', unit),
        tslotReachArmA: r(24.0, unit === 'in' ? 3 : 1),
        tslotHeelArmB: r(38.0, unit === 'in' ? 3 : 1),
        tslotBodyLength: r(82.0, unit === 'in' ? 3 : 1),
        tslotBodyWidth: r(28.0, unit === 'in' ? 3 : 1),
        tslotWorkpieceHeight: r(24.0, unit === 'in' ? 3 : 1),
        tslotWorkpieceShape: 'tapered-wedge-casting',
        tslotWorkpieceAlloy: 'cast-iron',
        materialId: 'o1-tool-steel',
      });
    } else if (preset === 'tslot-bport-cam') {
      onChange({
        ...input,
        toolId: 't-slot-clamps',
        tslotClampStyle: 'eccentric-cam-edge',
        tslotTableStandard: 'din650-12mm-bport',
        ...getTSlotStandardPresetDims('din650-12mm-bport', unit),
        tslotReachArmA: r(18.0, unit === 'in' ? 3 : 1),
        tslotHeelArmB: r(26.0, unit === 'in' ? 3 : 1),
        tslotBodyLength: r(64.0, unit === 'in' ? 3 : 1),
        tslotBodyWidth: r(25.4, unit === 'in' ? 3 : 1),
        tslotWorkpieceHeight: r(19.0, unit === 'in' ? 3 : 1),
        tslotWorkpieceShape: 'irregular-bracket-flange',
        tslotWorkpieceAlloy: 'mild-steel',
        materialId: 'o1-tool-steel',
      });
    } else if (preset === 'tslot-vjaw-strap') {
      onChange({
        ...input,
        toolId: 't-slot-clamps',
        tslotClampStyle: 'articulating-v-strap',
        tslotTableStandard: 'din650-14mm',
        ...getTSlotStandardPresetDims('din650-14mm', unit),
        tslotReachArmA: r(22.0, unit === 'in' ? 3 : 1),
        tslotHeelArmB: r(44.0, unit === 'in' ? 3 : 1),
        tslotBodyLength: r(96.0, unit === 'in' ? 3 : 1),
        tslotBodyWidth: r(30.0, unit === 'in' ? 3 : 1),
        tslotWorkpieceHeight: r(32.0, unit === 'in' ? 3 : 1),
        tslotWorkpieceShape: 'round-tube-bar',
        tslotWorkpieceAlloy: 'chromoly-4140',
        materialId: 'chromoly-4140',
      });
    } else if (preset === 'tslot-wedge-dog') {
      onChange({
        ...input,
        toolId: 't-slot-clamps',
        tslotClampStyle: 'step-finger-wedge',
        tslotTableStandard: 'din650-16mm',
        ...getTSlotStandardPresetDims('din650-16mm', unit),
        tslotReachArmA: r(20.0, unit === 'in' ? 3 : 1),
        tslotHeelArmB: r(30.0, unit === 'in' ? 3 : 1),
        tslotBodyLength: r(68.0, unit === 'in' ? 3 : 1),
        tslotBodyWidth: r(30.0, unit === 'in' ? 3 : 1),
        tslotWorkpieceHeight: r(16.0, unit === 'in' ? 3 : 1),
        tslotWorkpieceShape: 'stepped-plate',
        tslotWorkpieceAlloy: 'aluminum-6061',
        materialId: 'bronze-sae660',
      });
    } else if (preset === 'folder-box-pan-610') {
      onChange({
        ...input,
        toolId: 'sheet-metal-folder',
        folderStyle: 'box-and-pan',
        folderMaterialAlloy: 'mild-steel',
        folderBendWidth: r(610, unit === 'in' ? 2 : 0),
        folderMaxThickness: r(1.6, unit === 'in' ? 3 : 2),
        folderBeamAngleSize: r(65, unit === 'in' ? 2 : 0),
        folderTrussDepth: r(65, unit === 'in' ? 2 : 0),
        folderHingePinDia: r(16, unit === 'in' ? 3 : 1),
        folderHandleLength: r(500, unit === 'in' ? 2 : 0),
        folderMinFingerWidth: r(40, unit === 'in' ? 2 : 0),
        folderBraceType: 'angle-iron-truss',
        folderBraceAngleSize: r(40, unit === 'in' ? 3 : 1),
      });
    } else if (preset === 'folder-truss-1220') {
      onChange({
        ...input,
        toolId: 'sheet-metal-folder',
        folderStyle: 'straight-leaf',
        folderMaterialAlloy: 'mild-steel',
        folderBendWidth: r(1220, unit === 'in' ? 2 : 0),
        folderMaxThickness: r(1.6, unit === 'in' ? 3 : 2),
        folderBeamAngleSize: r(80, unit === 'in' ? 2 : 0),
        folderTrussDepth: r(100, unit === 'in' ? 2 : 0),
        folderHingePinDia: r(20, unit === 'in' ? 3 : 1),
        folderHandleLength: r(650, unit === 'in' ? 2 : 0),
        folderMinFingerWidth: r(45, unit === 'in' ? 2 : 0),
        folderBraceType: 'angle-iron-truss',
        folderBraceAngleSize: r(50, unit === 'in' ? 3 : 1),
      });
    } else if (preset === 'roller-pyramid-bar') {
      onChange({
        ...input,
        toolId: 'ring-roller',
        rollerProfileMode: 'flat-bar-rod',
        rollerDriveType: 'chain-coupled',
        rollerShaftDia: r(25, unit === 'in' ? 3 : 1),
        rollerLowerSpan: r(200, unit === 'in' ? 2 : 0),
        rollerRollOD: r(70, unit === 'in' ? 2 : 0),
        rollerWorkWidth: r(40, unit === 'in' ? 2 : 0),
        rollerWorkThickness: r(6.0, unit === 'in' ? 3 : 1),
        rollerScrewDia: r(20, unit === 'in' ? 3 : 1),
      });
    } else if (preset === 'roller-tube-grooved') {
      onChange({
        ...input,
        toolId: 'ring-roller',
        rollerProfileMode: 'round-tube',
        rollerDriveType: 'chain-coupled',
        rollerShaftDia: r(30, unit === 'in' ? 3 : 1),
        rollerLowerSpan: r(240, unit === 'in' ? 2 : 0),
        rollerRollOD: r(85, unit === 'in' ? 2 : 0),
        rollerWorkWidth: r(38.1, unit === 'in' ? 2 : 1),
        rollerWorkThickness: r(2.4, unit === 'in' ? 3 : 1),
        rollerScrewDia: r(24, unit === 'in' ? 3 : 1),
      });
    } else if (preset === 'wheel-bench-600') {
      onChange({
        ...input,
        toolId: 'english-wheel',
        wheelFrameType: 'benchtop-rhs',
        wheelThroatDepth: r(600, unit === 'in' ? 2 : 0),
        wheelThroatHeight: r(480, unit === 'in' ? 2 : 0),
        wheelSpineSize: r(100, unit === 'in' ? 2 : 0),
        wheelSpineWall: r(5.0, unit === 'in' ? 3 : 1),
        wheelUpperDia: r(180, unit === 'in' ? 2 : 0),
        wheelWidth: r(50, unit === 'in' ? 2 : 0),
        wheelClampLoadKN: 4.0,
      });
    } else if (preset === 'wheel-floor-750') {
      onChange({
        ...input,
        toolId: 'english-wheel',
        wheelFrameType: 'floor-cframe',
        wheelThroatDepth: r(750, unit === 'in' ? 2 : 0),
        wheelThroatHeight: r(540, unit === 'in' ? 2 : 0),
        wheelSpineSize: r(125, unit === 'in' ? 2 : 0),
        wheelSpineWall: r(6.0, unit === 'in' ? 3 : 1),
        wheelUpperDia: r(200, unit === 'in' ? 2 : 0),
        wheelWidth: r(55, unit === 'in' ? 2 : 0),
        wheelClampLoadKN: 4.5,
      });
    } else if (preset === 'notcher-45deg-50') {
      onChange({
        ...input,
        toolId: 'tube-notcher',
        notcherMaxTubeOD: r(50.8, unit === 'in' ? 2 : 1),
        notcherAngleDeg: 45,
        notcherCompoundEnabled: false,
        notcherCompoundAngleDeg: 30,
        notcherSpindleDia: r(19.05, unit === 'in' ? 3 : 2),
        notcherWallOffset: r(25, unit === 'in' ? 2 : 1),
        notcherBearingType: 'sealed-6204-pair',
      });
    } else if (preset === 'notcher-compound-45x30') {
      onChange({
        ...input,
        toolId: 'tube-notcher',
        notcherMaxTubeOD: r(44.5, unit === 'in' ? 2 : 1),
        notcherAngleDeg: 45,
        notcherCompoundEnabled: true,
        notcherCompoundAngleDeg: 30,
        notcherSpindleDia: r(19.05, unit === 'in' ? 3 : 2),
        notcherWallOffset: r(15, unit === 'in' ? 2 : 1),
        notcherBearingType: 'sealed-6204-pair',
      });
    }
  };

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Top Tool Making Catalog Switcher */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h1 className="text-base font-bold text-slate-900">
              Shop Tool Making — Fabrication Machines, Dies &amp; Workholding
            </h1>
            <p className="text-xs text-slate-600">
              Fabricate open-source shop machines (box &amp; pan folder, 3-roll ring roller, English wheel, tube notcher) alongside shrinker/stretcher jaws, step/bead dies, broaching schedules &amp; mill clamps.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md border border-slate-300 bg-slate-100 p-0.5 text-xs">
              {(['mm', 'in'] as UnitSystem[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onUnitChange(u)}
                  className={`px-2.5 py-1 font-medium rounded cursor-pointer whitespace-nowrap shrink-0 ${
                    unit === u
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => setCatalogCollapsed((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0"
              title={catalogCollapsed ? 'Expand tool catalog cards' : 'Collapse tool catalog to compact bar'}
            >
              {catalogCollapsed ? (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  Catalog ({TOOL_MAKING_CATALOG.length})
                </>
              ) : (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  Collapse
                </>
              )}
            </button>
          </div>
        </div>

        {catalogCollapsed ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide shrink-0">
                Active Tool:
              </span>
              <select
                value={input.toolId}
                onChange={(e) => handleSelectTool(e.target.value as ToolMakingToolId)}
                className="max-w-md w-full px-2.5 py-1.5 text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-md"
                aria-label="Active Shop Tool"
              >
                {TOOL_MAKING_CATALOG.map((t, idx) => (
                  <option key={t.id} value={t.id}>
                    {String(idx + 1).padStart(2, '0')} · {t.name} ({t.category})
                  </option>
                ))}
              </select>
            </div>
            <div className="text-xs text-slate-500">
              {activeToolEntry?.summary}
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-200">
              <div className="flex flex-wrap items-center gap-1">
                {TOOL_BUCKET_LABELS.map((b) => {
                  const active = catalogBucket === b.id;
                  const label =
                    b.id === 'pinned'
                      ? `${b.label} (${pinnedToolIds.length})`
                      : b.label;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setCatalogBucket(b.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder={`Filter ${TOOL_MAKING_CATALOG.length} tools (e.g. bender, spanner, pin)...`}
                  className="w-full pl-8 pr-7 py-1.5 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                {catalogSearch && (
                  <button
                    type="button"
                    onClick={() => setCatalogSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Clear tool filter"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {filteredCatalog.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-md">
                No tools match the current filter.{' '}
                <button
                  type="button"
                  onClick={() => {
                    setCatalogBucket('all');
                    setCatalogSearch('');
                  }}
                  className="text-blue-600 font-semibold hover:underline cursor-pointer"
                >
                  Show all {TOOL_MAKING_CATALOG.length} tools
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                {filteredCatalog.map(({ tool, index, pinned }) => {
                  const active = input.toolId === tool.id;
                  return (
                    <div
                      key={tool.id}
                      className={`relative rounded-md border transition-colors ${
                        active
                          ? 'bg-blue-50/70 border-blue-500 ring-1 ring-blue-500'
                          : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/80'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectTool(tool.id as ToolMakingToolId)}
                        className="w-full text-left p-3 pr-9 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span
                            className={`text-xs font-bold uppercase tracking-wide ${
                              active ? 'text-blue-700' : 'text-slate-500'
                            }`}
                          >
                            Tool {String(index + 1).padStart(2, '0')} · {tool.category}
                          </span>
                        </div>
                        <div className="text-sm font-semibold text-slate-900">
                          {tool.name}
                        </div>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                          {tool.summary}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePinnedTool(tool.id);
                        }}
                        className={`absolute top-2.5 right-2.5 p-1 rounded cursor-pointer transition-colors ${
                          pinned
                            ? 'text-amber-500 hover:text-amber-600'
                            : 'text-slate-300 hover:text-slate-600'
                        }`}
                        title={pinned ? 'Unpin tool' : 'Pin tool to favorites'}
                        aria-label={pinned ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
                      >
                        <Star className={`w-3.5 h-3.5 ${pinned ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {input.toolId === 'emergency-spanner-maker' ? (
        <EmergencySpannerPanel unit={unit} />
      ) : input.toolId === 'everyday-bench-jigs' ? (
        <EverydayBenchJigsPanel unit={unit} />
      ) : input.toolId === 'floor-tool-post' ? (
        <FloorToolPostPanel unit={unit} />
      ) : input.toolId === 'drop-on-cnc-plasma' ? (
        <CncPlasmaTablePanel unit={unit} />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sidebar Controls */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          {/* Quick Presets (Legacy Tools) */}
          {!isExtendedToolId(input.toolId) && (
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Shop Build Presets
            </h2>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => applyToolPreset('lancaster-shrink')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Lancaster Shrinker
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('lancaster-stretch')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Lancaster Stretcher
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('paired-o1')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Paired D2 Set
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('non-marring-alu')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Bronze Alu Jaws
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('flush-joggle-18ga')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                18ga Joggle Dies
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('firewall-bead-8mm')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                8mm Swage Bead Dies
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('square-12mm-broach')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                1/2&quot; Sq Hole Broach
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('keyway-25mm-din')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Ø25 DIN Keyway
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('tslot-swivel-toe')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                14mm Swivel Toe
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('tslot-bport-cam')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Bridgeport Hex Cam
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('tslot-vjaw-strap')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Tube V-Jaw Strap
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('tslot-wedge-dog')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Split Wedge Dog
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('folder-box-pan-610')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                24&quot; Box &amp; Pan Brake
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('folder-truss-1220')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                48&quot; Truss Folder
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('roller-pyramid-bar')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Pyramid Ring Roller
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('roller-tube-grooved')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Grooved Tube Roller
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('wheel-bench-600')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                600mm English Wheel
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('wheel-floor-750')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                750mm Floor Wheel
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('notcher-45deg-50')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                0–90° Tube Notcher
              </button>
              <button
                type="button"
                onClick={() => applyToolPreset('notcher-compound-45x30')}
                className="px-2.5 py-1.5 text-xs font-medium text-left bg-slate-50 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded cursor-pointer"
              >
                Compound 45°×30° Notcher
              </button>
            </div>
          </div>
          )}

          {/* Shared Frame Standard & Metallurgy (for cartridge-based dies) */}
          {(input.toolId === 'shrinker-stretcher-jaws' ||
            input.toolId === 'joggling-dies' ||
            input.toolId === 'bead-forming-dies') && (
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Frame Fitment &amp; Tool Steel
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Shrinker / Stretcher Frame Standard
              </label>
              <select
                value={input.frameStandard}
                onChange={(e) => {
                  const std = e.target.value as JawFrameStandard;
                  onChange({
                    ...input,
                    frameStandard: std,
                    ...getJawFramePresetDims(std, unit),
                  });
                }}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                <option value="lancaster-standard">
                  Lancaster / Eastwood Standard (38 mm / 1.5&quot;)
                </option>
                <option value="heavy-cast-48">
                  Heavy Cast Foot-Operated (48 mm / 1.89&quot;)
                </option>
                <option value="custom-cartridge">
                  Custom Bench / Press Frame
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Working Jaw / Die Alloy
              </label>
              <select
                value={input.materialId}
                onChange={(e) =>
                  onChange({ ...input, materialId: e.target.value as JawMaterialId })
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
              >
                {Object.values(JAW_MATERIAL_SPECS).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Cartridge Width ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.05 : 1}
                  value={input.cartridgeWidth}
                  onChange={(e) => setNum('cartridgeWidth', e.target.value, unit === 'in' ? 0.9 : 24)}
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Depth Z ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.05 : 0.5}
                  value={input.cartridgeDepth}
                  onChange={(e) => setNum('cartridgeDepth', e.target.value, unit === 'in' ? 0.5 : 12)}
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Stack Height ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.05 : 1}
                  value={input.cartridgeHeight}
                  onChange={(e) => setNum('cartridgeHeight', e.target.value, unit === 'in' ? 1.1 : 28)}
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Clevis Pin Ø ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.01 : 0.25}
                  value={input.drivePinDia}
                  onChange={(e) => setNum('drivePinDia', e.target.value, unit === 'in' ? 0.15 : 4)}
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Target Sheet Gauge Thickness ({unit})
                </label>
                <input
                  type="number"
                  step={unit === 'in' ? 0.005 : 0.1}
                  value={input.targetSheetThickness}
                  onChange={(e) =>
                    setNum('targetSheetThickness', e.target.value, unit === 'in' ? 0.016 : 0.4)
                  }
                  className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                />
              </div>
            </div>
          </div>
          )}

          {/* Tool-Specific Controls */}
          {input.toolId === 't-slot-clamps' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                T-Slot Clamp &amp; Table Fitment
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Workholding Clamp Style
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['swivel-toe-dog', 'Swivel Toe Dog'],
                      ['eccentric-cam-edge', 'Eccentric Hex Cam'],
                      ['articulating-v-strap', 'Articulating V-Strap'],
                      ['step-finger-wedge', 'Split Wedge Finger'],
                    ] as Array<[TSlotClampStyle, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...input, tslotClampStyle: id })}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded border cursor-pointer ${
                        (input.tslotClampStyle ?? 'swivel-toe-dog') === id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mill Table T-Slot Standard
                </label>
                <select
                  value={input.tslotTableStandard ?? 'din650-14mm'}
                  onChange={(e) => {
                    const std = e.target.value as TSlotTableStandard;
                    onChange({
                      ...input,
                      tslotTableStandard: std,
                      ...getTSlotStandardPresetDims(std, unit),
                    });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  {Object.values(TSLOT_TABLE_STANDARDS).map((spec) => (
                    <option key={spec.id} value={spec.id}>
                      {spec.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Slot Throat a ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.25}
                    value={input.tslotWidthA ?? (unit === 'in' ? 0.551 : 14)}
                    onChange={(e) =>
                      setNum('tslotWidthA', e.target.value, unit === 'in' ? 0.24 : 6)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Pocket Width b ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.02 : 0.5}
                    value={input.tslotPocketWidthB ?? (unit === 'in' ? 0.906 : 23)}
                    onChange={(e) =>
                      setNum('tslotPocketWidthB', e.target.value, unit === 'in' ? 0.4 : 10)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Land Height c ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.5}
                    value={input.tslotLandHeightC ?? (unit === 'in' ? 0.354 : 9)}
                    onChange={(e) =>
                      setNum('tslotLandHeightC', e.target.value, unit === 'in' ? 0.15 : 4)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Total Depth h ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.02 : 0.5}
                    value={input.tslotTotalDepthH ?? (unit === 'in' ? 0.906 : 23)}
                    onChange={(e) =>
                      setNum('tslotTotalDepthH', e.target.value, unit === 'in' ? 0.35 : 9)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Stud Ø ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.03125 : 0.5}
                    value={input.tslotStudDia ?? (unit === 'in' ? 0.472 : 12)}
                    onChange={(e) =>
                      setNum('tslotStudDia', e.target.value, unit === 'in' ? 0.2 : 5)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Tighten Torque (Nm)
                  </label>
                  <input
                    type="number"
                    step={2}
                    min={10}
                    max={240}
                    value={input.tslotTorqueNm ?? 68}
                    onChange={(e) => setNum('tslotTorqueNm', e.target.value, 10)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Awkward Workpiece Shape
                  </label>
                  <select
                    value={input.tslotWorkpieceShape ?? 'tapered-wedge-casting'}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        tslotWorkpieceShape: e.target.value as TSlotWorkpieceShape,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    <option value="tapered-wedge-casting">Draft-Angled / Tapered Casting</option>
                    <option value="round-tube-bar">Round Rollcage Tube / Bar</option>
                    <option value="irregular-bracket-flange">Irregular Welded Bracket / Gusset</option>
                    <option value="stepped-plate">Thin Stepped Plate on Parallels</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Workpiece Alloy
                  </label>
                  <select
                    value={input.tslotWorkpieceAlloy ?? 'mild-steel'}
                    onChange={(e) =>
                      onChange({
                        ...input,
                        tslotWorkpieceAlloy: e.target.value as TSlotWorkpieceAlloy,
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    {Object.entries(TSLOT_WORKPIECE_SPECS).map(([id, spec]) => (
                      <option key={id} value={id}>
                        {spec.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Jaw / Toe Alloy
                  </label>
                  <select
                    value={input.materialId}
                    onChange={(e) =>
                      onChange({ ...input, materialId: e.target.value as JawMaterialId })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  >
                    {Object.values(JAW_MATERIAL_SPECS).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Front Reach A ({unit})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.05 : 1}
                      value={input.tslotReachArmA ?? (unit === 'in' ? 0.95 : 24)}
                      onChange={(e) =>
                        setNum('tslotReachArmA', e.target.value, unit === 'in' ? 0.4 : 10)
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Rear Heel B ({unit})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.05 : 1}
                      value={input.tslotHeelArmB ?? (unit === 'in' ? 1.5 : 38)}
                      onChange={(e) =>
                        setNum('tslotHeelArmB', e.target.value, unit === 'in' ? 0.5 : 12)
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Clamp Height ({unit})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.05 : 1}
                      value={input.tslotWorkpieceHeight ?? (unit === 'in' ? 0.95 : 24)}
                      onChange={(e) =>
                        setNum('tslotWorkpieceHeight', e.target.value, unit === 'in' ? 0.3 : 8)
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Body Width ({unit})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.05 : 1}
                      value={input.tslotBodyWidth ?? (unit === 'in' ? 1.1 : 28)}
                      onChange={(e) =>
                        setNum('tslotBodyWidth', e.target.value, unit === 'in' ? 0.6 : 16)
                      }
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {input.toolId === 'broaching-guide' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Broach Profile &amp; Shim Setup
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Broach Type
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['square-hole', 'Square'],
                      ['keyway', 'Keyway'],
                      ['hex-hole', 'Hex Hole'],
                    ] as Array<[BroachType, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...input, broachType: id })}
                      className={`px-2 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                        (input.broachType ?? 'square-hole') === id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Workpiece Hub Alloy
                </label>
                <select
                  value={input.broachWorkAlloy ?? 'mild-steel'}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      broachWorkAlloy: e.target.value as BroachWorkpieceAlloy,
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  {Object.entries(BROACH_WORKPIECE_SPECS).map(([id, spec]) => (
                    <option key={id} value={id}>
                      {spec.label}
                    </option>
                  ))}
                </select>
              </div>

              {(input.broachType ?? 'square-hole') !== 'keyway' ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Flat Size A/F ({unit})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.015625 : 0.5}
                        value={input.broachFlatSize ?? (unit === 'in' ? 0.5 : 12.7)}
                        onChange={(e) =>
                          setNum('broachFlatSize', e.target.value, unit === 'in' ? 0.12 : 3.0)
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Pilot Override ({unit})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.01 : 0.1}
                        min={0}
                        placeholder="0 = Auto"
                        value={input.broachPilotOverride ?? 0}
                        onChange={(e) =>
                          setNum('broachPilotOverride', e.target.value, 0)
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Pilot Drill Standard
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ['commercial-relieved', 'Commercial (~1.03×)'],
                          ['precision-full-flat', 'Precision Full-Flat'],
                        ] as Array<[SquarePilotMode, string]>
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() =>
                            onChange({
                              ...input,
                              squarePilotMode: mode,
                              broachPilotOverride: 0,
                            })
                          }
                          className={`px-2 py-1.5 text-[11px] font-medium rounded border cursor-pointer ${
                            (input.squarePilotMode ?? 'commercial-relieved') === mode
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Commercial +3% pilot clears flat walls cleanly without binding; precision leaves sharp full flat walls.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Hub Bore Ø ({unit})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.03125 : 0.5}
                        value={input.broachBoreDia ?? (unit === 'in' ? 1.0 : 25.4)}
                        onChange={(e) =>
                          setNum('broachBoreDia', e.target.value, unit === 'in' ? 0.2 : 5.0)
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const boreMm =
                          (input.broachBoreDia ?? (unit === 'in' ? 1.0 : 25.4)) *
                          (unit === 'in' ? 25.4 : 1);
                        const din = getRecommendedDinKeywayForBore(boreMm);
                        const s = unit === 'in' ? 1 / 25.4 : 1;
                        onChange({
                          ...input,
                          broachKeyWidth: Number((din.widthMm * s).toFixed(unit === 'in' ? 3 : 2)),
                          broachKeyDepth: Number((din.depthMm * s).toFixed(unit === 'in' ? 3 : 2)),
                        });
                      }}
                      className="px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Auto DIN Key
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Key Width b ({unit})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.015625 : 0.5}
                        value={input.broachKeyWidth ?? (unit === 'in' ? 0.25 : 6.0)}
                        onChange={(e) =>
                          setNum('broachKeyWidth', e.target.value, unit === 'in' ? 0.08 : 2.0)
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Key Depth t₂ ({unit})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.01 : 0.1}
                        value={input.broachKeyDepth ?? (unit === 'in' ? 0.125 : 2.8)}
                        onChange={(e) =>
                          setNum('broachKeyDepth', e.target.value, unit === 'in' ? 0.03 : 0.8)
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Boss Cut Length ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.05 : 1}
                    value={input.broachBossLength ?? (unit === 'in' ? 1.0 : 25.0)}
                    onChange={(e) =>
                      setNum('broachBossLength', e.target.value, unit === 'in' ? 0.16 : 4.0)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Hub Outer OD ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.05 : 1}
                    value={input.broachHubOD ?? (unit === 'in' ? 1.75 : 42.0)}
                    onChange={(e) =>
                      setNum('broachHubOD', e.target.value, unit === 'in' ? 0.4 : 10.0)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div className="col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-medium text-slate-600">
                      Shim Step Thickness ({unit})
                    </label>
                    <div className="flex gap-1">
                      {(unit === 'in' ? [0.02, 0.04, 0.062] : [0.5, 1.0, 1.5]).map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => onChange({ ...input, broachShimThickness: val })}
                          className={`px-1.5 py-0.5 text-[10px] font-mono rounded border cursor-pointer ${
                            Math.abs((input.broachShimThickness ?? 1.0) - val) < 0.005
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.broachShimThickness ?? (unit === 'in' ? 0.04 : 1.0)}
                    onChange={(e) =>
                      setNum('broachShimThickness', e.target.value, unit === 'in' ? 0.01 : 0.25)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Tooth Pitch ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.02 : 0.5}
                    value={input.broachToothPitch ?? (unit === 'in' ? 0.25 : 6.5)}
                    onChange={(e) =>
                      setNum('broachToothPitch', e.target.value, unit === 'in' ? 0.1 : 2.5)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Rise / Tooth ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.0005 : 0.01}
                    value={input.broachRisePerTooth ?? (unit === 'in' ? 0.002 : 0.05)}
                    onChange={(e) =>
                      setNum('broachRisePerTooth', e.target.value, unit === 'in' ? 0.0005 : 0.015)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
              </div>
            </div>
          )}

          {input.toolId === 'shrinker-stretcher-jaws' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Shrinker / Stretcher Jaw Geometry
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jaw Action
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['shrink', 'Shrinker'],
                      ['stretch', 'Stretcher'],
                      ['paired-set', 'Paired Set'],
                    ] as Array<[JawToolAction, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...input, jawAction: id })}
                      className={`px-2 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                        input.jawAction === id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Working Face Profile
                </label>
                <select
                  value={input.faceStyle}
                  onChange={(e) =>
                    onChange({ ...input, faceStyle: e.target.value as JawFaceStyle })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="serrated-steel">Cross-Hatched / Serrated Steel</option>
                  <option value="smooth-radius">Smooth Radius Non-Marring (Alu)</option>
                  <option value="polyurethane-95a">95A Polyurethane Insert Pad</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Housing Block Material
                </label>
                <select
                  value={input.housingMaterialId}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      housingMaterialId: e.target.value as ToolMakingInput['housingMaterialId'],
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="chromoly-4140">4140 Chromoly (Tough Shock Body)</option>
                  <option value="o1-tool-steel">O1 Oil-Hardening Tool Steel</option>
                  <option value="d2-tool-steel">D2 Air-Hardening Tool Steel</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Ramp Angle (°)
                  </label>
                  <input
                    type="number"
                    step={1}
                    min={18}
                    max={38}
                    value={input.wedgeRampAngleDeg}
                    onChange={(e) => setNum('wedgeRampAngleDeg', e.target.value, 18)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Press Stroke ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.2}
                    value={input.verticalStroke}
                    onChange={(e) => setNum('verticalStroke', e.target.value, unit === 'in' ? 0.02 : 0.5)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Parting Gap ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.partingGap}
                    onChange={(e) => setNum('partingGap', e.target.value, unit === 'in' ? 0.01 : 0.25)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Spring Bore Ø ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.25}
                    value={input.springPocketDia}
                    onChange={(e) => setNum('springPocketDia', e.target.value, unit === 'in' ? 0.1 : 3)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                {input.faceStyle === 'serrated-steel' && (
                  <>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Tooth Pitch ({unit})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.005 : 0.1}
                        value={input.serrationPitch}
                        onChange={(e) =>
                          setNum('serrationPitch', e.target.value, unit === 'in' ? 0.02 : 0.6)
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Tooth Depth ({unit})
                      </label>
                      <input
                        type="number"
                        step={unit === 'in' ? 0.002 : 0.05}
                        value={input.serrationDepth}
                        onChange={(e) =>
                          setNum('serrationDepth', e.target.value, unit === 'in' ? 0.005 : 0.15)
                        }
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {input.toolId === 'joggling-dies' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Joggling Die Step Geometry
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Joggle Die Style
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['straight-lap', 'Straight Lap Step'],
                      ['curved-flange-walk', 'Curved Flange Walk'],
                    ] as Array<[JoggleDieStyle, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...input, joggleStyle: id })}
                      className={`px-2 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                        input.joggleStyle === id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Step Offset Depth ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.joggleOffsetDepth}
                    onChange={(e) =>
                      setNum('joggleOffsetDepth', e.target.value, unit === 'in' ? 0.02 : 0.5)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Ramp Run ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.25}
                    value={input.joggleRampLength}
                    onChange={(e) =>
                      setNum('joggleRampLength', e.target.value, unit === 'in' ? 0.08 : 2.0)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Lap Shelf Width ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.02 : 0.5}
                    value={input.joggleLapWidth}
                    onChange={(e) =>
                      setNum('joggleLapWidth', e.target.value, unit === 'in' ? 0.25 : 6.0)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Step Corner R ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.joggleEdgeRadius}
                    onChange={(e) =>
                      setNum('joggleEdgeRadius', e.target.value, unit === 'in' ? 0.015 : 0.4)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
              </div>
            </div>
          )}

          {input.toolId === 'bead-forming-dies' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Bead Forming Die Geometry
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Bead Swage Profile
                </label>
                <select
                  value={input.beadProfileType}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      beadProfileType: e.target.value as BeadDieProfileType,
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="round-rib">Semi-Round Stiffening Rib</option>
                  <option value="flat-top-hat">Trapezoidal Flat-Top Channel</option>
                  <option value="edge-flute">Tapered Edge Flute / Louver</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Male Bead Width ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.02 : 0.5}
                    value={input.beadWidth}
                    onChange={(e) =>
                      setNum('beadWidth', e.target.value, unit === 'in' ? 0.15 : 4.0)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Draw Depth ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.2}
                    value={input.beadDepth}
                    onChange={(e) =>
                      setNum('beadDepth', e.target.value, unit === 'in' ? 0.04 : 1.0)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Shoulder Radius ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.beadCornerRadius}
                    onChange={(e) =>
                      setNum('beadCornerRadius', e.target.value, unit === 'in' ? 0.02 : 0.5)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Walk Lead Crown ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.01 : 0.2}
                    value={input.beadLeadCrownRadius}
                    onChange={(e) =>
                      setNum('beadLeadCrownRadius', e.target.value, unit === 'in' ? 0.02 : 0.5)
                    }
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
              </div>
            </div>
          )}

          {input.toolId === 'sheet-metal-folder' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Sheet Metal Folder Parameters
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Clamp Beam Architecture
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['box-and-pan', 'Box & Pan Fingers'],
                      ['straight-leaf', 'Full Straight Leaf'],
                    ] as Array<[SheetFolderStyle, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...input, folderStyle: id })}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded border cursor-pointer ${
                        (input.folderStyle ?? 'box-and-pan') === id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Rigidity Bracing Truss
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['angle-iron-truss', 'Angle-Iron Triangle'],
                      ['tension-rod', 'Tension Rod Only'],
                    ] as Array<[SheetFolderBraceType, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...input, folderBraceType: id })}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded border cursor-pointer ${
                        (input.folderBraceType ?? 'angle-iron-truss') === id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Target Sheet Alloy
                </label>
                <select
                  value={input.folderMaterialAlloy ?? 'mild-steel'}
                  onChange={(e) =>
                    onChange({ ...input, folderMaterialAlloy: e.target.value as SheetFolderAlloy })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="mild-steel">CR4 / 1018 Mild Steel (400 MPa)</option>
                  <option value="aluminum-5052">5052-H32 Aluminum (215 MPa)</option>
                  <option value="stainless-304">304 Stainless Steel (585 MPa)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Bend Width ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 1 : 25}
                    value={input.folderBendWidth ?? (unit === 'in' ? 24 : 610)}
                    onChange={(e) => setNum('folderBendWidth', e.target.value, unit === 'in' ? 10 : 250)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Max Sheet T ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.005 : 0.1}
                    value={input.folderMaxThickness ?? (unit === 'in' ? 0.063 : 1.6)}
                    onChange={(e) => setNum('folderMaxThickness', e.target.value, unit === 'in' ? 0.024 : 0.6)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Angle Leg ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.25 : 5}
                    value={input.folderBeamAngleSize ?? (unit === 'in' ? 2.5 : 65)}
                    onChange={(e) => setNum('folderBeamAngleSize', e.target.value, unit === 'in' ? 1.5 : 40)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Truss Depth ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.25 : 5}
                    value={input.folderTrussDepth ?? (unit === 'in' ? 2.5 : 65)}
                    onChange={(e) => setNum('folderTrussDepth', e.target.value, unit === 'in' ? 1.0 : 25)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Hinge Pin Ø ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.0625 : 1}
                    value={input.folderHingePinDia ?? (unit === 'in' ? 0.625 : 16)}
                    onChange={(e) => setNum('folderHingePinDia', e.target.value, unit === 'in' ? 0.45 : 12)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Handle Arm ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 1 : 25}
                    value={input.folderHandleLength ?? (unit === 'in' ? 20 : 500)}
                    onChange={(e) => setNum('folderHandleLength', e.target.value, unit === 'in' ? 12 : 300)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                {(input.folderBraceType ?? 'angle-iron-truss') === 'angle-iron-truss' && (
                  <div className="col-span-2">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Brace Angle-Iron Leg ({unit})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.125 : 5}
                      value={input.folderBraceAngleSize ?? (unit === 'in' ? 1.575 : 40)}
                      onChange={(e) => setNum('folderBraceAngleSize', e.target.value, unit === 'in' ? 1.0 : 25)}
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                  </div>
                )}
                {(input.folderStyle ?? 'box-and-pan') === 'box-and-pan' && (
                  <div className="col-span-2 pt-1 border-t border-slate-100">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Min Finger Width ({unit})
                    </label>
                    <input
                      type="number"
                      step={unit === 'in' ? 0.125 : 5}
                      value={input.folderMinFingerWidth ?? (unit === 'in' ? 1.57 : 40)}
                      onChange={(e) => setNum('folderMinFingerWidth', e.target.value, unit === 'in' ? 1.0 : 25)}
                      className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                    />
                    <p className="mt-1 text-[10px] text-slate-500">
                      ≥ 40 mm (1.57&quot;) avoids single-bolt twist &amp; preserves edge margin; ≥ 55 mm allows twin M10 bolts.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {input.toolId === 'ring-roller' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                3-Roll Ring Roller Geometry
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Roll Profile Mode
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['flat-bar-rod', 'Flat/Rod'],
                      ['square-tube', 'Sq Tube'],
                      ['round-tube', 'Round Tube'],
                    ] as Array<[RingRollerProfileMode, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...input, rollerProfileMode: id })}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded border cursor-pointer ${
                        (input.rollerProfileMode ?? 'flat-bar-rod') === id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lower Roll Coupling Drive
                </label>
                <select
                  value={input.rollerDriveType ?? 'chain-coupled'}
                  onChange={(e) =>
                    onChange({ ...input, rollerDriveType: e.target.value as RingRollerDriveType })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="chain-coupled">#40 Roller Chain + Twin 15T Sprockets</option>
                  <option value="gear-coupled">Mod-3 Spur Gears + Idler Pinion</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Lower Span ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.25 : 5}
                    value={input.rollerLowerSpan ?? (unit === 'in' ? 7.87 : 200)}
                    onChange={(e) => setNum('rollerLowerSpan', e.target.value, unit === 'in' ? 4.8 : 120)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Roll OD ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.125 : 2}
                    value={input.rollerRollOD ?? (unit === 'in' ? 2.75 : 70)}
                    onChange={(e) => setNum('rollerRollOD', e.target.value, unit === 'in' ? 1.8 : 45)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Shaft Ø ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.0625 : 1}
                    value={input.rollerShaftDia ?? (unit === 'in' ? 1.0 : 25)}
                    onChange={(e) => setNum('rollerShaftDia', e.target.value, unit === 'in' ? 0.625 : 16)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Acme Screw Ø ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.0625 : 1}
                    value={input.rollerScrewDia ?? (unit === 'in' ? 0.787 : 20)}
                    onChange={(e) => setNum('rollerScrewDia', e.target.value, unit === 'in' ? 0.55 : 14)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Stock Width / OD ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.1 : 2}
                    value={input.rollerWorkWidth ?? (unit === 'in' ? 1.57 : 40)}
                    onChange={(e) => setNum('rollerWorkWidth', e.target.value, unit === 'in' ? 0.4 : 10)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Stock Thick / Wall ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.03 : 0.5}
                    value={input.rollerWorkThickness ?? (unit === 'in' ? 0.236 : 6)}
                    onChange={(e) => setNum('rollerWorkThickness', e.target.value, unit === 'in' ? 0.048 : 1.2)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
              </div>
            </div>
          )}

          {input.toolId === 'english-wheel' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                English Wheel Frame &amp; Anvils
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  C-Frame Mount Type
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['benchtop-rhs', 'Benchtop C-Frame'],
                      ['floor-cframe', 'Floor Pedestal'],
                    ] as Array<[EnglishWheelFrameType, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...input, wheelFrameType: id })}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded border cursor-pointer ${
                        (input.wheelFrameType ?? 'benchtop-rhs') === id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Throat Depth ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 1 : 25}
                    value={input.wheelThroatDepth ?? (unit === 'in' ? 23.6 : 600)}
                    onChange={(e) => setNum('wheelThroatDepth', e.target.value, unit === 'in' ? 12 : 300)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Throat Height ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 1 : 20}
                    value={input.wheelThroatHeight ?? (unit === 'in' ? 18.9 : 480)}
                    onChange={(e) => setNum('wheelThroatHeight', e.target.value, unit === 'in' ? 11 : 280)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    RHS Spine Depth ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.25 : 5}
                    value={input.wheelSpineSize ?? (unit === 'in' ? 3.94 : 100)}
                    onChange={(e) => setNum('wheelSpineSize', e.target.value, unit === 'in' ? 2.5 : 65)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    RHS Wall ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.02 : 0.5}
                    value={input.wheelSpineWall ?? (unit === 'in' ? 0.197 : 5)}
                    onChange={(e) => setNum('wheelSpineWall', e.target.value, unit === 'in' ? 0.12 : 3)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Upper Wheel Ø ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.25 : 5}
                    value={input.wheelUpperDia ?? (unit === 'in' ? 7.09 : 180)}
                    onChange={(e) => setNum('wheelUpperDia', e.target.value, unit === 'in' ? 4.75 : 120)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Face Width ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.125 : 2}
                    value={input.wheelWidth ?? (unit === 'in' ? 1.97 : 50)}
                    onChange={(e) => setNum('wheelWidth', e.target.value, unit === 'in' ? 1.4 : 35)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Planish Clamp Load (kN)
                  </label>
                  <input
                    type="number"
                    step={0.5}
                    min={1.5}
                    max={10}
                    value={input.wheelClampLoadKN ?? 4.0}
                    onChange={(e) => setNum('wheelClampLoadKN', e.target.value, 1.5)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
              </div>

              {/* Modular Features & Auxiliary Wheel Tooling Selector */}
              {(() => {
                const selectedOpts = new Set<EnglishWheelOptionId>(input.wheelOptions ?? []);
                const toggleOpt = (optId: EnglishWheelOptionId) => {
                  const next = new Set(selectedOpts);
                  if (next.has(optId)) {
                    next.delete(optId);
                  } else {
                    next.add(optId);
                  }
                  const nextList = Array.from(next);
                  const optDef = ENGLISH_WHEEL_OPTIONS_CATALOG.find((o) => o.id === optId);
                  const nextStation =
                    !selectedOpts.has(optId) && optDef?.previewStation
                      ? optDef.previewStation
                      : input.wheelActiveStation ?? 'standard-crown';
                  onChange({
                    ...input,
                    wheelOptions: nextList,
                    wheelActiveStation: nextStation,
                    wheelYokeIndexed90: next.has('rotatable-yokes-90')
                      ? input.wheelYokeIndexed90
                      : false,
                  });
                };

                const availableStations: Array<{ id: EnglishWheelActiveStation; label: string }> = [
                  { id: 'standard-crown', label: 'Standard Crown' },
                  ...(selectedOpts.has('urethane-soft-anvil')
                    ? [{ id: 'urethane-soft' as const, label: 'Urethane Soft' }]
                    : []),
                  ...(selectedOpts.has('tipping-flange-set')
                    ? [{ id: 'tipping-flange' as const, label: 'Edge Tipping' }]
                    : []),
                  ...(selectedOpts.has('step-joggle-dies')
                    ? [{ id: 'step-joggle' as const, label: 'Step Joggle' }]
                    : []),
                  ...(selectedOpts.has('bead-swage-dies')
                    ? [{ id: 'bead-swage' as const, label: 'Bead / Swage' }]
                    : []),
                  ...(selectedOpts.has('narrow-reverse-set')
                    ? [{ id: 'narrow-reverse' as const, label: 'Narrow Reverse' }]
                    : []),
                ];

                const groups: Array<{
                  id: 'frame' | 'edge' | 'bead' | 'shaping';
                  title: string;
                }> = [
                  { id: 'frame', title: 'Frame & Drive Upgrades' },
                  { id: 'edge', title: 'Edge, Flange & Joggle Wheels' },
                  { id: 'bead', title: 'Beads & Body Lines' },
                  { id: 'shaping', title: 'Specialty Shaping & Planishing' },
                ];

                return (
                  <div className="pt-3 border-t border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Modular Build &amp; Wheel Kits ({selectedOpts.size}/{ENGLISH_WHEEL_OPTIONS_CATALOG.length})
                      </span>
                    </div>

                    {/* Quick Build Tier Presets */}
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...input,
                            wheelOptions: [],
                            wheelActiveStation: 'standard-crown',
                            wheelYokeIndexed90: false,
                          })
                        }
                        className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                          selectedOpts.size === 0
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        Basic
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...input,
                            wheelOptions: [...ENGLISH_WHEEL_BODYWORK_OPTIONS],
                            wheelActiveStation: 'tipping-flange',
                          })
                        }
                        className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                          selectedOpts.size === ENGLISH_WHEEL_BODYWORK_OPTIONS.length &&
                          ENGLISH_WHEEL_BODYWORK_OPTIONS.every((id) => selectedOpts.has(id))
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        Bodywork
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...input,
                            wheelOptions: [...ENGLISH_WHEEL_ALL_OPTIONS],
                            wheelActiveStation:
                              input.wheelActiveStation && input.wheelActiveStation !== 'standard-crown'
                                ? input.wheelActiveStation
                                : 'bead-swage',
                          })
                        }
                        className={`px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                          selectedOpts.size === ENGLISH_WHEEL_ALL_OPTIONS.length
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        All Options
                      </button>
                    </div>

                    {/* Mounted Station Preview & 90° Yoke Toggle */}
                    {(availableStations.length > 1 || selectedOpts.has('rotatable-yokes-90')) && (
                      <div className="bg-slate-50 border border-slate-200 rounded-md p-2 space-y-2">
                        {availableStations.length > 1 && (
                          <div>
                            <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                              3D / 2D Mounted Wheel Station
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {availableStations.map((st) => {
                                const active =
                                  (result.englishWheelSummary?.activeStation ?? 'standard-crown') ===
                                  st.id;
                                return (
                                  <button
                                    key={st.id}
                                    type="button"
                                    onClick={() =>
                                      onChange({ ...input, wheelActiveStation: st.id })
                                    }
                                    className={`px-2 py-0.5 text-[10px] font-medium rounded border cursor-pointer ${
                                      active
                                        ? 'bg-blue-600 text-white border-blue-600'
                                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                    }`}
                                  >
                                    {st.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {selectedOpts.has('rotatable-yokes-90') && (
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200">
                            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                              Yoke Orientation
                            </span>
                            <div className="inline-flex rounded border border-slate-300 bg-white p-0.5">
                              <button
                                type="button"
                                onClick={() => onChange({ ...input, wheelYokeIndexed90: false })}
                                className={`px-2 py-0.5 text-[10px] font-semibold rounded cursor-pointer ${
                                  !input.wheelYokeIndexed90
                                    ? 'bg-slate-900 text-white'
                                    : 'text-slate-600'
                                }`}
                              >
                                0° Inline
                              </button>
                              <button
                                type="button"
                                onClick={() => onChange({ ...input, wheelYokeIndexed90: true })}
                                className={`px-2 py-0.5 text-[10px] font-semibold rounded cursor-pointer ${
                                  input.wheelYokeIndexed90
                                    ? 'bg-blue-600 text-white'
                                    : 'text-slate-600'
                                }`}
                              >
                                90° Sideways
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Individual Checkboxes Grouped by Function */}
                    <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                      {groups.map((grp) => (
                        <div key={grp.id} className="space-y-1">
                          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                            {grp.title}
                          </div>
                          {ENGLISH_WHEEL_OPTIONS_CATALOG.filter((o) => o.group === grp.id).map(
                            (opt) => {
                              const checked = selectedOpts.has(opt.id);
                              return (
                                <label
                                  key={opt.id}
                                  className={`flex items-start gap-2 p-1.5 rounded border text-left cursor-pointer transition-colors ${
                                    checked
                                      ? 'bg-blue-50/70 border-blue-200'
                                      : 'bg-white border-slate-200 hover:bg-slate-50'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleOpt(opt.id)}
                                    className="mt-0.5 accent-blue-600 cursor-pointer shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="text-[11px] font-semibold text-slate-900 leading-tight">
                                        {opt.shortLabel}
                                      </span>
                                      <span className="text-[10px] font-mono text-slate-500 shrink-0">
                                        +{convertMassFromKg(opt.massKg, unit).toFixed(1)} {massUnitLabel(unit)}
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-slate-500 leading-snug mt-0.5">
                                      {opt.description}
                                    </div>
                                  </div>
                                </label>
                              );
                            }
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {input.toolId === 'tube-notcher' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Hole-Saw Tube Notcher Setup
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tube V-Clamp Mechanism (Shop Fab)
                </label>
                <select
                  value={input.notcherClampStyle ?? 'swing-bridge-vblock'}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      notcherClampStyle: e.target.value as TubeNotcherClampStyle,
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="swing-bridge-vblock">Swing-Pin V-Bridge + V-Shoe (Drop-In, 4-Line Lock)</option>
                  <option value="twin-ubolt-cradle">Twin M10 U-Bolt + Angle V-Trough (No-Weld, Drill Only)</option>
                  <option value="dual-screw-yoke">Dual-Stud Heavy Box Yoke + V-Shoe (High Torque)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Spindle Bearing Architecture
                </label>
                <select
                  value={input.notcherBearingType ?? 'sealed-6204-pair'}
                  onChange={(e) =>
                    onChange({
                      ...input,
                      notcherBearingType: e.target.value as TubeNotcherBearingType,
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                >
                  <option value="sealed-6204-pair">Twin 6204-2RS Sealed Ball Bearings (20mm)</option>
                  <option value="twin-needle-ball">Drawn-Cup Needle Bearings + Thrust Washers</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-slate-600">
                    Horizontal Swivel Angle (0°–90°)
                  </label>
                  <input
                    type="number"
                    step={1}
                    min={0}
                    max={90}
                    value={input.notcherAngleDeg ?? 45}
                    onChange={(e) => {
                      const p = parseFloat(e.target.value);
                      if (Number.isFinite(p)) {
                        onChange({ ...input, notcherAngleDeg: Math.max(0, Math.min(90, p)) });
                      }
                    }}
                    className="w-16 px-2 py-0.5 text-xs font-mono tabular-nums text-right border border-slate-300 rounded"
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={1}
                  value={input.notcherAngleDeg ?? 45}
                  onChange={(e) =>
                    onChange({ ...input, notcherAngleDeg: Number(e.target.value) })
                  }
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>0° Axial</span>
                  <span>45° Miter</span>
                  <span>90° Tee</span>
                </div>
              </div>

              <div className="pt-1 border-t border-slate-100 space-y-2">
                <label className="block text-xs font-medium text-slate-700">
                  Compound Pipe Tilt Cradle (from Horizontal)
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChange({ ...input, notcherCompoundEnabled: false })}
                    className={`px-2 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                      !input.notcherCompoundEnabled
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Single-Axis (0° Level)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...input,
                        notcherCompoundEnabled: true,
                        notcherCompoundAngleDeg: input.notcherCompoundAngleDeg ?? 30,
                      })
                    }
                    className={`px-2 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                      input.notcherCompoundEnabled
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Compound Tilt (0–90°)
                  </button>
                </div>

                {input.notcherCompoundEnabled && (
                  <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-medium text-slate-700">
                        Pipe Clamp Pitch (° from Horiz)
                      </label>
                      <input
                        type="number"
                        step={1}
                        min={0}
                        max={90}
                        value={input.notcherCompoundAngleDeg ?? 30}
                        onChange={(e) => {
                          const p = parseFloat(e.target.value);
                          if (Number.isFinite(p)) {
                            onChange({
                              ...input,
                              notcherCompoundAngleDeg: Math.max(0, Math.min(90, p)),
                            });
                          }
                        }}
                        className="w-16 px-2 py-0.5 text-xs font-mono tabular-nums text-right bg-white border border-slate-300 rounded"
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      step={1}
                      value={input.notcherCompoundAngleDeg ?? 30}
                      onChange={(e) =>
                        onChange({
                          ...input,
                          notcherCompoundAngleDeg: Number(e.target.value),
                        })
                      }
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] font-mono text-slate-500">
                      <span>0° Horiz</span>
                      <span>45° Pitch</span>
                      <span>90° Plumb</span>
                    </div>
                    {result.tubeNotcherSummary && (
                      <div className="text-[11px] font-mono tabular-nums text-blue-700 bg-blue-50 border border-blue-200 rounded px-2 py-1">
                        True 3D Cut Angle: {result.tubeNotcherSummary.effectiveCompoundAngleDeg}°
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Max Tube OD ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.125 : 2}
                    value={input.notcherMaxTubeOD ?? (unit === 'in' ? 2.0 : 50.8)}
                    onChange={(e) => setNum('notcherMaxTubeOD', e.target.value, unit === 'in' ? 1.0 : 25)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Spindle Ø ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.0625 : 0.5}
                    value={input.notcherSpindleDia ?? (unit === 'in' ? 0.75 : 19.05)}
                    onChange={(e) => setNum('notcherSpindleDia', e.target.value, unit === 'in' ? 0.6 : 15)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Vertical Wall Offset ({unit})
                  </label>
                  <input
                    type="number"
                    step={unit === 'in' ? 0.125 : 2}
                    value={input.notcherWallOffset ?? (unit === 'in' ? 1.0 : 25)}
                    onChange={(e) => setNum('notcherWallOffset', e.target.value, 0)}
                    className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Extended Metalworking Machines & Shop Tools */}
          {isExtendedToolId(input.toolId) && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Machine Parameters &amp; Presets
                </h2>
                <span className="text-[10px] font-mono uppercase text-blue-600">
                  {unit === 'in' ? 'Imperial (in)' : 'Metric (mm)'}
                </span>
              </div>
              <ExtendedToolParametersPanel
                toolId={input.toolId}
                input={input}
                unit={unit}
                onChange={onChange}
              />
            </div>
          )}
        </aside>

        {/* Right Engineering Viewport & Manufacturing Schedule */}
        <section className="lg:col-span-8 xl:col-span-9 space-y-4">
          {/* 4-Tile Engineering KPI Strip */}
          {result.extendedSummary ? (
            <ExtendedToolKpiRow summary={result.extendedSummary} />
          ) : input.toolId === 't-slot-clamps' && result.tslotSummary ? (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Machined T-Nut Fit
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                  {result.tslotSummary.tnutNeckWidth.toFixed(dec)} × {result.tslotSummary.tnutWingWidth.toFixed(dec)} {unit}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.tslotSummary.studThreadLabel} · Total H {result.tslotSummary.tnutTotalHeight.toFixed(dec)} {unit}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Horizontal Edge Bite
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.tslotSummary.horizontalEdgeBiteKN} kN
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  Stud {result.tslotSummary.studAxialTensionKN} kN · {result.tslotSummary.leverageRatio}× ratio
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Downward Pull-Down
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.tslotSummary.verticalPulldownForceKN} kN
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.tslotSummary.downwardToeAngleDeg}° toe cant · Heel {result.tslotSummary.recommendedStepHeelHeight.toFixed(smallDec)} {unit}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Safe Cut Resistance
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.tslotSummary.safeCuttingResistanceKN} kN
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  FOS {result.tslotSummary.safetyFactorVsCut}× vs rough cut · {result.heatTreatJaw.targetHrc}
                </div>
              </div>
            </div>
          ) : input.toolId === 'broaching-guide' && result.broachSummary ? (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  {result.broachSummary.broachType === 'keyway'
                    ? 'Hub Bore / Slotted Guide'
                    : 'Recommended Pilot Drill'}
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                  {result.broachSummary.broachType === 'keyway'
                    ? `Ø${result.broachSummary.recommendedPilotDia.toFixed(dec)} ${unit}`
                    : result.broachSummary.nearestMetricDrill}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.broachSummary.broachType === 'keyway'
                    ? result.broachSummary.bushingSizeLabel
                    : `${result.broachSummary.nearestFractionalDrill} · Target Ø${result.broachSummary.recommendedPilotDia.toFixed(dec)} ${unit}`}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  {result.broachSummary.broachType === 'keyway'
                    ? 'Caliper Bore-to-Roof M'
                    : 'Corner Diagonal & Cut'}
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.broachSummary.broachType === 'keyway'
                    ? `${result.broachSummary.caliperBoreToKeyRoof.toFixed(dec)} ${unit}`
                    : `${result.broachSummary.diagonalSize.toFixed(dec)} ${unit}`}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.broachSummary.broachType === 'keyway'
                    ? `Sagitta ${result.broachSummary.chordSagittaDrop.toFixed(dec)} ${unit} · Wall ${result.broachSummary.minHubWallAtCorner.toFixed(dec)} ${unit}`
                    : `Cut ${result.broachSummary.cornerCutDepth.toFixed(dec)} ${unit}/corner · Chamfer Ø${result.broachSummary.leadChamferDia.toFixed(smallDec)}`}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Shim Passes &amp; Stack
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.broachSummary.totalPasses} Pass{result.broachSummary.totalPasses === 1 ? '' : 'es'}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  Max stack: {result.broachSummary.passes[result.broachSummary.passes.length - 1]?.shimStackLabel ?? '0'} · {result.broachSummary.activeTeethEngaged} teeth
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Peak Arbor Press Force
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.broachSummary.peakArborForceKN} kN
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.broachSummary.peakArborForceTons} US Tons · {BROACH_WORKPIECE_SPECS[input.broachWorkAlloy ?? 'mild-steel'].label.split(' ')[0]}
                </div>
              </div>
            </div>
          ) : input.toolId === 'sheet-metal-folder' && result.sheetFolderSummary ? (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Folder Span &amp; Gauge
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                  {result.sheetFolderSummary.bendWidth} × {result.sheetFolderSummary.maxSheetThickness} {unit}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.sheetFolderSummary.materialLabel}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Under-Leaf Truss Bow
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.sheetFolderSummary.leafCenterDeflection} {unit}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  vs {result.sheetFolderSummary.untrussedDeflection} {unit} untrussed ({result.wedgeSlopeRatio}× stiffer)
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Clamping Fingers &amp; Setback
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.sheetFolderSummary.fingerCount} {result.sheetFolderSummary.folderStyle === 'box-and-pan' ? 'Fingers' : 'Full Bar'}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  Setback {result.sheetFolderSummary.setbackOffset} {unit} · Return {result.sheetFolderSummary.maxBoxReturnDepth} {unit}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Bend Load &amp; Handle Pull
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.sheetFolderSummary.estimatedBendForceKN} kN
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.sheetFolderSummary.handlePullForceN} N/arm · Hinge FOS {result.sheetFolderSummary.hingePinShearSafety}×
                </div>
              </div>
            </div>
          ) : input.toolId === 'ring-roller' && result.ringRollerSummary ? (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Min Achievable Ring OD
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                  Ø{result.ringRollerSummary.minAchievableRingDia} {unit}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.ringRollerSummary.recommendedPasses} incremental passes · Travel {result.ringRollerSummary.pinchTravelRequired} {unit}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Pinch Force &amp; Crank
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.ringRollerSummary.pinchForceKN} kN
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  Crank torque {result.ringRollerSummary.crankTorqueNm} Nm · Span {result.ringRollerSummary.lowerRollSpan} {unit}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  4140 Shaft Safety
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  FOS {result.ringRollerSummary.shaftBendingSafety}×
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  Ø{result.ringRollerSummary.shaftDia} {unit} shaft · Ø{result.ringRollerSummary.rollOD} {unit} rolls
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Flange Bearings &amp; Mass
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.ringRollerSummary.bearingSpec.split(' ')[0]} (×6)
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  Net {convertMassFromKg(result.totalFinishedMassKg, unit).toFixed(1)} {massUnitLabel(unit)} · Cheek {result.ringRollerSummary.cheekPlateThickness} {unit}
                </div>
              </div>
            </div>
          ) : input.toolId === 'english-wheel' && result.englishWheelSummary ? (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  C-Frame Throat Envelope
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                  {result.englishWheelSummary.throatDepth} × {result.englishWheelSummary.throatHeight} {unit}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.englishWheelSummary.spineSectionSpec}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  C-Frame Tip Deflection
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.englishWheelSummary.frameTipDeflection} {unit}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.englishWheelSummary.deflectionRating}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Wheel &amp; Die Inventory
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.englishWheelSummary.totalWheelCount} Rollers · Ø{result.englishWheelSummary.upperWheelDia} {unit}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.englishWheelSummary.enabledOptions.length > 0
                    ? `${result.englishWheelSummary.enabledOptions.length} modular add-on(s) active`
                    : result.englishWheelSummary.anvilRadiiSetLabel}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Total Build Mass
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {convertMassFromKg(result.totalFinishedMassKg, unit).toFixed(1)} {massUnitLabel(unit)}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.englishWheelSummary.recommendedSheetMax}
                </div>
              </div>
            </div>
          ) : input.toolId === 'tube-notcher' && result.tubeNotcherSummary ? (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  True Cut &amp; Saddle Length
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                  {result.tubeNotcherSummary.effectiveCompoundAngleDeg}° · {result.tubeNotcherSummary.notchLengthAlongAxis} {unit}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.tubeNotcherSummary.cutAngleDeg}° Swivel
                  {result.tubeNotcherSummary.compoundEnabled
                    ? ` + ${result.tubeNotcherSummary.compoundAngleDeg}° Tilt`
                    : ' · Level'}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Hole-Saw RPM (Steel / Alu)
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.tubeNotcherSummary.recommendedHoleSawRpmSteel} / {result.tubeNotcherSummary.recommendedHoleSawRpmAlu} RPM
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  Bi-metal HSS @ Ø{result.tubeNotcherSummary.maxTubeOD} {unit}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  4140 Spindle &amp; Reach
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  Ø{result.tubeNotcherSummary.spindleDia} {unit}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  Overhang {result.tubeNotcherSummary.spindleOverhang} {unit} · {result.slidingFitClearance}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Spindle Bearings &amp; Mass
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {convertMassFromKg(result.totalFinishedMassKg, unit).toFixed(1)} {massUnitLabel(unit)}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.tubeNotcherSummary.bearingSpec.split('+')[0].trim()}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Shared Frame Envelope
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {input.cartridgeWidth.toFixed(smallDec)} × {input.cartridgeDepth.toFixed(smallDec)} {unit}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  Clevis Pin {result.pinFitSpec}
                </div>
              </div>

              {input.toolId === 'shrinker-stretcher-jaws' && (
                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                    Horizontal Jaw Travel
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                    {result.horizontalSlidePerStroke.toFixed(dec)} {unit} / half
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                    {input.wedgeRampAngleDeg}° ramp · {result.mechanicalAdvantage}× mech gain
                  </div>
                </div>
              )}

              {input.toolId === 'joggling-dies' && (
                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                    Step Clearance &amp; Angle
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                    {result.joggleHorizontalClearance.toFixed(dec)} {unit}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                    {result.joggleTransitionAngleDeg}° ramp · +{result.joggleArcAllowance.toFixed(dec)} {unit} draw
                  </div>
                </div>
              )}

              {input.toolId === 'bead-forming-dies' && (
                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                    Female Channel Cavity
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-600">
                    {result.beadFemaleWidth.toFixed(dec)} × {result.beadFemaleDepth.toFixed(dec)} {unit}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                    {result.beadDrawStrainPct}% draw stretch · Ø{result.beadGuidePinDia.toFixed(dec)} {unit} dowels
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Design Press Load
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.recommendedRamForceKN} kN
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  {result.recommendedRamForceTons} US Tons @ {input.targetSheetThickness.toFixed(dec)} {unit}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                  Hardness &amp; Mass
                </div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {result.heatTreatJaw.targetHrc}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                  Net {convertMassFromKg(result.totalFinishedMassKg, unit).toFixed(2)} {massUnitLabel(unit)} · Stock {convertMassFromKg(result.totalRawStockMassKg, unit).toFixed(2)} {massUnitLabel(unit)}
                </div>
              </div>
            </div>
          )}

          {/* Warnings */}
          {result.warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 space-y-1">
              {result.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* View Switcher & Direct Tool Exports */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  ['split', 'Split (3D + 2D)'],
                  ['3d', '3D Assembly'],
                  ['2d', '2D Shop Blueprint'],
                  ['ops', 'Machining Ops & BOM'],
                ] as Array<[ToolViewMode, string]>
              ).map(([modeId, label]) => (
                <button
                  key={modeId}
                  type="button"
                  onClick={() => setViewMode(modeId)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 ${
                    viewMode === modeId
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => void exportToolMakingPDF(input, result, unit)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                title="Export complete Shop Sheet & Scaled Blueprint Drawing, BOM, Machining Ops & Heat-Treat Recipe as PDF"
              >
                <Printer className="w-3.5 h-3.5 text-blue-700" />
                Blueprint &amp; Shop PDF
              </button>
              <button
                type="button"
                onClick={() => exportToolMakingBlueprintSVG(input, result, unit)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-blue-600" />
                Blueprint SVG
              </button>
              <button
                type="button"
                onClick={() => exportToolMakingDXF(input, result, unit)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                2D DXF
              </button>
              <button
                type="button"
                onClick={() => exportToolMakingAI(input, result, unit)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                title="Export 1:1 layered Adobe Illustrator (.ai) tooling pattern"
              >
                <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                2D .AI
              </button>
              <button
                type="button"
                onClick={() => exportToolMakingCadQuery(input, result, cadTolerances)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                title="Download Parametric Python (CadQuery) Script with Named ISO/DIN Tolerance & Clearance Variables"
              >
                <FileCode2 className="w-3.5 h-3.5 text-violet-600" />
                CadQuery (.py)
              </button>
              <button
                type="button"
                onClick={() => exportToolMakingOpenScad(input, result, cadTolerances)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded cursor-pointer whitespace-nowrap shrink-0"
                title="Download Parametric OpenSCAD (.scad) Script with Named ISO/DIN Tolerance & Clearance Variables"
              >
                <FileCode2 className="w-3.5 h-3.5 text-teal-600" />
                OpenSCAD (.scad)
              </button>
              <button
                type="button"
                onClick={() => exportToolMakingCSV(input, result, unit)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                BOM &amp; Ops CSV
              </button>
              {canSaveBuiltMachineToShop && (
                <button
                  type="button"
                  onClick={handleSaveBuiltMachineToShop}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded cursor-pointer whitespace-nowrap shrink-0"
                  title="Save this fabricated machine into your Shared Shop Machine Library for use in Sheet/Tube Bending"
                >
                  <Wrench className="w-3.5 h-3.5 text-amber-700" />
                  Save to Shop Library
                </button>
              )}
            </div>
          </div>

          {shopSaveNotice && (
            <div className="px-3.5 py-2 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between gap-2 text-xs text-amber-900">
              <div className="flex items-center gap-1.5 font-medium">
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{shopSaveNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setShopSaveNotice(null)}
                className="text-amber-700 hover:text-amber-950 font-medium cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* 3D Interactive CAD Assembly */}
          {(viewMode === 'split' || viewMode === '3d') && (
            <WorkspaceErrorBoundary
              resetKey={input.toolId}
              title="3D Tool Preview Error"
              onResetWorkspace={onReset}
            >
              <Jaw3DViewport input={input} result={result} unit={unit} />
            </WorkspaceErrorBoundary>
          )}

          {/* 2D Orthographic Shop Blueprint */}
          {(viewMode === 'split' || viewMode === '2d') && (
            <ToolMakingBlueprintView
              unit={unit}
              input={input}
              result={result}
              dec={dec}
              smallDec={smallDec}
            />
          )}

          {/* Parametric CAD Tolerances & SI Assumption Audit Table */}
          <div className="space-y-2.5">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="text-xs font-semibold text-slate-800 mb-2">
                Parametric CAD Script Clearances &amp; Plate Tolerances (Feeds CadQuery .py &amp; OpenSCAD .scad)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <label className="block">
                  <span className="text-[11px] text-slate-600">Plate Grade</span>
                  <select
                    value={cadTolerances.materialGrade}
                    onChange={(e) =>
                      setCadTolerances({ ...cadTolerances, materialGrade: e.target.value })
                    }
                    className="mt-0.5 w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                  >
                    <option value="EN 10025-2 S275JR">S275JR Mild Steel</option>
                    <option value="EN 10025-2 S355JR">S355JR Structural</option>
                    <option value="EN 10083 4140">4140 CrMo Alloy</option>
                    <option value="EN AW-6061-T6">6061-T6 Billet Alu</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-[11px] text-slate-600">Plate Thick (mm)</span>
                  <input
                    type="number"
                    step={1}
                    min={4}
                    max={25}
                    value={cadTolerances.plateThicknessMm}
                    onChange={(e) =>
                      setCadTolerances({
                        ...cadTolerances,
                        plateThicknessMm: Math.max(4, Number(e.target.value) || 10),
                      })
                    }
                    className="mt-0.5 w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-slate-600">Clamp Clear. (mm)</span>
                  <input
                    type="number"
                    step={0.05}
                    min={0.05}
                    max={0.6}
                    value={cadTolerances.spindleClampClearanceMm}
                    onChange={(e) =>
                      setCadTolerances({
                        ...cadTolerances,
                        spindleClampClearanceMm: Math.max(0.05, Number(e.target.value) || 0.15),
                      })
                    }
                    className="mt-0.5 w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-slate-600">Bearing Fit H7 (mm)</span>
                  <input
                    type="number"
                    step={0.005}
                    min={-0.025}
                    max={0.05}
                    value={cadTolerances.bearingFitTolMm}
                    onChange={(e) =>
                      setCadTolerances({
                        ...cadTolerances,
                        bearingFitTolMm: Number(e.target.value) || 0.015,
                      })
                    }
                    className="mt-0.5 w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-slate-600">Kerf Offset (mm)</span>
                  <input
                    type="number"
                    step={0.1}
                    min={0.0}
                    max={2.5}
                    value={cadTolerances.cuttingKerfMm}
                    onChange={(e) =>
                      setCadTolerances({
                        ...cadTolerances,
                        cuttingKerfMm: Math.max(0, Number(e.target.value) || 0.2),
                      })
                    }
                    className="mt-0.5 w-full px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                  />
                </label>
              </div>
            </div>
            <EngineeringAssumptionTable
              title="Tooling Fabrication & Parametric CAD Assumption Audit (ISO 286 / ISO 273 / ISO 9013)"
              rows={getToolingAssumptionRows(input, result, cadTolerances, tolerancesVerified)}
              verified={tolerancesVerified}
              onToggleVerified={setTolerancesVerified}
            />
          </div>

          {/* Heat Treatment + Machining BOM & Operations */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Flame className="w-4 h-4 text-amber-600" />
                Heat-Treatment &amp; Tempering Recipe
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <div>
                  <dt className="text-slate-500">Working Face Alloy</dt>
                  <dd className="font-semibold text-slate-900">{result.heatTreatJaw.alloyName}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Target Hardness</dt>
                  <dd className="font-mono font-semibold text-blue-700">{result.heatTreatJaw.targetHrc}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Austenitize</dt>
                  <dd className="font-mono text-slate-800">{result.heatTreatJaw.austenitizeC}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Quench Medium</dt>
                  <dd className="text-slate-800">{result.heatTreatJaw.quenchMedium}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500">Temper Schedule</dt>
                  <dd className="text-slate-800">{result.heatTreatJaw.temperSchedule}</dd>
                </div>
                <div className="col-span-2 text-slate-600 bg-slate-50 border border-slate-200 rounded p-2">
                  {result.heatTreatJaw.distortionNote}
                </div>
              </dl>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Hammer className="w-4 h-4 text-blue-600" />
                {result.extendedSummary
                  ? result.extendedSummary.specCardTitle
                  : input.toolId === 't-slot-clamps'
                    ? 'T-Nut Undercut Fit, Anti-Lift & Surface Check'
                    : input.toolId === 'broaching-guide'
                      ? 'Pilot Bore, Hub Wall & Tooth Engagement'
                      : input.toolId === 'sheet-metal-folder'
                        ? 'Folder Truss Rigidity, Setback & Hinge Check'
                        : input.toolId === 'ring-roller'
                          ? 'Pyramid Geometry, Shaft Safety & Drive Coupling'
                          : input.toolId === 'english-wheel'
                            ? 'C-Frame Rigidity, Jackscrew & Anvil Spec'
                            : input.toolId === 'tube-notcher'
                              ? 'Spindle Alignment, Bearings & Hole-Saw RPM'
                              : 'Fits, Clearances & Spring Check'}
              </div>
              {result.extendedSummary ? (
                <ExtendedToolSpecsPanel summary={result.extendedSummary} />
              ) : input.toolId === 't-slot-clamps' && result.tslotSummary ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500">T-Nut Neck / Wing</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {result.tslotSummary.tnutNeckWidth.toFixed(dec)} / {result.tslotSummary.tnutWingWidth.toFixed(dec)} {unit}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Slot Deck Margin</dt>
                    <dd className="font-mono font-semibold text-emerald-700">
                      -{unit === 'in' ? '0.040"' : '1.0 mm'} below table
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Tightening Torque</dt>
                    <dd className="font-mono text-slate-800">
                      {result.tslotSummary.recommendedTighteningTorqueNm} Nm ({result.tslotSummary.recommendedTighteningTorqueFtLb} ft·lb)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Min Thread Depth</dt>
                    <dd className="font-mono text-slate-800">
                      {result.tslotSummary.minThreadEngagement.toFixed(dec)} {unit} (stake bottom!)
                    </dd>
                  </div>
                  <div className="col-span-2 text-slate-600 bg-slate-50 border border-slate-200 rounded p-2 space-y-1">
                    <div>{result.tslotSummary.antiLiftCheckNote}</div>
                    <div className="text-slate-500">{result.tslotSummary.marProtectionNote}</div>
                  </div>
                </dl>
              ) : input.toolId === 'broaching-guide' && result.broachSummary ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500">Guide / Bushing</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {result.broachSummary.bushingSizeLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Lead-In Chamfer</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      Ø{result.broachSummary.leadChamferDia.toFixed(dec)} {unit} × 45°
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Min Hub Wall</dt>
                    <dd className="font-mono text-slate-800">
                      {result.broachSummary.minHubWallAtCorner.toFixed(dec)} {unit}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Teeth in Cut</dt>
                    <dd className="font-mono text-emerald-700 font-semibold">
                      {result.broachSummary.activeTeethEngaged} teeth engaged
                    </dd>
                  </div>
                  <div className="col-span-2 text-slate-600 bg-slate-50 border border-slate-200 rounded p-2">
                    {BROACH_WORKPIECE_SPECS[input.broachWorkAlloy ?? 'mild-steel'].speedNote}
                  </div>
                </dl>
              ) : input.toolId === 'sheet-metal-folder' && result.sheetFolderSummary ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500">Bed Beam Section</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {result.sheetFolderSummary.bedBeamSpec}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Leaf Beam &amp; Truss</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {result.sheetFolderSummary.leafBeamSpec}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Triangular Angle-Iron Rigidity Brace</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {result.sheetFolderSummary.braceSpec}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Upper Clamp Midspan Bow</dt>
                    <dd className="font-mono text-emerald-700 font-semibold tabular-nums">
                      {result.sheetFolderSummary.clampCenterDeflection} {unit} (vs {result.sheetFolderSummary.unbracedClampDeflection} unbraced)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Folding Leaf Midspan Bow</dt>
                    <dd className="font-mono text-emerald-700 font-semibold tabular-nums">
                      {result.sheetFolderSummary.leafCenterDeflection} {unit} (vs {result.sheetFolderSummary.untrussedDeflection} unbraced)
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Graduated Finger Widths</dt>
                    <dd className="font-mono text-slate-800">
                      {result.sheetFolderSummary.fingerLayoutLabel}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Finger Clamping &amp; Anti-Twist</dt>
                    <dd className="font-mono text-slate-700">
                      {result.sheetFolderSummary.fingerClampingNote}
                    </dd>
                  </div>
                  <div className="col-span-2 text-slate-600 bg-slate-50 border border-slate-200 rounded p-2">
                    Align both end hinge bushings on a single continuous ground rod flush with the bed edge + 0.5×T clearance; weld both central vertical braces first, then miter-fit the diagonal angle-iron legs so middle and end fold angles match identically.
                  </div>
                </dl>
              ) : input.toolId === 'ring-roller' && result.ringRollerSummary ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500">Drive Coupling</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {result.ringRollerSummary.sprocketSpec}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Flange Bearings</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {result.ringRollerSummary.bearingSpec}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">4140 Shaft Safety</dt>
                    <dd className="font-mono text-emerald-700 font-semibold">
                      FOS {result.ringRollerSummary.shaftBendingSafety}× @ {result.ringRollerSummary.pinchForceKN} kN
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Min Achievable Ring</dt>
                    <dd className="font-mono text-slate-800">
                      Ø{result.ringRollerSummary.minAchievableRingDia} {unit} ({result.ringRollerSummary.recommendedPasses} passes)
                    </dd>
                  </div>
                  <div className="col-span-2 text-slate-600 bg-slate-50 border border-slate-200 rounded p-2">
                    Make the top Acme bridge bolted &amp; removable so welded closed rings slide straight off the upper roll shaft.
                  </div>
                </dl>
              ) : input.toolId === 'english-wheel' && result.englishWheelSummary ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500">Jack &amp; Yoke System</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {result.englishWheelSummary.jackScrewSpec}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Upper Spindle &amp; Bearings</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {result.englishWheelSummary.upperBearingSpec}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Mounted Station Preview</dt>
                    <dd className="font-mono font-semibold text-blue-700">
                      {result.englishWheelSummary.activeStationLabel}
                      {result.englishWheelSummary.yokeIndexed90 ? ' · 90° Indexed' : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Base 6-Anvil Crown Set</dt>
                    <dd className="font-mono text-slate-800">
                      {result.englishWheelSummary.anvilRadiiSetLabel}
                    </dd>
                  </div>
                  {result.englishWheelSummary.enabledOptionLabels.length > 0 && (
                    <div className="col-span-2">
                      <dt className="text-slate-500 mb-1">
                        Selected Modular Options ({result.englishWheelSummary.enabledOptionLabels.length})
                      </dt>
                      <dd className="flex flex-wrap gap-1">
                        {result.englishWheelSummary.enabledOptionLabels.map((lbl) => (
                          <span
                            key={lbl}
                            className="px-1.5 py-0.5 text-[10px] font-medium bg-blue-50 text-blue-800 border border-blue-200 rounded"
                          >
                            {lbl}
                          </span>
                        ))}
                      </dd>
                    </div>
                  )}
                  <div className="col-span-2 text-slate-600 bg-slate-50 border border-slate-200 rounded p-2">
                    Mirror polish the upper wheel and lower anvils to 1200 grit; use matched side spacer sleeves when swapping narrow tipping, joggle, or bead rollers so every die centers cleanly in the yoke.
                  </div>
                </dl>
              ) : input.toolId === 'tube-notcher' && result.tubeNotcherSummary ? (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500">V-Clamp Architecture</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {result.tubeNotcherSummary.clampStyleLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Clamp Load &amp; Anti-Roll SF</dt>
                    <dd
                      className={`font-mono font-semibold ${
                        result.tubeNotcherSummary.clampSafetyFactor >= 1.8
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {result.tubeNotcherSummary.clampForceKN} kN · SF {result.tubeNotcherSummary.clampSafetyFactor}× (Clear +{result.tubeNotcherSummary.clampClearanceToSaw} {unit})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Clamp &amp; Compound Geometry</dt>
                    <dd className="font-mono font-semibold text-blue-700">
                      {result.tubeNotcherSummary.cutAngleDeg}° Swivel
                      {result.tubeNotcherSummary.compoundEnabled
                        ? ` + ${result.tubeNotcherSummary.compoundAngleDeg}° Pitch → ${result.tubeNotcherSummary.effectiveCompoundAngleDeg}° Eff.`
                        : ' (0° Level)'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Spindle &amp; Quadrants</dt>
                    <dd className="font-mono text-slate-800">
                      {result.tubeNotcherSummary.housingBlockSpec} · {result.tubeNotcherSummary.basePlateSpec}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Hole-Saw RPM (Steel)</dt>
                    <dd className="font-mono text-emerald-700 font-semibold">
                      {result.tubeNotcherSummary.recommendedHoleSawRpmSteel} RPM + cutting oil
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Hole-Saw RPM (Alu)</dt>
                    <dd className="font-mono text-slate-800">
                      {result.tubeNotcherSummary.recommendedHoleSawRpmAlu} RPM + wax/WD-40
                    </dd>
                  </div>
                  <div className="col-span-2 text-slate-600 bg-slate-50 border border-slate-200 rounded p-2">
                    <strong>Shop Clamp Fab:</strong> {result.tubeNotcherSummary.clampFabNote}
                  </div>
                </dl>
              ) : (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500">Guide / Slide Fit</dt>
                    <dd className="font-mono font-semibold text-slate-900">{result.slidingFitClearance}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Clevis Pin Bore</dt>
                    <dd className="font-mono font-semibold text-slate-900">{result.pinFitSpec}</dd>
                  </div>
                  {input.toolId === 'shrinker-stretcher-jaws' ? (
                    <>
                      <div>
                        <dt className="text-slate-500">Return Spring Size</dt>
                        <dd className="font-mono text-slate-800">
                          Wire {result.springWireDia.toFixed(dec)} × L{result.springFreeLength.toFixed(smallDec)} {unit}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Spring Bind Margin</dt>
                        <dd className="font-mono text-emerald-700 font-semibold">
                          +{result.springBindClearance.toFixed(dec)} {unit}
                        </dd>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <dt className="text-slate-500">Alignment Dowels</dt>
                        <dd className="font-mono text-slate-800">
                          Ø{result.beadGuidePinDia.toFixed(dec)} {unit} H7/g6
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Die Interchange</dt>
                        <dd className="text-emerald-700 font-semibold">
                          Drop-in shared frame cartridge
                        </dd>
                      </div>
                    </>
                  )}
                  <div className="col-span-2 text-slate-600 bg-slate-50 border border-slate-200 rounded p-2">
                    All three tool sets share identical {input.cartridgeWidth.toFixed(smallDec)} × {input.cartridgeDepth.toFixed(smallDec)} {unit} mounting tangs and Ø{input.drivePinDia.toFixed(dec)} {unit} pin centers.
                  </div>
                </dl>
              )}
            </div>
          </div>

          {/* Toolmaker ISO 286-2 Limits, Die Clearances & Forming Shaft Engineering Hub */}
          <ToolMakingEngineeringHub input={input} result={result} unit={unit} />

          {/* Pass-by-Pass Shim Thickness & Caliper Check Table (Broaching) */}
          {input.toolId === 'broaching-guide' && result.broachSummary && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Wrench className="w-4 h-4 text-blue-600" />
                  Pass-by-Pass Shim Thickness &amp; Caliper Check Schedule
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {result.broachSummary.broachType === 'keyway'
                    ? `Target Bore-to-Roof M = ${result.broachSummary.caliperBoreToKeyRoof.toFixed(dec)} ${unit}`
                    : `Target Corner Diag = ${result.broachSummary.diagonalSize.toFixed(dec)} ${unit}`}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2 px-3 font-semibold">Pass #</th>
                      <th className="py-2 px-3 font-semibold">Stage</th>
                      <th className="py-2 px-3 font-semibold text-right">Shim Added</th>
                      <th className="py-2 px-3 font-semibold text-right">Total Shim Stack</th>
                      <th className="py-2 px-3 font-semibold text-right">Cut / Pass</th>
                      <th className="py-2 px-3 font-semibold text-right">Caliper Check ({unit})</th>
                      <th className="py-2 px-3 font-semibold text-right">Est. Press Force</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {result.broachSummary.passes.map((pass) => (
                      <tr key={pass.passNumber} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-mono font-bold text-blue-700">
                          #{pass.passNumber}
                        </td>
                        <td className="py-2 px-3 font-medium text-slate-900">{pass.label}</td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700">
                          {pass.shimAdded === 0 ? '—' : `+${pass.shimAdded.toFixed(dec)} ${unit}`}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right font-semibold text-blue-700">
                          {pass.shimStackLabel}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700">
                          {pass.cutDepthThisPass.toFixed(dec)} {unit}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right font-semibold text-slate-900">
                          {pass.caliperCheckDim.toFixed(dec)}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700">
                          {pass.passForceKN} kN ({pass.passForceTons}T)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Raw Stock & Hardware BOM Table */}
          {(() => {
            const linearCuts = extractToolBom1DCuts(input, result, unit);
            const plateParts = extractToolBom2DPlates(input, result, unit);

            const handlePush1DCuts = () => {
              if (linearCuts.length === 0) return;
              const summary = pushTubeCutsToStockOptimizer(
                linearCuts.map((c) => ({
                  label: c.label,
                  lengthMm: c.lengthMm,
                  qty: c.qty,
                })),
                {
                  materialName: linearCuts[0]?.stockSection || 'RHS / Bar Stock',
                }
              );
              setBomBridgeNotice({
                kind: 'cut',
                text: `Sent ${summary.totalPieces} linear cut piece(s) to 1D Stock Cut-List Optimizer.`,
              });
            };

            const handlePush2DPlates = () => {
              if (plateParts.length === 0) return;
              let lastTotal = 0;
              for (const part of plateParts) {
                lastTotal = pushFlatPartToSheetNest(part).totalPartsCount;
              }
              setBomBridgeNotice({
                kind: 'nest',
                text: `Queued ${plateParts.length} plate blank(s) into 2D Sheet Nesting (${lastTotal} total parts).`,
              });
            };

            const handlePushQuote = () => {
              const items = buildQuoteItemsFromToolBom(result);
              const toolTitle =
                TOOL_MAKING_CATALOG.find((t) => t.id === input.toolId)?.name ?? input.toolId;
              const { addedCount } = pushQuoteItemsToEstimator(
                items,
                `Tool Making: ${toolTitle}`
              );
              setBomBridgeNotice({
                kind: 'quote',
                text: `Added ${addedCount} BOM line item(s) to Job Quote Estimator.`,
              });
            };

            return (
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Wrench className="w-4 h-4 text-blue-600" />
                    Machining Stock &amp; Hardware Bill of Materials
                    <span className="text-xs font-mono font-normal tabular-nums text-slate-500">
                      ({result.bom.length} items)
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {linearCuts.length > 0 && (
                      <button
                        type="button"
                        onClick={handlePush1DCuts}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded cursor-pointer whitespace-nowrap"
                        title="Send RHS/bar/shaft linear cuts from this BOM to the 1D Stock Cut-List Optimizer"
                      >
                        <Scissors className="w-3.5 h-3.5" />
                        Send Linear Stock → 1D Cut-List ({linearCuts.length})
                      </button>
                    )}
                    {plateParts.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={handlePush2DPlates}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded cursor-pointer whitespace-nowrap"
                          title="Send rectangular plate blanks from this BOM to 2D Sheet Nesting"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          Send Plates → 2D Nest ({plateParts.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenCncGcodeForPlates(plateParts)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded cursor-pointer whitespace-nowrap shadow-xs"
                          title="Generate CNC Plasma or Laser G-Code (Mach3, LinuxCNC, GRBL, Torchmate) for these tool plates"
                        >
                          <Flame className="w-3.5 h-3.5 text-orange-400" />
                          Burn Plates G-Code ({plateParts.length})
                        </button>
                        <div className="inline-flex items-center rounded border border-teal-300 bg-teal-50 overflow-hidden">
                          {plateParts.length > 1 && (
                            <select
                              value={Math.min(selectedTemplatePlateIdx, plateParts.length - 1)}
                              onChange={(e) => setSelectedTemplatePlateIdx(Number(e.target.value))}
                              className="bg-white text-[11px] font-medium text-slate-800 px-1.5 py-1 border-r border-teal-200 max-w-[140px]"
                              aria-label="Select tool plate for 1:1 printable template PDF"
                            >
                              {plateParts.map((p, idx) => (
                                <option key={`${p.name}-${idx}`} value={idx}>
                                  {p.name} ({p.widthMm}×{p.heightMm}mm)
                                </option>
                              ))}
                            </select>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const target =
                                plateParts[Math.min(selectedTemplatePlateIdx, plateParts.length - 1)];
                              if (!target) return;
                              exportNestedPartTemplatePDF(
                                { ...target, id: `tool-tpl-${selectedTemplatePlateIdx}` },
                                unit,
                                '1to1'
                              );
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer whitespace-nowrap"
                            title="Export true 1:1 tiled printable PDF paper template with 100mm verification ruler & 10mm tape-join overlap seams"
                          >
                            <Printer className="w-3.5 h-3.5 text-teal-700" />
                            1:1 Plate PDF
                          </button>
                        </div>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={handlePushQuote}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded cursor-pointer whitespace-nowrap"
                      title="Add all BOM line items to the Material Order & Job Quote Estimator"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      Add BOM → Job Quote
                    </button>
                  </div>
                </div>

                {bomBridgeNotice && (
                  <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
                    <div className="flex items-center gap-1.5 font-medium">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{bomBridgeNotice.text}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {bomBridgeNotice.kind === 'cut' && onOpenStockOptimizer && (
                        <button
                          type="button"
                          onClick={onOpenStockOptimizer}
                          className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer"
                        >
                          Open 1D Cut-List
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {bomBridgeNotice.kind === 'nest' && onOpenSheetNesting && (
                        <button
                          type="button"
                          onClick={onOpenSheetNesting}
                          className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline cursor-pointer"
                        >
                          Open 2D Sheet Nest
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {bomBridgeNotice.kind === 'quote' && onOpenJobQuote && (
                        <button
                          type="button"
                          onClick={onOpenJobQuote}
                          className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline cursor-pointer"
                        >
                          Open Job Quote
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setBomBridgeNotice(null)}
                        className="text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="py-2 px-3 font-semibold w-10 text-center">Done</th>
                        <th className="py-2 px-3 font-semibold">#</th>
                        <th className="py-2 px-3 font-semibold">Part / Component</th>
                        <th className="py-2 px-3 font-semibold text-right">Qty</th>
                        <th className="py-2 px-3 font-semibold">Material</th>
                        <th className="py-2 px-3 font-semibold">Raw Stock Cut (UK / US)</th>
                        <th className="py-2 px-3 font-semibold">Finished Size</th>
                        <th className="py-2 px-3 font-semibold">Tolerance / Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {result.bom.map((row) => {
                        const dualEquiv = formatDualStockEquivalent(row, unit);
                        const bomScope = `tm-bom:${input.toolId}`;
                        const isChecked = Boolean(
                          checklists[makeChecklistKey(bomScope, row.itemNo)]
                        );
                        return (
                          <tr
                            key={row.itemNo}
                            className={isChecked ? 'bg-emerald-50/50' : 'hover:bg-slate-50'}
                          >
                            <td className="py-2.5 px-3 text-center">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleChecklistItem(bomScope, row.itemNo)}
                                className="w-3.5 h-3.5 rounded border-slate-300 text-emerald-600 cursor-pointer"
                                aria-label={`Mark BOM item ${row.partName} cut/ready`}
                              />
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500">
                              {row.itemNo}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-medium ${
                                isChecked ? 'text-slate-500 line-through' : 'text-slate-900'
                              }`}
                            >
                              {row.partName}
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums text-right font-semibold">
                              {row.qty}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700">{row.material}</td>
                            <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">
                              <div>{row.rawStockSize}</div>
                              {dualEquiv && (
                                <div className="text-[10.5px] text-slate-500 mt-0.5">
                                  {dualEquiv}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums text-slate-900">
                              {row.finishedSize}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              <span className="font-mono text-slate-800">{row.toleranceSpec}</span>
                              <span className="text-slate-500"> · {row.notes}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {(() => {
                  const bomScope = `tm-bom:${input.toolId}`;
                  const doneCount = countCheckedInScope(
                    checklists,
                    bomScope,
                    result.bom.map((r) => r.itemNo)
                  );
                  return (
                    <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                      <span className="font-mono tabular-nums">
                        Shop BOM Progress: {doneCount} / {result.bom.length} items ready
                      </span>
                      {doneCount > 0 && (
                        <button
                          type="button"
                          onClick={() => clearChecklist(bomScope)}
                          className="text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                        >
                          Clear checks
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>
            );
          })()}

          {/* Step-by-Step Machining Operations Plan */}
          {(() => {
            const opsScope = `tm-ops:${input.toolId}`;
            const opsDoneCount = countCheckedInScope(
              checklists,
              opsScope,
              result.machiningOps.map((op) => op.opNumber)
            );
            return (
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Machining Operation Sequence (OP 10 – OP {result.machiningOps.length * 10})
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="font-mono tabular-nums">
                      {opsDoneCount} / {result.machiningOps.length} ops done
                    </span>
                    {opsDoneCount > 0 && (
                      <button
                        type="button"
                        onClick={() => clearChecklist(opsScope)}
                        className="text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                    <span>Manual Mill / CNC Setup Sheet</span>
                  </div>
                </div>
                <div className="divide-y divide-slate-200">
                  {result.machiningOps.map((op) => {
                    const isChecked = Boolean(
                      checklists[makeChecklistKey(opsScope, op.opNumber)]
                    );
                    return (
                      <div
                        key={op.opNumber}
                        className={`p-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 text-xs ${
                          isChecked ? 'bg-emerald-50/40' : ''
                        }`}
                      >
                        <div className="md:col-span-3 flex items-start gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleChecklistItem(opsScope, op.opNumber)}
                            className="mt-0.5 w-3.5 h-3.5 rounded border-slate-300 text-emerald-600 cursor-pointer shrink-0"
                            aria-label={`Mark ${op.opNumber} complete`}
                          />
                          <div>
                            <span className="font-mono font-bold text-blue-700 mr-2">
                              {op.opNumber}
                            </span>
                            <span
                              className={`font-semibold ${
                                isChecked ? 'text-slate-500 line-through' : 'text-slate-900'
                              }`}
                            >
                              {op.operation}
                            </span>
                            <div className="text-[11px] text-slate-500 mt-0.5">{op.machine}</div>
                          </div>
                        </div>
                        <div className="md:col-span-3 text-slate-600">
                          <div className="font-medium text-slate-700">{op.workholding}</div>
                          <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                            {op.datumAndTolerance}
                          </div>
                        </div>
                        <div className="md:col-span-6 text-slate-700 leading-relaxed">
                          {op.instruction}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </section>
      </div>
      )}

      {showCncGcodeModal && cncGcodeSheet && (
        <CncGcodeWorkspaceModal
          isOpen={showCncGcodeModal}
          onClose={() => setShowCncGcodeModal(false)}
          activeSheet={cncGcodeSheet}
          sheetIndex={0}
          unit={unit}
          materialName={cncMaterialInfo.name}
          materialThicknessMm={cncMaterialInfo.thicknessMm}
        />
      )}
    </div>
  );
};
