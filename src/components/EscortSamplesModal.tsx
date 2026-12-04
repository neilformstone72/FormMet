import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Box,
  Crosshair,
  Layers,
  Spline,
  X,
} from 'lucide-react';
import { BUILD_GUIDE_PACKS, BuildGuideId } from '../data/buildGuideSamples';
import {
  CageTemplateId,
  JointProfileInput,
  SheetBendInput,
  TubeBendInput,
  UnitSystem,
} from '../types/engineering';

interface EscortSamplesModalProps {
  isOpen: boolean;
  onClose: () => void;
  unit: UnitSystem;
  onLoadGuideCage: (templateId: CageTemplateId) => void;
  onLoadSheetSample: (input: SheetBendInput) => void;
  onLoadTubeSample: (input: TubeBendInput) => void;
  onLoadJointSample: (input: JointProfileInput) => void;
}

const ACCENT_PILL: Record<string, string> = {
  blue: 'bg-blue-600 text-white border-blue-600',
  red: 'bg-red-600 text-white border-red-600',
  emerald: 'bg-emerald-600 text-white border-emerald-600',
  amber: 'bg-amber-600 text-white border-amber-600',
};

const ACCENT_BANNER: Record<string, string> = {
  blue: 'border-blue-200 bg-blue-50/70 hover:bg-blue-50 hover:border-blue-400',
  red: 'border-red-200 bg-red-50/70 hover:bg-red-50 hover:border-red-400',
  emerald: 'border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50 hover:border-emerald-400',
  amber: 'border-amber-200 bg-amber-50/70 hover:bg-amber-50 hover:border-amber-400',
};

const ACCENT_BADGE: Record<string, string> = {
  blue: 'text-blue-800 bg-blue-100',
  red: 'text-red-800 bg-red-100',
  emerald: 'text-emerald-800 bg-emerald-100',
  amber: 'text-amber-900 bg-amber-100',
};

const ACCENT_BTN: Record<string, string> = {
  blue: 'bg-blue-600',
  red: 'bg-red-600',
  emerald: 'bg-emerald-600',
  amber: 'bg-amber-600',
};

export const EscortSamplesModal: React.FC<EscortSamplesModalProps> = ({
  isOpen,
  onClose,
  unit,
  onLoadGuideCage,
  onLoadSheetSample,
  onLoadTubeSample,
  onLoadJointSample,
}) => {
  const [activeGuideId, setActiveGuideId] = useState<BuildGuideId>('peugeot-205-pts');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activePack =
    BUILD_GUIDE_PACKS.find((g) => g.id === activeGuideId) ?? BUILD_GUIDE_PACKS[0];
  const totalCount = BUILD_GUIDE_PACKS.reduce(
    (sum, g) => sum + 1 + g.sheetSamples.length + g.tubeSamples.length + g.jointSamples.length,
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="build-guides-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
            <div>
              <h2
                id="build-guides-modal-title"
                className="text-base font-semibold text-slate-900"
              >
                Rally &amp; Track Build Guide Sample Library ({totalCount} Drawings)
              </h2>
              <p className="text-xs text-slate-500">
                Peugeot 205 PTS · Spec Miata SCCA/NASA · Haynes Roadster IRS · Ford Escort Gr.4 ({unit})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Build Guide Samples"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Guide Selector Tabs */}
        <div className="px-5 py-3 border-b border-slate-200 bg-white flex flex-wrap gap-2 shrink-0">
          {BUILD_GUIDE_PACKS.map((pack) => {
            const isActive = pack.id === activePack.id;
            const partCount =
              1 +
              pack.sheetSamples.length +
              pack.tubeSamples.length +
              pack.jointSamples.length;
            return (
              <button
                key={pack.id}
                type="button"
                onClick={() => setActiveGuideId(pack.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer flex items-center gap-2 ${
                  isActive
                    ? ACCENT_PILL[pack.accentColor]
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>{pack.shortName}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.25 rounded ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  {partCount}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Guide Content */}
        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Active Guide Header */}
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{activePack.title}</h3>
              <p className="text-xs text-slate-500">{activePack.subtitle}</p>
            </div>
            <span className="text-[11px] font-mono text-slate-500">{activePack.sourceRef}</span>
          </div>

          {/* 1. Complete 3D Cage / Spaceframe Assembly */}
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Box className="w-3.5 h-3.5 text-blue-600" />
              Complete 3D Rollcage &amp; Chassis Assembly
            </div>
            <button
              type="button"
              onClick={() => {
                onLoadGuideCage(activePack.cageTemplateId);
                onClose();
              }}
              className={`w-full text-left border rounded-md p-3.5 transition-colors cursor-pointer flex items-center justify-between gap-4 ${ACCENT_BANNER[activePack.accentColor]}`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {activePack.cageTitle}
                  </span>
                  {activePack.cageHighlights.map((tag) => (
                    <span
                      key={tag}
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${ACCENT_BADGE[activePack.accentColor]}`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {activePack.cageDescription}
                </p>
              </div>
              <span
                className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white rounded-md ${ACCENT_BTN[activePack.accentColor]}`}
              >
                Open in Cage Builder
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          </section>

          {/* 2. Sheet Metal Parts & Brackets */}
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Layers className="w-3.5 h-3.5 text-blue-600" />
              Sheet Bending &amp; Bracket Samples ({activePack.sheetSamples.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {activePack.sheetSamples.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onLoadSheetSample(s.build(unit));
                    onClose();
                  }}
                  className="text-left border border-slate-200 hover:border-blue-400 hover:bg-slate-50 rounded-md p-3 transition-colors cursor-pointer flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">{s.label}</span>
                      <span className="text-[10px] font-mono text-slate-500 shrink-0">
                        {s.sectionRef}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                      {s.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-end text-[11px] font-medium text-blue-600">
                    Load in Sheet Bending
                    <ArrowRight className="w-3 h-3 ml-1" />
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* 3. Bent Tube Drawings */}
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Spline className="w-3.5 h-3.5 text-blue-600" />
              Tube Bending Samples ({activePack.tubeSamples.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {activePack.tubeSamples.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onLoadTubeSample(s.build(unit));
                    onClose();
                  }}
                  className="text-left border border-slate-200 hover:border-blue-400 hover:bg-slate-50 rounded-md p-3 transition-colors cursor-pointer flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">{s.label}</span>
                      <span className="text-[10px] font-mono text-slate-500 shrink-0">
                        {s.sectionRef}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                      {s.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-end text-[11px] font-medium text-blue-600">
                    Load in Tube Bending
                    <ArrowRight className="w-3 h-3 ml-1" />
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* 4. Coped / Mitered Joint Templates */}
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Crosshair className="w-3.5 h-3.5 text-blue-600" />
              Joint Profiling &amp; 1:1 Cope Templates ({activePack.jointSamples.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {activePack.jointSamples.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onLoadJointSample(s.build(unit));
                    onClose();
                  }}
                  className="text-left border border-slate-200 hover:border-blue-400 hover:bg-slate-50 rounded-md p-3 transition-colors cursor-pointer flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">{s.label}</span>
                      <span className="text-[10px] font-mono text-slate-500 shrink-0">
                        {s.sectionRef}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                      {s.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-end text-[11px] font-medium text-blue-600">
                    Load in Joint Profiling
                    <ArrowRight className="w-3 h-3 ml-1" />
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
