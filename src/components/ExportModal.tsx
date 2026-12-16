import React, { useEffect, useState } from 'react';
import {
  Archive,
  BookOpen,
  Camera,
  Download,
  FileCode2,
  FileSpreadsheet,
  FolderKanban,
  Printer,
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
import {
  DEFAULT_WORKSHOP_PACKET_SECTIONS,
  WorkshopPacketSections,
} from '../utils/workshopBuildPacketPdf';
import { formatMass } from '../utils/units';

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
}) => {
  const [packetSections, setPacketSections] = useState<WorkshopPacketSections>(
    DEFAULT_WORKSHOP_PACKET_SECTIONS
  );
  const [packetExporting, setPacketExporting] = useState(false);
  const [zipExporting, setZipExporting] = useState(false);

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
      <div className="w-full max-w-lg max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
          <h2 id="export-modal-title" className="text-base font-semibold text-slate-900">
            Export Shop Fabrication Files
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <p className="text-xs text-slate-600 leading-relaxed">
            Generate physical 1:1 templates, 2D orthographic &amp; 3D solid CAD files (ISO{' '}
            <span className="font-mono font-semibold text-slate-900">.STEP</span> /{' '}
            <span className="font-mono font-semibold text-slate-900">.IGES</span>, AutoCAD{' '}
            <span className="font-mono font-semibold text-slate-900">.DXF</span> /{' '}
            <span className="font-mono font-semibold text-slate-900">.DWG</span>, Adobe Illustrator{' '}
            <span className="font-mono font-semibold text-slate-900">.AI</span>), or shop-floor coordinate tables in{' '}
            <span className="font-mono font-semibold text-slate-900">{unit}</span> units.
          </p>

          {/* Printable Workshop Build Packet (Combined Multi-Page Shop PDF) */}
          <div className="border border-slate-300 bg-slate-50/70 rounded-md p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <FolderKanban className="w-4 h-4 text-blue-600 shrink-0" />
                  Printable Workshop Build Packet
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Bundle{' '}
                  <span className="font-medium text-slate-900">
                    {activeCarProfile?.name || cageInput?.projectName || 'active build'}
                  </span>{' '}
                  cut lists, bend charts, tube cope wraps, and drawings into one shop-floor PDF.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                {selectedPacketCount} / 7 sections
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-slate-700">
              {(
                [
                  ['coverAndVehicleSpec', 'Car Spec & Cover'],
                  ['cageCutListAndNesting', 'Cut List & Stick Nesting'],
                  ['tubeBendChart', 'Tube Bend Charts'],
                  ['jointCopeWrap', 'Joint Cope Wraps'],
                  ['bracketDrawing', 'Bracket Drawings'],
                  ['sheetAndRolling', 'Sheet & Rolling Blanks'],
                  ['signOffChecklist', 'Shop Sign-Off Sheet'],
                ] as Array<[keyof WorkshopPacketSections, string]>
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="inline-flex items-center gap-2 cursor-pointer select-none py-0.5"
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
                Includes vector drawings, scale bars, and page numbering ({unit === 'in' ? 'US Letter' : 'A4'}).
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={zipExporting}
                  onClick={handleExportCompleteZip}
                  title="Download a single organised .ZIP containing Dossier, JSON Manifest, Build Packet PDF, Kerf-Compensated Nested DXFs, 2D Flat DXFs, 3D STEP Solids, and Parametric CAD Scripts"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Archive className="w-3.5 h-3.5" />
                  {zipExporting ? 'Packaging .ZIP…' : 'Complete Build Pack (.ZIP)'}
                </button>
                <button
                  type="button"
                  disabled={selectedPacketCount === 0 || packetExporting}
                  onClick={handleExportWorkshopPacket}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                  {packetExporting ? 'Building PDF…' : 'Build Packet PDF'}
                </button>
              </div>
            </div>
          </div>

          {/* Sheet Bending Exports */}
          <div className="border border-slate-200 rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">
                Sheet Metal Flat &amp; Formed 3D
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {sheetResult.totalFlatLength.toFixed(2)} × {sheetInput.bendWidth.toFixed(1)} {unit}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
              <button
                type="button"
                onClick={() => exportSheetCAD(sheetInput, sheetResult, unit, '2d', 'dxf')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                2D DXF
              </button>
              <button
                type="button"
                onClick={() => exportSheetCAD(sheetInput, sheetResult, unit, '2d', 'dwg')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                2D DWG
              </button>
              <button
                type="button"
                onClick={() => exportSheetCAD(sheetInput, sheetResult, unit, '2d', 'ai')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                title="Export 1:1 layered Adobe Illustrator (.ai) vector pattern"
              >
                <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                2D .AI
              </button>
              <button
                type="button"
                onClick={() => exportSheetCAD(sheetInput, sheetResult, unit, '3d', 'dxf')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                3D DXF
              </button>
              <button
                type="button"
                onClick={() => exportSheetCAD(sheetInput, sheetResult, unit, '3d', 'dwg')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                3D DWG
              </button>
              <button
                type="button"
                onClick={() => exportSheetStepIges(sheetInput, sheetResult, unit, 'step')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"
                title="Export ISO 10303-21 STEP AP214 3D analytical formed sheet solid (.step)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                3D STEP
              </button>
              <button
                type="button"
                onClick={() => exportSheetStepIges(sheetInput, sheetResult, unit, 'iges')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"
                title="Export IGES 5.3 3D exact NURBS formed sheet solid (.igs)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                3D IGES
              </button>
            </div>
          </div>

          {/* Plate & Sheet Rolling Flat Template & 3D Shell Exports */}
          {rollingInput && rollingResult && (
            <div className="border border-slate-200 rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {rollingInput.profileType === 'cone'
                    ? 'Rolled Cone Flat Template & 3D Shell'
                    : 'Plate Rolling Flat Template & 3D Shell'}
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  Blank {rollingResult.blankWidth.toFixed(1)} × {rollingResult.blankHeight.toFixed(1)} {unit}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => exportRollingTemplatePDF(rollingInput, rollingResult, unit, '1to1')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  1:1 Template PDF
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingTemplatePDF(rollingInput, rollingResult, unit, 'fit-page')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Fit-to-Page PDF
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingFlatSVG(rollingInput, rollingResult, unit)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  1:1 SVG
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingCAD(rollingInput, rollingResult, unit, '2d', 'dxf')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                  2D DXF
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingCAD(rollingInput, rollingResult, unit, '2d', 'dwg')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                  2D DWG
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingCAD(rollingInput, rollingResult, unit, '2d', 'ai')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export 1:1 layered Adobe Illustrator (.ai) vector pattern"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                  2D .AI
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingCAD(rollingInput, rollingResult, unit, '3d', 'dxf')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                  3D DXF
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingCAD(rollingInput, rollingResult, unit, '3d', 'dwg')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                  3D DWG
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingStepIges(rollingInput, rollingResult, unit, 'step')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export ISO 10303-21 STEP AP214 3D rolled shell solid (.step)"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                  3D STEP
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingStepIges(rollingInput, rollingResult, unit, 'iges')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export IGES 5.3 3D exact NURBS rolled shell (.igs)"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                  3D IGES
                </button>
                <button
                  type="button"
                  onClick={() => exportRollingCSV(rollingInput, rollingResult, unit)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                  Rolling Setup CSV
                </button>
              </div>
            </div>
          )}

          {/* Jaw Shrinker / Stretcher Flat Strip & 1:1 Sweep Exports */}
          {shrinkStretchInput && shrinkStretchResult && (
            <div className="border border-slate-200 rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  Jaw Shrinker / Stretcher Blank &amp; 3D Profile
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  Strip {shrinkStretchResult.flatStripCutLength.toFixed(1)} ×{' '}
                  {shrinkStretchResult.flatStripWidth.toFixed(1)} {unit}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchTemplatePDF(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit,
                      '1to1'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  1:1 Template PDF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchTemplatePDF(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit,
                      'fit-page'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Fit-to-Page PDF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchFlatSVG(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  1:1 SVG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchCAD(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit,
                      '2d',
                      'dxf'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                  2D DXF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchCAD(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit,
                      '2d',
                      'dwg'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                  2D DWG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchCAD(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit,
                      '2d',
                      'ai'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export 1:1 layered Adobe Illustrator (.ai) vector pattern"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                  2D .AI
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchCAD(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit,
                      '3d',
                      'dxf'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                  3D DXF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchCAD(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit,
                      '3d',
                      'dwg'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                  3D DWG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchStepIges(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit,
                      'step'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export ISO 10303-21 STEP AP214 3D curved profile solid (.step)"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                  3D STEP
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchStepIges(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit,
                      'iges'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export IGES 5.3 3D NURBS curved profile (.igs)"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                  3D IGES
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportShrinkStretchCSV(
                      shrinkStretchInput,
                      shrinkStretchResult,
                      unit
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                  Jaw Setup CSV
                </button>
              </div>
            </div>
          )}

          {/* Panel Forming (Beads, Dimples, Joggles) Exports */}
          {panelFormingInput && panelFormingResult && (
            <div className="border border-slate-200 rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  Panel Forming Blank &amp; 3D Profile
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  {panelFormingResult.cutWidth.toFixed(1)} ×{' '}
                  {panelFormingResult.cutLength.toFixed(1)} {unit}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingTemplatePDF(
                      panelFormingInput,
                      panelFormingResult,
                      unit,
                      '1to1'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  1:1 Template PDF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingTemplatePDF(
                      panelFormingInput,
                      panelFormingResult,
                      unit,
                      'fit-page'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Fit-to-Page PDF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingFlatSVG(
                      panelFormingInput,
                      panelFormingResult,
                      unit
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  1:1 SVG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingCAD(
                      panelFormingInput,
                      panelFormingResult,
                      unit,
                      '2d',
                      'dxf'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                  2D DXF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingCAD(
                      panelFormingInput,
                      panelFormingResult,
                      unit,
                      '2d',
                      'dwg'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                  2D DWG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingCAD(
                      panelFormingInput,
                      panelFormingResult,
                      unit,
                      '2d',
                      'ai'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export 1:1 layered Adobe Illustrator (.ai) vector pattern"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                  2D .AI
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingCAD(
                      panelFormingInput,
                      panelFormingResult,
                      unit,
                      '3d',
                      'dxf'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                  3D DXF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingCAD(
                      panelFormingInput,
                      panelFormingResult,
                      unit,
                      '3d',
                      'dwg'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                  3D DWG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingStepIges(
                      panelFormingInput,
                      panelFormingResult,
                      unit,
                      'step'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export ISO 10303-21 STEP AP214 3D formed panel solid (.step)"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                  3D STEP
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingStepIges(
                      panelFormingInput,
                      panelFormingResult,
                      unit,
                      'iges'
                    )
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export IGES 5.3 3D NURBS formed panel (.igs)"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                  3D IGES
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportPanelFormingCSV(panelFormingInput, panelFormingResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                  Panel Setup CSV
                </button>
              </div>
            </div>
          )}

          {/* Bracket & Gusset Designer Exports */}
          {bracketInput && bracketResult && (
            <div className="border border-slate-200 rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  Bracket &amp; Gusset Cut Blank &amp; 3D
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  {bracketResult.flatBlankWidth.toFixed(1)} ×{' '}
                  {bracketResult.flatBlankHeight.toFixed(1)} {unit} (Qty{' '}
                  {bracketInput.quantity})
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportBracketTemplatePDF(bracketInput, bracketResult, unit, '1to1')
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  1:1 Template PDF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketTemplatePDF(bracketInput, bracketResult, unit, 'fit-page')
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Fit-to-Page PDF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketFlatSVG(bracketInput, bracketResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  1:1 SVG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketCAD(bracketInput, bracketResult, unit, '2d', 'dxf')
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                  2D DXF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketCAD(bracketInput, bracketResult, unit, '2d', 'dwg')
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                  2D DWG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketCAD(bracketInput, bracketResult, unit, '2d', 'ai')
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export 1:1 layered Adobe Illustrator (.ai) vector pattern"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                  2D .AI
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketCAD(bracketInput, bracketResult, unit, '3d', 'dxf')
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                  3D DXF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketCAD(bracketInput, bracketResult, unit, '3d', 'dwg')
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                  3D DWG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketStepIges(bracketInput, bracketResult, unit, 'step')
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export ISO 10303-21 STEP AP214 3D solid B-Rep (.step)"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                  3D STEP
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketStepIges(bracketInput, bracketResult, unit, 'iges')
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export IGES 5.3 3D NURBS & trimmed surface CAD (.igs)"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                  3D IGES
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportBracketCSV(bracketInput, bracketResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                  Bracket Cut CSV
                </button>
              </div>
            </div>
          )}

          {/* Joint Profiling Exports */}
          <div className="border border-slate-200 rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">
                {jointResult.dualEndEnabled
                  ? 'Dual-End Compound Brace Cope'
                  : 'Joint Cope Wrap & 3D Saddle'}
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {jointResult.dualEndEnabled
                  ? `Tip-to-Tip ${(jointResult.tipToTipLength ?? 0).toFixed(2)} ${unit} · Clock ${jointInput.endBRotationDeg ?? 0}°`
                  : `Perim ${jointResult.branchPerimeter.toFixed(2)} ${unit} · ${jointInput.intersectionAngleDeg}°`}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
              <button
                type="button"
                onClick={() => exportJointCAD(jointInput, jointResult, unit, '2d', 'dxf')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                2D Wrap DXF
              </button>
              <button
                type="button"
                onClick={() => exportJointCAD(jointInput, jointResult, unit, '2d', 'dwg')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                2D Wrap DWG
              </button>
              <button
                type="button"
                onClick={() => exportJointCAD(jointInput, jointResult, unit, '2d', 'ai')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                title="Export 1:1 layered Adobe Illustrator (.ai) cope template"
              >
                <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                2D Wrap .AI
              </button>
              <button
                type="button"
                onClick={() => exportJointCAD(jointInput, jointResult, unit, '3d', 'dxf')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                3D Joint DXF
              </button>
              <button
                type="button"
                onClick={() => exportJointCAD(jointInput, jointResult, unit, '3d', 'dwg')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                3D Joint DWG
              </button>
              <button
                type="button"
                onClick={() => exportJointStepIges(jointInput, jointResult, unit, 'step')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"
                title="Export ISO 10303-21 STEP AP214 3D coped tube assembly (.step)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                3D Joint STEP
              </button>
              <button
                type="button"
                onClick={() => exportJointStepIges(jointInput, jointResult, unit, 'iges')}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"
                title="Export IGES 5.3 3D NURBS coped tube assembly (.igs)"
              >
                <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                3D Joint IGES
              </button>
              <button
                type="button"
                onClick={() => exportJointCSV(jointInput, jointResult, unit)}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                Offsets CSV
              </button>
            </div>
          </div>

          {/* Tube Bending Exports */}
          <div className="border border-slate-200 rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">
                {tubeResult.fabMethod === 'preformed-weld'
                  ? 'Pre-Formed Bend Weld & 3D CAD'
                  : tubeResult.fabMethod === 'pie-cut'
                    ? 'Pie-Cut Tube Schedule & 3D CAD'
                    : 'Tube Bend Routing & 3D CAD'}
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {tubeResult.fabMethod === 'preformed-weld' && tubeResult.preformedPlan
                  ? `${tubeResult.preformedPlan.stockUnitsNeeded}×${tubeResult.preformedPlan.stockAngleDeg}° bends · ${tubeResult.preformedPlan.totalWeldJoints} welds`
                  : tubeResult.fabMethod === 'pie-cut' && tubeResult.pieCutPlan
                    ? `${tubeResult.pieCutPlan.totalPiePieces} pie slices · ${tubeResult.pieCutPlan.totalWeldJoints} welds`
                    : `Cut ${tubeResult.totalCutLength.toFixed(2)} ${unit} · ${tubeResult.bends.length} bends`}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {tubeInput && (
                <>
                  <button
                    type="button"
                    onClick={() => exportTubeRoutingPDF(tubeInput, tubeResult, unit)}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Fit-to-Page PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => exportTubeCAD(tubeInput, tubeResult, unit, '2d', 'dxf')}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                    2D Views DXF
                  </button>
                  <button
                    type="button"
                    onClick={() => exportTubeCAD(tubeInput, tubeResult, unit, '2d', 'dwg')}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                    2D Views DWG
                  </button>
                  <button
                    type="button"
                    onClick={() => exportTubeCAD(tubeInput, tubeResult, unit, '2d', 'ai')}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                    title="Export 1:1 layered Adobe Illustrator (.ai) orthographic routing"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                    2D Views .AI
                  </button>
                  <button
                    type="button"
                    onClick={() => exportTubeCAD(tubeInput, tubeResult, unit, '3d', 'dxf')}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                    3D Tube DXF
                  </button>
                  <button
                    type="button"
                    onClick={() => exportTubeCAD(tubeInput, tubeResult, unit, '3d', 'dwg')}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                    3D Tube DWG
                  </button>
                  <button
                    type="button"
                    onClick={() => exportTubeStepIges(tubeInput, tubeResult, unit, 'step')}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"
                    title="Export ISO 10303-21 STEP AP214 3D hollow tube solid (.step)"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                    3D Tube STEP
                  </button>
                  <button
                    type="button"
                    onClick={() => exportTubeStepIges(tubeInput, tubeResult, unit, 'iges')}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"
                    title="Export IGES 5.3 3D NURBS hollow tube (.igs)"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                    3D Tube IGES
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => exportTubeCSV(tubeResult, unit)}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                {tubeResult.fabMethod === 'preformed-weld'
                  ? 'Cut List CSV'
                  : tubeResult.fabMethod === 'pie-cut'
                    ? 'Pie Cut CSV'
                    : 'SOB / EOB CSV'}
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5 text-blue-600" />
                Print{' '}
                {activeTab === 'joint'
                  ? 'Cope'
                  : activeTab === 'rolling'
                    ? 'Rolling'
                    : activeTab === 'shrink-stretch'
                      ? 'Shrink/Stretch'
                      : activeTab === 'panel-forming'
                        ? 'Panel'
                        : activeTab === 'brackets'
                          ? 'Bracket'
                          : activeTab === 'torque'
                            ? 'Torque'
                            : activeTab === 'welding'
                              ? 'Welding'
                              : activeTab === 'drilling'
                                ? 'Drilling'
                                : activeTab === 'wiring'
                                  ? 'Wiring'
                                  : activeTab === 'suspension'
                                    ? 'Suspension'
                                    : activeTab === 'tool-making'
                                      ? 'Tooling'
                                      : activeTab === 'tube'
                                        ? 'Tube'
                                        : activeTab === 'cage'
                                          ? 'Cage'
                                          : 'Bend'}{' '}
                Sheet
              </button>
            </div>
          </div>

          {/* Rollcage / Chassis Assembly Workbook, CAD & Master Cut List */}
          {cageInput && cageResult && (
            <div className="border border-slate-200 rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 truncate">
                  {cageInput.projectName}
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  {cageResult.members.length} tubes · {cageResult.totalSticksNeeded} sticks ·{' '}
                  {formatMass(cageResult.totalWeightKg, unit, 1)}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => exportCageAssemblyPDF(cageInput, cageResult, unit)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  3-View Fit PDF
                </button>
                <button
                  type="button"
                  onClick={() => exportCageCAD(cageInput, cageResult, unit, '2d', 'dxf')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-blue-600" />
                  2D Views DXF
                </button>
                <button
                  type="button"
                  onClick={() => exportCageCAD(cageInput, cageResult, unit, '2d', 'dwg')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                  2D Views DWG
                </button>
                <button
                  type="button"
                  onClick={() => exportCageCAD(cageInput, cageResult, unit, '2d', 'ai')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export 1:1 layered Adobe Illustrator (.ai) 3-view drawing"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                  2D Views .AI
                </button>
                <button
                  type="button"
                  onClick={() => exportCageCAD(cageInput, cageResult, unit, '3d', 'dxf')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-600" />
                  3D Frame DXF
                </button>
                <button
                  type="button"
                  onClick={() => exportCageCAD(cageInput, cageResult, unit, '3d', 'dwg')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-700" />
                  3D Frame DWG
                </button>
                <button
                  type="button"
                  onClick={() => exportCageStepIges(cageInput, cageResult, unit, 'step')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export ISO 10303-21 STEP AP214 multi-body 3D assembly (.step)"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-teal-700" />
                  3D Frame STEP
                </button>
                <button
                  type="button"
                  onClick={() => exportCageStepIges(cageInput, cageResult, unit, 'iges')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export IGES 5.3 3D NURBS multi-level assembly (.igs)"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-cyan-700" />
                  3D Frame IGES
                </button>
                <button
                  type="button"
                  onClick={() => exportCageCutListCSV(cageInput, cageResult, unit)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" />
                  Master Cut CSV
                </button>
                <button
                  type="button"
                  onClick={() => void exportCageWorkbookPDF(cageInput, cageResult, unit)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Workbook PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const fn = (
                      window as unknown as { __exportCage3DJpeg?: (filename?: string) => void }
                    ).__exportCage3DJpeg;
                    if (typeof fn === 'function') {
                      fn(
                        `${cageInput.projectName || 'FormMet-Rollcage'}-3D-Model.jpg`
                      );
                    }
                    onClose();
                  }}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-md cursor-pointer whitespace-nowrap shadow-xs"
                  title="Export 3D Model visual representation as JPEG (Model only, no text overlays)"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Model JPEG
                </button>
              </div>
            </div>
          )}

          {/* Tool Making (Fabrication Machines, Dies, Broaching & Clamps) Exports */}
          {toolMakingInput && toolMakingResult && (
            <div className="border border-slate-200 rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  {toolMakingResult.extendedSummary
                    ? `Tool Making: ${toolMakingResult.extendedSummary.title}`
                    : toolMakingInput.toolId === 'sheet-metal-folder'
                      ? 'Tool Making: Sheet Metal Folder (Box & Pan)'
                      : toolMakingInput.toolId === 'ring-roller'
                        ? 'Tool Making: 3-Roll Ring & Tube Roller'
                        : toolMakingInput.toolId === 'english-wheel'
                          ? 'Tool Making: English Wheel Planishing Frame'
                          : toolMakingInput.toolId === 'tube-notcher'
                            ? 'Tool Making: Hole-Saw Tube Notcher'
                            : toolMakingInput.toolId === 't-slot-clamps'
                              ? 'Tool Making: T-Slot Clamps & Toe Dogs'
                              : toolMakingInput.toolId === 'broaching-guide'
                                ? 'Tool Making: Broaching & Shim Guide'
                                : toolMakingInput.toolId === 'joggling-dies'
                                  ? 'Tool Making: Joggling Dies'
                                  : toolMakingInput.toolId === 'bead-forming-dies'
                                    ? 'Tool Making: Bead Forming Dies'
                                    : 'Tool Making: Shrinker / Stretcher Jaws'}
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {toolMakingResult.extendedSummary
                    ? toolMakingResult.extendedSummary.exportSummary
                    : toolMakingInput.toolId === 'sheet-metal-folder' &&
                        toolMakingResult.sheetFolderSummary
                      ? `${toolMakingResult.sheetFolderSummary.bendWidth}×${toolMakingResult.sheetFolderSummary.maxSheetThickness} ${unit} · Bow ${toolMakingResult.sheetFolderSummary.leafCenterDeflection} ${unit}`
                      : toolMakingInput.toolId === 'ring-roller' &&
                          toolMakingResult.ringRollerSummary
                        ? `Min Ring Ø${toolMakingResult.ringRollerSummary.minAchievableRingDia} ${unit} · FOS ${toolMakingResult.ringRollerSummary.shaftBendingSafety}×`
                        : toolMakingInput.toolId === 'english-wheel' &&
                            toolMakingResult.englishWheelSummary
                          ? `${toolMakingResult.englishWheelSummary.throatDepth}×${toolMakingResult.englishWheelSummary.throatHeight} ${unit} · Spread ${toolMakingResult.englishWheelSummary.frameTipDeflection} ${unit}`
                          : toolMakingInput.toolId === 'tube-notcher' &&
                              toolMakingResult.tubeNotcherSummary
                            ? `${toolMakingResult.tubeNotcherSummary.cutAngleDeg}° Swivel${
                                toolMakingResult.tubeNotcherSummary.compoundEnabled
                                  ? ` + ${toolMakingResult.tubeNotcherSummary.compoundAngleDeg}° Tilt`
                                  : ''
                              } · Steel ${toolMakingResult.tubeNotcherSummary.recommendedHoleSawRpmSteel} RPM`
                            : toolMakingInput.toolId === 't-slot-clamps' &&
                                toolMakingResult.tslotSummary
                              ? `${toolMakingResult.tslotSummary.studThreadLabel} · FOS ${toolMakingResult.tslotSummary.safetyFactorVsCut}×`
                              : toolMakingInput.toolId === 'broaching-guide' &&
                                  toolMakingResult.broachSummary
                                ? `Pilot ${toolMakingResult.broachSummary.nearestMetricDrill} · ${toolMakingResult.broachSummary.totalPasses} passes`
                                : `${toolMakingInput.cartridgeWidth}×${toolMakingInput.cartridgeDepth} ${unit} · ${toolMakingResult.heatTreatJaw.targetHrc}`}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void exportToolMakingPDF(toolMakingInput, toolMakingResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] leading-tight font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md cursor-pointer text-center"
                >
                  <Printer className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Blueprint &amp;
                    <br />
                    Shop PDF
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportToolMakingBlueprintSVG(toolMakingInput, toolMakingResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  Blueprint SVG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportToolMakingDXF(toolMakingInput, toolMakingResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-indigo-600" />
                  2D DXF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportToolMakingAI(toolMakingInput, toolMakingResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  title="Export 1:1 layered Adobe Illustrator (.ai) tooling pattern"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-orange-600" />
                  2D .AI
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportToolMakingCSV(toolMakingInput, toolMakingResult, unit)
                  }
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md cursor-pointer whitespace-nowrap sm:col-span-2"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  BOM &amp; Ops CSV
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-300 rounded-md cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
