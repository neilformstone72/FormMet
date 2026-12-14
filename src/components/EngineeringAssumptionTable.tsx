import React from 'react';
import { AlertTriangle, CheckCircle2, ClipboardList } from 'lucide-react';
import type { EngineeringAssumptionRow } from '../types/engineering';

interface EngineeringAssumptionTableProps {
  title?: string;
  rows: EngineeringAssumptionRow[];
  verified: boolean;
  onToggleVerified: (next: boolean) => void;
}

export const EngineeringAssumptionTable: React.FC<EngineeringAssumptionTableProps> = ({
  title = 'SI Parameter & Assumption Audit Table (ISO / DIN / SAE)',
  rows,
  verified,
  onToggleVerified,
}) => {
  const assumedCount = rows.filter((r) => r.source === 'assumed').length;

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div
        className={`px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b ${
          verified
            ? 'bg-emerald-50 border-emerald-200'
            : 'bg-amber-50 border-amber-200'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {verified ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          )}
          <div className="text-xs font-semibold text-slate-900">
            {title}
            <span
              className={`ml-2 font-normal ${
                verified ? 'text-emerald-800' : 'text-amber-900'
              }`}
            >
              {verified
                ? 'All boundary conditions & tolerances confirmed.'
                : `${assumedCount} boundary/material parameter${assumedCount === 1 ? '' : 's'} using ISA/SAE defaults — review before fabrication.`}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onToggleVerified(!verified)}
          className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
            verified
              ? 'bg-emerald-700 text-white hover:bg-emerald-800'
              : 'bg-amber-600 text-white hover:bg-amber-700'
          }`}
        >
          {verified ? 'Parameters Verified ✓' : 'Confirm Parameters'}
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-2 px-3 font-semibold flex items-center gap-1.5">
                <ClipboardList className="w-3.5 h-3.5 text-slate-400" />
                Parameter
              </th>
              <th className="py-2 px-3 font-semibold">Symbol</th>
              <th className="py-2 px-3 font-semibold">Value</th>
              <th className="py-2 px-3 font-semibold">SI Unit</th>
              <th className="py-2 px-3 font-semibold">Standard</th>
              <th className="py-2 px-3 font-semibold text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={`${row.parameter}-${row.symbol}`} className="hover:bg-slate-50/70">
                <td className="py-1.5 px-3 font-medium text-slate-800">{row.parameter}</td>
                <td className="py-1.5 px-3 font-mono text-slate-600">{row.symbol}</td>
                <td className="py-1.5 px-3 font-mono tabular-nums text-slate-900">{row.value}</td>
                <td className="py-1.5 px-3 font-mono text-slate-600">{row.siUnit}</td>
                <td className="py-1.5 px-3 text-slate-600">{row.standard}</td>
                <td className="py-1.5 px-3 text-right">
                  <span
                    className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-medium ${
                      row.source === 'verified'
                        ? 'bg-emerald-100 text-emerald-800'
                        : row.source === 'constant'
                          ? 'bg-slate-100 text-slate-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {row.source === 'verified'
                      ? 'Verified'
                      : row.source === 'constant'
                        ? 'Constant'
                        : 'Default Assumed'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
