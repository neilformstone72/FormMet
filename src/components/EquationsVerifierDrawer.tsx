import React, { useState } from 'react';
import { BookOpenCheck, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import { EquationClassification, VerifiedEquationItem } from '../utils/equationsCatalog';

interface EquationsVerifierDrawerProps {
  title?: string;
  subtitle?: string;
  equations: VerifiedEquationItem[];
  theme?: 'light' | 'dark';
  defaultOpen?: boolean;
}

const BADGE_LIGHT: Record<EquationClassification, { label: string; cls: string }> = {
  analytical: {
    label: 'Analytical',
    cls: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  standard: {
    label: 'Standard',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  calibrated: {
    label: 'Shop-Calibrated',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

const BADGE_DARK: Record<EquationClassification, { label: string; cls: string }> = {
  analytical: {
    label: 'Analytical',
    cls: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  },
  standard: {
    label: 'Standard',
    cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  calibrated: {
    label: 'Shop-Calibrated',
    cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
};

export const EquationsVerifierDrawer: React.FC<EquationsVerifierDrawerProps> = ({
  title = 'Equations & Engineering Standards Verifier',
  subtitle = 'Live symbolic formulas, substituted inputs, and governing citations',
  equations,
  theme = 'light',
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const isDark = theme === 'dark';

  if (equations.length === 0) return null;

  const badges = isDark ? BADGE_DARK : BADGE_LIGHT;

  return (
    <div
      className={`rounded-lg border overflow-hidden no-print ${
        isDark
          ? 'bg-slate-900/90 border-slate-800 text-slate-200'
          : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
          isDark ? 'hover:bg-slate-800/70' : 'hover:bg-slate-50'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <BookOpenCheck
            className={`w-4 h-4 shrink-0 ${isDark ? 'text-blue-400' : 'text-blue-600'}`}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold">{title}</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 text-slate-300'
                    : 'bg-slate-100 border-slate-200 text-slate-600'
                }`}
              >
                {equations.length} live equations
              </span>
            </div>
            <p className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {subtitle}
            </p>
          </div>
        </div>
        <span className={`shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {open && (
        <div
          className={`border-t divide-y ${
            isDark ? 'border-slate-800 divide-slate-800' : 'border-slate-200 divide-slate-100'
          }`}
        >
          {equations.map((eq) => {
            const b = badges[eq.classification];
            return (
              <div key={eq.id} className="px-4 py-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">{eq.name}</span>
                    <span
                      className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${b.cls}`}
                    >
                      {b.label}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-mono font-bold tabular-nums ${
                      isDark ? 'text-emerald-400' : 'text-blue-700'
                    }`}
                  >
                    {eq.resultDisplay}
                  </span>
                </div>

                <div
                  className={`font-mono text-[11px] px-2.5 py-1.5 rounded border ${
                    isDark
                      ? 'bg-slate-950 border-slate-800 text-slate-200'
                      : 'bg-slate-50 border-slate-200/80 text-slate-800'
                  }`}
                >
                  <div>{eq.formula}</div>
                  <div
                    className={`mt-0.5 text-[10.5px] ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    ↳ {eq.substitution}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                  <span
                    className={`inline-flex items-center gap-1 ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    <ShieldCheck className="w-3 h-3 text-emerald-500" />
                    Source: {eq.standard}
                  </span>
                  {eq.note && (
                    <span className={isDark ? 'text-amber-300' : 'text-amber-700'}>{eq.note}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
