import React, { useEffect, useState } from 'react';
import {
  Archive,
  BookOpen,
  Camera,
  Car,
  ClipboardList,
  Download,
  FileCode2,
  FileSpreadsheet,
  FolderKanban,
  Printer,
  Ruler,
  X,
} from 'lucide-react';
import {
  BracketDesignInput,
  BracketDesignResult,
  CageAssemblyInput,
  CageAssemblyResult,
  JointProfileInput,
  JointProfileResult,
  PanelFormingInput,
  PanelFormingResult,
  PlateRollInput,
  PlateRollResult,
  SheetBendInput,
  SheetBendResult,
  ShrinkStretchInput,
  ShrinkStretchResult,
  ToolMakingInput,
  ToolMakingResult,
  TubeBendInput,
  TubeBendResult,
  UnitSystem,
  WorkspaceTab,
} from '../types/engineering';
import {
  exportBracketCAD,
  exportBracketCSV,
  exportBracketFlatSVG,
  exportBracketStepIges,
  exportBracketTemplatePDF,
  exportCageAssemblyPDF,
  exportCageCAD,
  exportCageCutListCSV,
  exportCageStepIges,
  exportCageWorkbookPDF,
  exportJointCAD,
  exportJointCSV,
  exportJointStepIges,
  exportJointTemplatePDF,
  exportJointTemplateSVG,
  exportPanelFormingCAD,
  exportPanelFormingCSV,
  exportPanelFormingFlatSVG,
  exportPanelFormingStepIges,
  exportPanelFormingTemplatePDF,
  exportRollingCAD,
  exportRollingCSV,
  exportRollingFlatSVG,
  exportRollingStepIges,
  exportRollingTemplatePDF,
  exportSheetCAD,
  exportSheetFlatSVG,
  exportSheetFlatTemplatePDF,
  exportSheetStepIges,
  exportShrinkStretchCAD,
  exportShrinkStretchCSV,
  exportShrinkStretchFlatSVG,
  exportShrinkStretchStepIges,
  exportShrinkStretchTemplatePDF,
  exportToolMakingAI,
  exportToolMakingBlueprintSVG,
  exportToolMakingCSV,
  exportToolMakingDXF,
  exportToolMakingPDF,
  exportTubeCAD,
  exportTubeCSV,
  exportTubeRoutingPDF,
  exportTubeStepIges,
} from '../utils/exporters';
import { CarProfile } from '../utils/carProfileStorage';
import { SavedProjectRecord } from '../utils/projectStorage';
import type { PerformanceSimInput } from '../utils/performanceSimMath';
import type { BrakeSystemInput } from '../utils/brakeSystemMath';
import {
  DEFAULT_WORKSHOP_PACKET_SECTIONS,
  WorkshopPacketSections,
} from '../utils/workshopBuildPacketPdf';
import { formatMass } from '../utils/units';

type ExportLane = 'printouts' | 'cad' | 'packs';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: WorkspaceTab;
  unit: UnitSystem;
  activeCarProfile?: CarProfile;
  linkedProjects?: SavedProjectRecord[];
  sheetInput: SheetBendInput;
  sheetResult: SheetBendResult;
  rollingInput?: PlateRollInput;
  rollingResult?: PlateRollResult;
  shrinkStretchInput?: ShrinkStretchInput;
  shrinkStretchResult?: ShrinkStretchResult;
  panelFormingInput?: PanelFormingInput;
  panelFormingResult?: PanelFormingResult;
  bracketInput?: BracketDesignInput;
  bracketResult?: BracketDesignResult;
  toolMakingInput?: ToolMakingInput;
  toolMakingResult?: ToolMakingResult;
  tubeInput?: TubeBendInput;
  tubeResult: TubeBendResult;
  jointInput: JointProfileInput;
  jointResult: JointProfileResult;
  cageInput?: CageAssemblyInput;
  cageResult?: CageAssemblyResult;
  performanceSimInput?: PerformanceSimInput;
  brakeSystemInput?: BrakeSystemInput;
}

function getToolMakingLabel(
  toolMakingInput: ToolMakingInput,
  toolMakingResult: ToolMakingResult
): string {
  if (toolMakingResult.extendedSummary) {
    return `Tool Making: ${toolMakingResult.extendedSummary.title}`;
  }
  switch (toolMakingInput.toolId) {
    case 'sheet-metal-folder':
      return 'Tool Making: Sheet Metal Folder';
    case 'ring-roller':
      return 'Tool Making: 3-Roll Ring & Tube Roller';
    case 'english-wheel':
      return 'Tool Making: English Wheel Frame';
    case 'tube-notcher':
      return 'Tool Making: Hole-Saw Tube Notcher';
    case 't-slot-clamps':
      return 'Tool Making: T-Slot Clamps & Toe Dogs';
    case 'broaching-guide':
      return 'Tool Making: Broaching & Shim Guide';
    case 'joggling-dies':
      return 'Tool Making: Joggling Dies';
    case 'bead-forming-dies':
      return 'Tool Making: Bead Forming Dies';
    default:
      return 'Tool Making: Shrinker / Stretcher Jaws';
  }
}

function getActiveTabDisplayName(activeTab: WorkspaceTab): string {
  switch (activeTab) {
    case 'sheet':
      return 'Sheet Bending';
    case 'rolling':
      return 'Plate Rolling';
    case 'shrink-stretch':
      return 'Shrink & Stretch';
    case 'panel-forming':
      return 'Panel Forming';
    case 'brackets':
      return 'Brackets & Gussets';
    case 'tool-making':
      return 'Tool Making';
    case 'tube':
      return 'Tube Bending';
    case 'joint':
      return 'Joint Profiling';
    case 'cage':
      return 'Rollcage & Spaceframe';
    case 'solid-studio':
      return '3D Solid Studio';
    case 'suspension':
      return 'Suspension';
    case 'brakes':
      return 'Brake System';
    case 'transmission':
      return 'Transmission';
    case 'performance':
      return 'Performance Simulator';
    case 'wiring':
      return 'Wiring & PDM';
    case 'torque':
      return 'Torque Spec';
    case 'welding':
      return 'Welding';
    case 'drilling':
      return 'Drilling';
    case 'lathe-turning':
      return 'Lathe Turning';
    default:
      return 'Workshop';
  }
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  activeTab,
  unit,
  activeCarProfile,
  linkedProjects,
  sheetInput,
  sheetResult,
  rollingInput,
  rollingResult,
  shrinkStretchInput,
  shrinkStretchResult,
  panelFormingInput,
  panelFormingResult,
  bracketInput,
  bracketResult,
  toolMakingInput,
  toolMakingResult,
  tubeInput,
  tubeResult,
  jointInput,
  jointResult,
  cageInput,
  cageResult,
  performanceSimInput,
  brakeSystemInput,
}) => {
  const [activeLane, setActiveLane] = useState<ExportLane>('printouts');
  const [packetSections, setPacketSections] = useState<WorkshopPacketSections>(
    DEFAULT_WORKSHOP_PACKET_SECTIONS
  );
  const [packetExporting, setPacketExporting] = useState(false);
  const [zipExporting, setZipExporting] = useState(false);
  const [cutSheetExporting, setCutSheetExporting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const togglePacketSection = (key: keyof WorkshopPacketSections) => {
    setPacketSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const selectedPacketCount = Object.values(packetSections).filter(Boolean).length;

  const handleExportCageShopCutSheet = () => {
    if (!cageInput || !cageResult) return;
    setCutSheetExporting(true);
    void import('../utils/cageShopCutSheetPdf')
      .then(({ exportCageShopCutSheetPDF }) => {
        exportCageShopCutSheetPDF(cageInput, cageResult, unit);
      })
      .finally(() => {
        setCutSheetExporting(false);
      });
  };

  const handleExportCompleteZip = () => {
    setZipExporting(true);
    void Promise.all([
      import('../utils/carBuildPackExporter'),
      import('../utils/carProfileStorage'),
    ])
      .then(([{ exportCompleteCarBuildPackZip }, { createCarProfileFromPreset }]) => {
        const targetCar =
          activeCarProfile ?? createCarProfileFromPreset('escort-mk2-gr4-tarmac');
        exportCompleteCarBuildPackZip(targetCar, linkedProjects ?? [], {
          unit,
          sheetInput,
          sheetResult,
          rollingInput,
          rollingResult,
          shrinkStretchInput,
          shrinkStretchResult,
          panelFormingInput,
          panelFormingResult,
          bracketInput,
          bracketResult,
          tubeInput,
          tubeResult,
          jointInput,
          jointResult,
          cageInput,
          cageResult,
          performanceSimInput,
          brakeSystemInput,
        });
      })
      .finally(() => {
        setZipExporting(false);
      });
  };

  const handleExportWorkshopPacket = () => {
    if (selectedPacketCount === 0) return;
    setPacketExporting(true);
    void import('../utils/workshopBuildPacketPdf')
      .then(({ exportWorkshopBuildPacketPDF }) => {
        exportWorkshopBuildPacketPDF(
          {
            carProfile: activeCarProfile,
            linkedProjects,
            unit,
            cageInput,
            cageResult,
            tubeInput,
            tubeResult,
            jointInput,
            jointResult,
            bracketInput,
            bracketResult,
            sheetInput,
            sheetResult,
            rollingInput,
            rollingResult,
          },
          packetSections
        );
      })
      .finally(() => {
        setPacketExporting(false);
      });
  };

  const handlePrint = () => {
    onClose();
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const activePartSummary = (() => {
    if ((activeTab === 'cage' || activeTab === 'solid-studio') && cageResult) {
      return `${cageResult.members.length} tubes · ${cageResult.totalSticksNeeded} sticks · ${formatMass(cageResult.totalWeightKg, unit, 1)}`;
    }
    if (activeTab === 'sheet') {
      return `Flat ${sheetResult.totalFlatLength.toFixed(2)} × ${sheetInput.bendWidth.toFixed(1)} ${unit}`;
    }
    if (activeTab === 'tube') {
      return `${tubeResult.bends.length} bends · Cut ${tubeResult.totalCutLength.toFixed(2)} ${unit}`;
    }
    if (activeTab === 'joint') {
      return jointResult.dualEndEnabled
        ? `Tip-to-Tip ${(jointResult.tipToTipLength ?? 0).toFixed(2)} ${unit}`
        : `Perim ${jointResult.branchPerimeter.toFixed(2)} ${unit} · ${jointInput.intersectionAngleDeg}°`;
    }
    if (activeTab === 'brackets' && bracketInput && bracketResult) {
      return `${bracketResult.flatBlankWidth.toFixed(1)} × ${bracketResult.flatBlankHeight.toFixed(1)} ${unit} (Qty ${bracketInput.quantity})`;
    }
    if (activeTab === 'rolling' && rollingResult) {
      return `Blank ${rollingResult.blankWidth.toFixed(1)} × ${rollingResult.blankHeight.toFixed(1)} ${unit}`;
    }
    return `1:1 verified output (${unit.toUpperCase()})`;
  })();

  // Prioritize active workspace first inside each lane
  const isCageActive = activeTab === 'cage' || activeTab === 'solid-studio';
  const cardHighlight = (match: boolean) =>
    match ? 'border-blue-400 bg-blue-50/35 ring-1 ring-blue-100' : 'border-slate-200 bg-white';

  const moduleOrder = (key: string): number => {
    if (key === 'cage' && isCageActive) return 0;
    if (key === activeTab) return 0;
    const base: Record<string, number> = {
      cage: 1,
      sheet: 2,
      joint: 3,
      tube: 4,
      brackets: 5,
      rolling: 6,
      'shrink-stretch': 7,
      'panel-forming': 8,
      'tool-making': 9,
    };
    return base[key] ?? 10;
  };

  const printoutCards: Array<{ key: string; node: React.ReactNode }> = [];
  if (cageInput && cageResult) {
    printoutCards.push({
      key: 'cage',
      node: (
        <div key="pdf-cage" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(isCageActive)}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-semibold text-slate-900 truncate">
                {cageInput.projectName}
              </span>
              {isCageActive && (
                <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase bg-blue-600 text-white rounded">
                  Active
                </span>
              )}
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
              {cageResult.members.length} tubes · {cageResult.totalSticksNeeded} sticks ·{' '}
              {formatMass(cageResult.totalWeightKg, unit, 1)}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              disabled={cutSheetExporting}
              onClick={handleExportCageShopCutSheet}
              title="A4 Landscape shop-floor saw-cut, cope dihedral, bender schedule & harness check PDF"
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap"
            >
              <ClipboardList className="w-3.5 h-3.5 shrink-0" />
              {cutSheetExporting ? 'Building Sheet…' : 'Shop Cut & Bend Sheet PDF'}
            </button>
            <button
              type="button"
              onClick={() => exportCageAssemblyPDF(cageInput, cageResult, unit)}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              3-View Assembly PDF
            </button>
            <button
              type="button"
              onClick={() => void exportCageWorkbookPDF(cageInput, cageResult, unit)}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              Full Workbook PDF
            </button>
          </div>
        </div>
      ),
    });
  }

  printoutCards.push({
    key: 'sheet',
    node: (
      <div key="pdf-sheet" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'sheet')}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">Sheet Metal Flat Template</span>
            {activeTab === 'sheet' && (
              <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase bg-blue-600 text-white rounded">
                Active
              </span>
            )}
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {sheetResult.totalFlatLength.toFixed(2)} × {sheetInput.bendWidth.toFixed(1)} {unit}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => exportSheetFlatTemplatePDF(sheetInput, sheetResult, unit, '1to1')}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            1:1 Template PDF
          </button>
          <button
            type="button"
            onClick={() => exportSheetFlatTemplatePDF(sheetInput, sheetResult, unit, 'fit-page')}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Fit-to-Page PDF
          </button>
          <button
            type="button"
            onClick={() => exportSheetFlatSVG(sheetInput, sheetResult, unit)}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            1:1 SVG
          </button>
        </div>
      </div>
    ),
  });

  printoutCards.push({
    key: 'joint',
    node: (
      <div key="pdf-joint" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'joint')}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">
              {jointResult.dualEndEnabled ? 'Dual-End Compound Cope Wrap' : 'Joint Cope Wrap Template'}
            </span>
            {activeTab === 'joint' && (
              <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase bg-blue-600 text-white rounded">
                Active
              </span>
            )}
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {jointResult.dualEndEnabled
              ? `Tip ${(jointResult.tipToTipLength ?? 0).toFixed(2)} ${unit} · ${jointInput.endBRotationDeg ?? 0}°`
              : `Perim ${jointResult.branchPerimeter.toFixed(2)} ${unit} · ${jointInput.intersectionAngleDeg}°`}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => exportJointTemplatePDF(jointInput, jointResult, unit, '1to1')}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            1:1 Wrap PDF
          </button>
          <button
            type="button"
            onClick={() => exportJointTemplatePDF(jointInput, jointResult, unit, 'fit-page')}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Fit-to-Page PDF
          </button>
          <button
            type="button"
            onClick={() => exportJointTemplateSVG(jointInput, jointResult, unit)}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            1:1 Wrap SVG
          </button>
        </div>
      </div>
    ),
  });

  if (tubeInput) {
    printoutCards.push({
      key: 'tube',
      node: (
        <div key="pdf-tube" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'tube')}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">Tube Bend Routing Sheet</span>
              {activeTab === 'tube' && (
                <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase bg-blue-600 text-white rounded">
                  Active
                </span>
              )}
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Cut {tubeResult.totalCutLength.toFixed(2)} {unit} · {tubeResult.bends.length} bends
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => exportTubeRoutingPDF(tubeInput, tubeResult, unit)}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Tube Routing PDF
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              Print Active Screen
            </button>
          </div>
        </div>
      ),
    });
  }

  if (bracketInput && bracketResult) {
    printoutCards.push({
      key: 'brackets',
      node: (
        <div key="pdf-brackets" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'brackets')}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">Bracket &amp; Gusset 1:1 Template</span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {bracketResult.flatBlankWidth.toFixed(1)} × {bracketResult.flatBlankHeight.toFixed(1)} {unit} (Qty {bracketInput.quantity})
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => exportBracketTemplatePDF(bracketInput, bracketResult, unit, '1to1')}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              1:1 PDF
            </button>
            <button
              type="button"
              onClick={() => exportBracketTemplatePDF(bracketInput, bracketResult, unit, 'fit-page')}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Fit PDF
            </button>
            <button
              type="button"
              onClick={() => exportBracketFlatSVG(bracketInput, bracketResult, unit)}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              1:1 SVG
            </button>
          </div>
        </div>
      ),
    });
  }

  if (rollingInput && rollingResult) {
    printoutCards.push({
      key: 'rolling',
      node: (
        <div key="pdf-rolling" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'rolling')}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">
              {rollingInput.profileType === 'cone' ? 'Rolled Cone Flat Template' : 'Plate Rolling Flat Template'}
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Blank {rollingResult.blankWidth.toFixed(1)} × {rollingResult.blankHeight.toFixed(1)} {unit}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => exportRollingTemplatePDF(rollingInput, rollingResult, unit, '1to1')}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              1:1 PDF
            </button>
            <button
              type="button"
              onClick={() => exportRollingTemplatePDF(rollingInput, rollingResult, unit, 'fit-page')}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Fit PDF
            </button>
            <button
              type="button"
              onClick={() => exportRollingFlatSVG(rollingInput, rollingResult, unit)}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              1:1 SVG
            </button>
          </div>
        </div>
      ),
    });
  }

  if (shrinkStretchInput && shrinkStretchResult) {
    printoutCards.push({
      key: 'shrink-stretch',
      node: (
        <div key="pdf-shrink" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'shrink-stretch')}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">Shrinker / Stretcher Blank</span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {shrinkStretchResult.flatStripCutLength.toFixed(1)} × {shrinkStretchResult.flatStripWidth.toFixed(1)} {unit}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => exportShrinkStretchTemplatePDF(shrinkStretchInput, shrinkStretchResult, unit, '1to1')}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              1:1 PDF
            </button>
            <button
              type="button"
              onClick={() => exportShrinkStretchTemplatePDF(shrinkStretchInput, shrinkStretchResult, unit, 'fit-page')}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Fit PDF
            </button>
            <button
              type="button"
              onClick={() => exportShrinkStretchFlatSVG(shrinkStretchInput, shrinkStretchResult, unit)}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              1:1 SVG
            </button>
          </div>
        </div>
      ),
    });
  }

  if (panelFormingInput && panelFormingResult) {
    printoutCards.push({
      key: 'panel-forming',
      node: (
        <div key="pdf-panel" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'panel-forming')}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">Panel Forming Blank</span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {panelFormingResult.cutWidth.toFixed(1)} × {panelFormingResult.cutLength.toFixed(1)} {unit}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => exportPanelFormingTemplatePDF(panelFormingInput, panelFormingResult, unit, '1to1')}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              1:1 PDF
            </button>
            <button
              type="button"
              onClick={() => exportPanelFormingTemplatePDF(panelFormingInput, panelFormingResult, unit, 'fit-page')}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Fit PDF
            </button>
            <button
              type="button"
              onClick={() => exportPanelFormingFlatSVG(panelFormingInput, panelFormingResult, unit)}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              1:1 SVG
            </button>
          </div>
        </div>
      ),
    });
  }

  if (toolMakingInput && toolMakingResult) {
    printoutCards.push({
      key: 'tool-making',
      node: (
        <div key="pdf-tool" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'tool-making')}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">
              {getToolMakingLabel(toolMakingInput, toolMakingResult)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void exportToolMakingPDF(toolMakingInput, toolMakingResult, unit)}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Blueprint &amp; Shop PDF
            </button>
            <button
              type="button"
              onClick={() => exportToolMakingBlueprintSVG(toolMakingInput, toolMakingResult, unit)}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              Blueprint SVG
            </button>
          </div>
        </div>
      ),
    });
  }

  printoutCards.sort((a, b) => moduleOrder(a.key) - moduleOrder(b.key));

  // Lane 2: CAD & CNC Cards
  const cadCards: Array<{ key: string; node: React.ReactNode }> = [];

  if (cageInput && cageResult) {
    cadCards.push({
      key: 'cage',
      node: (
        <div key="cad-cage" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(isCageActive)}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900 truncate">{cageInput.projectName} (3D Frame &amp; 3-View)</span>
            <span className="text-xs font-mono tabular-nums text-slate-500">{cageResult.members.length} tubes</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button type="button" onClick={() => exportCageCAD(cageInput, cageResult, unit, '2d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-blue-600" />2D DXF</button>
            <button type="button" onClick={() => exportCageCAD(cageInput, cageResult, unit, '2d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-indigo-600" />2D DWG</button>
            <button type="button" onClick={() => exportCageCAD(cageInput, cageResult, unit, '2d', 'ai')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-orange-600" />2D .AI</button>
            <button type="button" onClick={() => exportCageCAD(cageInput, cageResult, unit, '3d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-600" />3D DXF</button>
            <button type="button" onClick={() => exportCageCAD(cageInput, cageResult, unit, '3d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-700" />3D DWG</button>
            <button type="button" onClick={() => exportCageStepIges(cageInput, cageResult, unit, 'step')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-teal-700" />3D STEP</button>
            <button type="button" onClick={() => exportCageStepIges(cageInput, cageResult, unit, 'iges')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-cyan-700" />3D IGES</button>
          </div>
        </div>
      ),
    });
  }

  cadCards.push({
    key: 'sheet',
    node: (
      <div key="cad-sheet" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'sheet')}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-slate-900">Sheet Metal Flat &amp; Formed 3D</span>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {sheetResult.totalFlatLength.toFixed(2)} × {sheetInput.bendWidth.toFixed(1)} {unit}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button type="button" onClick={() => exportSheetCAD(sheetInput, sheetResult, unit, '2d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-blue-600" />2D DXF</button>
          <button type="button" onClick={() => exportSheetCAD(sheetInput, sheetResult, unit, '2d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-indigo-600" />2D DWG</button>
          <button type="button" onClick={() => exportSheetCAD(sheetInput, sheetResult, unit, '2d', 'ai')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-orange-600" />2D .AI</button>
          <button type="button" onClick={() => exportSheetFlatSVG(sheetInput, sheetResult, unit)} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><Download className="w-3.5 h-3.5 text-blue-600" />1:1 SVG</button>
          <button type="button" onClick={() => exportSheetCAD(sheetInput, sheetResult, unit, '3d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-600" />3D DXF</button>
          <button type="button" onClick={() => exportSheetCAD(sheetInput, sheetResult, unit, '3d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-700" />3D DWG</button>
          <button type="button" onClick={() => exportSheetStepIges(sheetInput, sheetResult, unit, 'step')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-teal-700" />3D STEP</button>
          <button type="button" onClick={() => exportSheetStepIges(sheetInput, sheetResult, unit, 'iges')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-cyan-700" />3D IGES</button>
        </div>
      </div>
    ),
  });

  if (bracketInput && bracketResult) {
    cadCards.push({
      key: 'brackets',
      node: (
        <div key="cad-brackets" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'brackets')}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">Bracket &amp; Gusset Cut Blank / 3D</span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {bracketResult.flatBlankWidth.toFixed(1)} × {bracketResult.flatBlankHeight.toFixed(1)} {unit}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button type="button" onClick={() => exportBracketCAD(bracketInput, bracketResult, unit, '2d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-blue-600" />2D DXF</button>
            <button type="button" onClick={() => exportBracketCAD(bracketInput, bracketResult, unit, '2d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-indigo-600" />2D DWG</button>
            <button type="button" onClick={() => exportBracketCAD(bracketInput, bracketResult, unit, '2d', 'ai')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-orange-600" />2D .AI</button>
            <button type="button" onClick={() => exportBracketFlatSVG(bracketInput, bracketResult, unit)} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><Download className="w-3.5 h-3.5 text-blue-600" />1:1 SVG</button>
            <button type="button" onClick={() => exportBracketCAD(bracketInput, bracketResult, unit, '3d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-600" />3D DXF</button>
            <button type="button" onClick={() => exportBracketCAD(bracketInput, bracketResult, unit, '3d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-700" />3D DWG</button>
            <button type="button" onClick={() => exportBracketStepIges(bracketInput, bracketResult, unit, 'step')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-teal-700" />3D STEP</button>
            <button type="button" onClick={() => exportBracketStepIges(bracketInput, bracketResult, unit, 'iges')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-cyan-700" />3D IGES</button>
          </div>
        </div>
      ),
    });
  }

  cadCards.push({
    key: 'joint',
    node: (
      <div key="cad-joint" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'joint')}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-slate-900">Joint Cope Wrap &amp; 3D Saddle</span>
          <span className="text-xs font-mono tabular-nums text-slate-500">{jointInput.intersectionAngleDeg}°</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button type="button" onClick={() => exportJointCAD(jointInput, jointResult, unit, '2d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-blue-600" />2D DXF</button>
          <button type="button" onClick={() => exportJointCAD(jointInput, jointResult, unit, '2d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-indigo-600" />2D DWG</button>
          <button type="button" onClick={() => exportJointCAD(jointInput, jointResult, unit, '2d', 'ai')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-orange-600" />2D .AI</button>
          <button type="button" onClick={() => exportJointTemplateSVG(jointInput, jointResult, unit)} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><Download className="w-3.5 h-3.5 text-blue-600" />1:1 SVG</button>
          <button type="button" onClick={() => exportJointCAD(jointInput, jointResult, unit, '3d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-600" />3D DXF</button>
          <button type="button" onClick={() => exportJointCAD(jointInput, jointResult, unit, '3d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-700" />3D DWG</button>
          <button type="button" onClick={() => exportJointStepIges(jointInput, jointResult, unit, 'step')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-teal-700" />3D STEP</button>
          <button type="button" onClick={() => exportJointStepIges(jointInput, jointResult, unit, 'iges')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-cyan-700" />3D IGES</button>
        </div>
      </div>
    ),
  });

  if (tubeInput) {
    cadCards.push({
      key: 'tube',
      node: (
        <div key="cad-tube" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'tube')}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">Tube Bend Routing &amp; 3D Solid</span>
            <span className="text-xs font-mono tabular-nums text-slate-500">{tubeResult.bends.length} bends</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button type="button" onClick={() => exportTubeCAD(tubeInput, tubeResult, unit, '2d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-blue-600" />2D DXF</button>
            <button type="button" onClick={() => exportTubeCAD(tubeInput, tubeResult, unit, '2d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-indigo-600" />2D DWG</button>
            <button type="button" onClick={() => exportTubeCAD(tubeInput, tubeResult, unit, '2d', 'ai')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-orange-600" />2D .AI</button>
            <button type="button" onClick={() => exportTubeCAD(tubeInput, tubeResult, unit, '3d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-600" />3D DXF</button>
            <button type="button" onClick={() => exportTubeCAD(tubeInput, tubeResult, unit, '3d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-700" />3D DWG</button>
            <button type="button" onClick={() => exportTubeStepIges(tubeInput, tubeResult, unit, 'step')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-teal-700" />3D STEP</button>
            <button type="button" onClick={() => exportTubeStepIges(tubeInput, tubeResult, unit, 'iges')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-cyan-700" />3D IGES</button>
          </div>
        </div>
      ),
    });
  }

  if (rollingInput && rollingResult) {
    cadCards.push({
      key: 'rolling',
      node: (
        <div key="cad-rolling" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'rolling')}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">Plate Rolling &amp; Rolled Cone CAD</span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {rollingResult.blankWidth.toFixed(1)} × {rollingResult.blankHeight.toFixed(1)} {unit}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button type="button" onClick={() => exportRollingCAD(rollingInput, rollingResult, unit, '2d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-blue-600" />2D DXF</button>
            <button type="button" onClick={() => exportRollingCAD(rollingInput, rollingResult, unit, '2d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-indigo-600" />2D DWG</button>
            <button type="button" onClick={() => exportRollingCAD(rollingInput, rollingResult, unit, '2d', 'ai')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-orange-600" />2D .AI</button>
            <button type="button" onClick={() => exportRollingCAD(rollingInput, rollingResult, unit, '3d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-600" />3D DXF</button>
            <button type="button" onClick={() => exportRollingCAD(rollingInput, rollingResult, unit, '3d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-700" />3D DWG</button>
            <button type="button" onClick={() => exportRollingStepIges(rollingInput, rollingResult, unit, 'step')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-teal-700" />3D STEP</button>
            <button type="button" onClick={() => exportRollingStepIges(rollingInput, rollingResult, unit, 'iges')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-cyan-700" />3D IGES</button>
          </div>
        </div>
      ),
    });
  }

  if (shrinkStretchInput && shrinkStretchResult) {
    cadCards.push({
      key: 'shrink-stretch',
      node: (
        <div key="cad-shrink" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'shrink-stretch')}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">Shrinker / Stretcher CAD</span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {shrinkStretchResult.flatStripCutLength.toFixed(1)} × {shrinkStretchResult.flatStripWidth.toFixed(1)} {unit}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button type="button" onClick={() => exportShrinkStretchCAD(shrinkStretchInput, shrinkStretchResult, unit, '2d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-blue-600" />2D DXF</button>
            <button type="button" onClick={() => exportShrinkStretchCAD(shrinkStretchInput, shrinkStretchResult, unit, '2d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-indigo-600" />2D DWG</button>
            <button type="button" onClick={() => exportShrinkStretchCAD(shrinkStretchInput, shrinkStretchResult, unit, '2d', 'ai')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-orange-600" />2D .AI</button>
            <button type="button" onClick={() => exportShrinkStretchCAD(shrinkStretchInput, shrinkStretchResult, unit, '3d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-600" />3D DXF</button>
            <button type="button" onClick={() => exportShrinkStretchCAD(shrinkStretchInput, shrinkStretchResult, unit, '3d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-700" />3D DWG</button>
            <button type="button" onClick={() => exportShrinkStretchStepIges(shrinkStretchInput, shrinkStretchResult, unit, 'step')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-teal-700" />3D STEP</button>
            <button type="button" onClick={() => exportShrinkStretchStepIges(shrinkStretchInput, shrinkStretchResult, unit, 'iges')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-cyan-700" />3D IGES</button>
          </div>
        </div>
      ),
    });
  }

  if (panelFormingInput && panelFormingResult) {
    cadCards.push({
      key: 'panel-forming',
      node: (
        <div key="cad-panel" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'panel-forming')}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">Panel Forming CAD</span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {panelFormingResult.cutWidth.toFixed(1)} × {panelFormingResult.cutLength.toFixed(1)} {unit}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button type="button" onClick={() => exportPanelFormingCAD(panelFormingInput, panelFormingResult, unit, '2d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-blue-600" />2D DXF</button>
            <button type="button" onClick={() => exportPanelFormingCAD(panelFormingInput, panelFormingResult, unit, '2d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-indigo-600" />2D DWG</button>
            <button type="button" onClick={() => exportPanelFormingCAD(panelFormingInput, panelFormingResult, unit, '2d', 'ai')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-orange-600" />2D .AI</button>
            <button type="button" onClick={() => exportPanelFormingCAD(panelFormingInput, panelFormingResult, unit, '3d', 'dxf')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-600" />3D DXF</button>
            <button type="button" onClick={() => exportPanelFormingCAD(panelFormingInput, panelFormingResult, unit, '3d', 'dwg')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-emerald-700" />3D DWG</button>
            <button type="button" onClick={() => exportPanelFormingStepIges(panelFormingInput, panelFormingResult, unit, 'step')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-teal-700" />3D STEP</button>
            <button type="button" onClick={() => exportPanelFormingStepIges(panelFormingInput, panelFormingResult, unit, 'iges')} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-cyan-700" />3D IGES</button>
          </div>
        </div>
      ),
    });
  }

  if (toolMakingInput && toolMakingResult) {
    cadCards.push({
      key: 'tool-making',
      node: (
        <div key="cad-tool" className={`border rounded-md p-3.5 space-y-2.5 ${cardHighlight(activeTab === 'tool-making')}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">{getToolMakingLabel(toolMakingInput, toolMakingResult)}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => exportToolMakingDXF(toolMakingInput, toolMakingResult, unit)} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-indigo-600" />2D DXF</button>
            <button type="button" onClick={() => exportToolMakingAI(toolMakingInput, toolMakingResult, unit)} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><FileCode2 className="w-3.5 h-3.5 text-orange-600" />2D .AI</button>
            <button type="button" onClick={() => exportToolMakingBlueprintSVG(toolMakingInput, toolMakingResult, unit)} className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"><Download className="w-3.5 h-3.5 text-blue-600" />1:1 SVG</button>
          </div>
        </div>
      ),
    });
  }

  cadCards.sort((a, b) => moduleOrder(a.key) - moduleOrder(b.key));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50/80 shrink-0">
          <div>
            <h2 id="export-modal-title" className="text-base font-semibold text-slate-900">
              Shop Export Hub
            </h2>
            <p className="text-[11px] text-slate-500">
              1:1 print templates, shop cut sheets, laser/CNC CAD, and complete build packs
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-200/70 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pre-Export Readiness Bar */}
        <div className="px-5 py-2.5 bg-slate-900 text-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {activeCarProfile && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                <Car className="w-3.5 h-3.5 text-sky-400" />
                {activeCarProfile.name}
              </span>
            )}
            <span className="inline-flex items-center gap-1 font-mono text-slate-300">
              <Ruler className="w-3.5 h-3.5 text-emerald-400" />
              {unit === 'in' ? 'IN · US Letter' : 'MM · A4'} · 1:1 Scale
            </span>
          </div>
          <span className="font-mono tabular-nums text-sky-300">
            {getActiveTabDisplayName(activeTab)}: {activePartSummary}
          </span>
        </div>

        {/* 3 Workshop Lanes */}
        <div className="px-5 pt-3 pb-0 bg-white border-b border-slate-200 flex items-center gap-1 shrink-0">
          {(
            [
              { id: 'printouts', label: '1. Printouts & Cut Sheets (PDF)', icon: Printer },
              { id: 'cad', label: '2. CNC / Laser / CAD', icon: FileCode2 },
              { id: 'packs', label: '3. Data & Build Packs', icon: Archive },
            ] as const
          ).map((lane) => {
            const Icon = lane.icon;
            const active = activeLane === lane.id;
            return (
              <button
                key={lane.id}
                type="button"
                onClick={() => setActiveLane(lane.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 text-blue-700 bg-blue-50/40'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{lane.label}</span>
              </button>
            );
          })}
        </div>

        {/* Lane Content */}
        <div className="p-5 space-y-3.5 overflow-y-auto">
          {activeLane === 'printouts' && (
            <>
              {/* Combined Multi-Page Workshop Build Packet */}
              <div className="border border-slate-300 bg-slate-50/80 rounded-md p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    <FolderKanban className="w-4 h-4 text-blue-600 shrink-0" />
                    Combined Workshop Build Packet (Multi-Page PDF)
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {selectedPacketCount} / 7 sections
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1 text-xs text-slate-700">
                  {(
                    [
                      ['coverAndVehicleSpec', 'Car Spec & Cover'],
                      ['cageCutListAndNesting', 'Cut List & Nesting'],
                      ['tubeBendChart', 'Tube Bend Charts'],
                      ['jointCopeWrap', 'Joint Cope Wraps'],
                      ['bracketDrawing', 'Bracket Drawings'],
                      ['sheetAndRolling', 'Sheet & Rolling'],
                      ['signOffChecklist', 'Shop Sign-Off'],
                    ] as Array<[keyof WorkshopPacketSections, string]>
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="inline-flex items-center gap-1.5 cursor-pointer select-none py-0.5"
                    >
                      <input
                        type="checkbox"
                        checked={packetSections[key]}
                        onChange={() => togglePacketSection(key)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      <span className="truncate">{label}</span>
                    </label>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-slate-500">
                    Vector drawings, 1:1 scale bars &amp; page numbers ({unit === 'in' ? 'US Letter' : 'A4'}).
                  </span>
                  <button
                    type="button"
                    disabled={selectedPacketCount === 0 || packetExporting}
                    onClick={handleExportWorkshopPacket}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                    {packetExporting ? 'Building PDF…' : 'Export Build Packet PDF'}
                  </button>
                </div>
              </div>

              {printoutCards.map((c) => c.node)}
            </>
          )}

          {activeLane === 'cad' && (
            <>
              <p className="text-xs text-slate-600">
                All 2D DXF/DWG/AI/SVG and 3D STEP/IGES solids export at exact 1:1 geometry in{' '}
                <span className="font-mono font-semibold text-slate-900">{unit}</span> units. Active workspace is pinned first.
              </p>
              {cadCards.map((c) => c.node)}
            </>
          )}

          {activeLane === 'packs' && (
            <>
              {/* One-Click Complete Build Pack ZIP */}
              <div className="border border-blue-200 bg-blue-50/40 rounded-md p-4 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <Archive className="w-4 h-4 text-blue-600" />
                      Complete Car Build Pack (.ZIP)
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Single organised archive for{' '}
                      <span className="font-semibold text-slate-900">
                        {activeCarProfile?.name || cageInput?.projectName || 'active build'}
                      </span>{' '}
                      — Build Packet PDF, JSON manifest, kerf-compensated DXFs, 3D STEP solids, and cut lists.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={zipExporting}
                    onClick={handleExportCompleteZip}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    {zipExporting ? 'Packaging .ZIP…' : 'Download Complete Build Pack (.ZIP)'}
                  </button>
                  {cageInput && cageResult && (
                    <button
                      type="button"
                      onClick={() => {
                        const fn = (
                          window as unknown as { __exportCage3DJpeg?: (filename?: string) => void }
                        ).__exportCage3DJpeg;
                        if (typeof fn === 'function') {
                          fn(`${cageInput.projectName || 'FormMet-Rollcage'}-3D-Model.jpg`);
                        }
                        onClose();
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      3D Model JPEG
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-600" />
                    Print Active Screen
                  </button>
                </div>
              </div>

              {/* Shop-Floor CSV Tables & Schedules */}
              <div className="border border-slate-200 rounded-md p-4 space-y-2.5">
                <div className="text-sm font-semibold text-slate-900">
                  Shop-Floor CSV Cut Lists &amp; Schedules
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {cageInput && cageResult && (
                    <button
                      type="button"
                      onClick={() => exportCageCutListCSV(cageInput, cageResult, unit)}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                      Cage Master Cut CSV
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => exportTubeCSV(tubeResult, unit)}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                    {tubeResult.fabMethod === 'preformed-weld'
                      ? 'Tube Cut CSV'
                      : tubeResult.fabMethod === 'pie-cut'
                        ? 'Pie Cut CSV'
                        : 'Tube SOB/EOB CSV'}
                  </button>
                  <button
                    type="button"
                    onClick={() => exportJointCSV(jointInput, jointResult, unit)}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                    Joint Offsets CSV
                  </button>
                  {bracketInput && bracketResult && (
                    <button
                      type="button"
                      onClick={() => exportBracketCSV(bracketInput, bracketResult, unit)}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                      Bracket Cut CSV
                    </button>
                  )}
                  {rollingInput && rollingResult && (
                    <button
                      type="button"
                      onClick={() => exportRollingCSV(rollingInput, rollingResult, unit)}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                      Rolling Setup CSV
                    </button>
                  )}
                  {shrinkStretchInput && shrinkStretchResult && (
                    <button
                      type="button"
                      onClick={() => exportShrinkStretchCSV(shrinkStretchInput, shrinkStretchResult, unit)}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                      Shrink/Stretch CSV
                    </button>
                  )}
                  {panelFormingInput && panelFormingResult && (
                    <button
                      type="button"
                      onClick={() => exportPanelFormingCSV(panelFormingInput, panelFormingResult, unit)}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                      Panel Forming CSV
                    </button>
                  )}
                  {toolMakingInput && toolMakingResult && (
                    <button
                      type="button"
                      onClick={() => exportToolMakingCSV(toolMakingInput, toolMakingResult, unit)}
                      className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                      Tooling BOM CSV
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-slate-500">
            Verify scale bar on 1:1 printouts before cutting metal.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-300 rounded-md cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
