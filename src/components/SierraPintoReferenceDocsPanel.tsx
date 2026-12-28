import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Download,
  FileText,
  Gauge,
  Info,
  Search,
  Wrench,
} from 'lucide-react';
import {
  BGH_GEARTECH_SOURCE,
  BGH_TYPE9_SPORTING_SPECS,
  ESCORT_RS2000_MEXICO_NOTES,
  PINTO_CLEARANCE_SPECS,
  PINTO_ENGINE_VARIANTS,
  PINTO_SERVICE_AND_FUEL_SPECS,
  PINTO_TORQUE_SPECS,
  SIERRA_GEARBOX_SERVICE_SPECS,
  SIERRA_HAYNES_METADATA,
  SIERRA_HAYNES_PDF_SRC,
  SIERRA_KEY_PDF_PAGES,
  buildSierraPintoCsv,
  getCalculatedDisplacementCc,
} from '../data/sierraPintoData';

type PintoDocTab = 'variants' | 'torques-clearances' | 'service-gearbox' | 'manual-pdf';

export const SierraPintoReferenceDocsPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PintoDocTab>('variants');
  const [searchQuery, setSearchQuery] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTorques = useMemo(() => {
    if (!normalizedQuery) return PINTO_TORQUE_SPECS;
    return PINTO_TORQUE_SPECS.filter(
      (t) =>
        t.component.toLowerCase().includes(normalizedQuery) ||
        t.applicability.toLowerCase().includes(normalizedQuery) ||
        t.torqueNm.toLowerCase().includes(normalizedQuery) ||
        (t.notes ?? '').toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredClearances = useMemo(() => {
    if (!normalizedQuery) return PINTO_CLEARANCE_SPECS;
    return PINTO_CLEARANCE_SPECS.filter(
      (c) =>
        c.parameter.toLowerCase().includes(normalizedQuery) ||
        c.group.toLowerCase().includes(normalizedQuery) ||
        c.applicability.toLowerCase().includes(normalizedQuery) ||
        c.value.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const handleDownloadCsv = () => {
    const csv = buildSierraPintoCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'haynes-sierra-pinto-and-gearbox-specs.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-4">
      {/* Header Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-slate-900 font-semibold text-base">
            <BookOpen className="w-4 h-4 text-sky-700" />
            <span>{SIERRA_HAYNES_METADATA.title} — SOHC &ldquo;Pinto&rdquo; &amp; Gearbox Reference</span>
          </div>
          <p className="text-xs text-slate-600">
            {SIERRA_HAYNES_METADATA.publisher} ({SIERRA_HAYNES_METADATA.year}) · ISBN{' '}
            <span className="font-mono">{SIERRA_HAYNES_METADATA.isbn}</span> ·{' '}
            {SIERRA_HAYNES_METADATA.pdfPages} pp. PDF scan
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Spec Table (.csv)</span>
          </button>
          <a
            href={SIERRA_HAYNES_PDF_SRC}
            download="Haynes-Ford-Sierra-Service-And-Repair-Manual.pdf"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Download Haynes Manual (.pdf)</span>
          </a>
        </div>
      </div>

      {/* Explicit Missing Chapters Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-semibold">
            Incomplete Scan Notice — Drivetrain Chapters Missing From This PDF
          </div>
          <p className="text-amber-900 leading-relaxed">{SIERRA_HAYNES_METADATA.gapNote}</p>
          <div className="text-[11px] text-amber-800">
            Absent: {SIERRA_HAYNES_METADATA.missingChapters.join(' · ')}. No gearbox ratios,
            clutch dimensions, or shaft torques are derived from this file.
          </div>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('variants')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
            activeTab === 'variants'
              ? 'bg-sky-700 border-sky-700 text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Gauge className="w-3.5 h-3.5" />
          <span>Engine Variants &amp; Timing (7)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('torques-clearances')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
            activeTab === 'torques-clearances'
              ? 'bg-sky-700 border-sky-700 text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>Torques &amp; Clearances</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('service-gearbox')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
            activeTab === 'service-gearbox'
              ? 'bg-sky-700 border-sky-700 text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Info className="w-3.5 h-3.5" />
          <span>Carb, Ignition &amp; Gearboxes</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('manual-pdf')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
            activeTab === 'manual-pdf'
              ? 'bg-sky-700 border-sky-700 text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Haynes Manual (340 pp. PDF)</span>
        </button>
      </div>

      {/* Tab 1: Engine Variants & Valve Timing */}
      {activeTab === 'variants' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-800">
                SOHC &ldquo;Pinto&rdquo; Engine Specifications (Chapter 2A · pp. 2A•1–2A•3)
              </div>
              <div className="text-[11px] text-slate-600">
                {PINTO_SERVICE_AND_FUEL_SPECS.architecture}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-2 px-3 font-medium">Variant / Codes</th>
                    <th className="text-right py-2 px-2 font-medium">Bore × Stroke</th>
                    <th className="text-right py-2 px-2 font-medium">Printed cc</th>
                    <th className="text-right py-2 px-2 font-medium">Calc. cc</th>
                    <th className="text-center py-2 px-2 font-medium">CR</th>
                    <th className="text-right py-2 px-2 font-medium">Power</th>
                    <th className="text-right py-2 px-2 font-medium">Torque</th>
                    <th className="text-right py-2 px-2 font-medium">Max Cont.</th>
                    <th className="text-center py-2 px-2 font-medium">Comp. (bar)</th>
                    <th className="text-left py-2 px-3 font-medium">Valve Timing (IO/IC/EO/EC)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {PINTO_ENGINE_VARIANTS.map((v) => {
                    const calcCc = getCalculatedDisplacementCc(v.boreMm, v.strokeMm);
                    return (
                      <tr key={v.id} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3">
                          <div className="font-semibold text-slate-900">{v.displacementLabel}</div>
                          <div className="text-[11px] text-slate-500">
                            <span className="font-mono text-sky-700">{v.engineCodes}</span> ·{' '}
                            {v.fuelSystemNote}
                          </div>
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-slate-800 whitespace-nowrap">
                          {v.boreMm.toFixed(2)} × {v.strokeMm.toFixed(2)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono font-medium text-slate-900">
                          {v.printedCc}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-slate-500">
                          {calcCc.toFixed(1)}
                        </td>
                        <td className="py-2 px-2 text-center font-mono text-slate-800">
                          {v.compressionRatio}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-slate-800 whitespace-nowrap">
                          {v.powerKw} kW @ {v.powerRpm}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-slate-800 whitespace-nowrap">
                          {v.torqueNm} Nm @ {v.torqueRpm}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-slate-700 whitespace-nowrap">
                          {v.maxContinuousRpm} rpm
                          {v.id === 'pinto-20-nes' ? (
                            <span className="block text-[10px] text-slate-500">NET: 5800</span>
                          ) : null}
                        </td>
                        <td className="py-2 px-2 text-center font-mono text-slate-700">
                          {v.compressionBar}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                          {v.valveTiming.ioBtdc}° / {v.valveTiming.icAbdc}° / {v.valveTiming.eoBbdc}° /{' '}
                          {v.valveTiming.ecAtdc}°
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600">
              Calc. cc computed from exact cylinder geometry: 4 × π × (B/2)² × S / 1000. Slight 0.3–1.6
              cc difference vs Haynes&apos; printed nominal cc reflects nominal rounding. Note:
              90.82 × 76.95 mm matches the 2.0 block geometry used by the Cosworth YB preset.
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Torques & Clearances */}
      {activeTab === 'torques-clearances' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-4 py-2.5">
            <div className="text-xs font-semibold text-slate-800">
              Filter Torque Settings &amp; Engine Clearances
            </div>
            <div className="relative w-64 max-w-full">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search e.g. head, main, lash..."
                className="w-full pl-8 pr-3 py-1 text-xs rounded-md border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Torque Table */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
                Torque Wrench Settings (pp. 2A•3 &amp; 2A•7)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="text-left py-2 px-3 font-medium">Fastener / Component</th>
                      <th className="text-left py-2 px-2 font-medium">Setting</th>
                      <th className="text-center py-2 px-2 font-medium">Ref</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {filteredTorques.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3">
                          <div className="text-slate-900 font-medium">{t.component}</div>
                          <div className="text-[11px] text-slate-500">
                            {t.applicability}
                            {t.notes ? ` · ${t.notes}` : ''}
                          </div>
                        </td>
                        <td className="py-2 px-2 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {t.torqueNm}
                        </td>
                        <td className="py-2 px-2 text-center font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {t.sourceRef}
                        </td>
                      </tr>
                    ))}
                    {filteredTorques.length === 0 && (
                      <tr>
                        <td colSpan={3} className="py-4 text-center text-slate-500">
                          No matching torque settings for &ldquo;{searchQuery}&rdquo;.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Clearances Table */}
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
                Clearances, Journals &amp; Ring Gaps (pp. 2A•2 &amp; 2A•7)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="text-left py-2 px-3 font-medium">Measurement</th>
                      <th className="text-left py-2 px-2 font-medium">Spec</th>
                      <th className="text-center py-2 px-2 font-medium">Ref</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {filteredClearances.map((c) => (
                      <tr
                        key={c.id}
                        className={c.anomalyFlag ? 'bg-amber-50/70' : 'hover:bg-slate-50/70'}
                      >
                        <td className="py-2 px-3">
                          <div className="text-slate-900 font-medium">{c.parameter}</div>
                          <div className="text-[11px] text-slate-500">
                            {c.group} · {c.applicability}
                          </div>
                          {c.anomalyFlag && (
                            <div className="mt-1 inline-flex items-start gap-1 text-[10.5px] text-amber-900 leading-snug">
                              <AlertTriangle className="w-3 h-3 text-amber-700 shrink-0 mt-0.5" />
                              <span>{c.anomalyFlag}</span>
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-2 font-mono font-semibold text-slate-900">
                          {c.value}
                        </td>
                        <td className="py-2 px-2 text-center font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {c.sourceRef}
                        </td>
                      </tr>
                    ))}
                    {filteredClearances.length === 0 && (
                      <tr>
                        <td colSpan={3} className="py-4 text-center text-slate-500">
                          No matching clearances for &ldquo;{searchQuery}&rdquo;.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Carb, Ignition, Unleaded IDs & Gearbox Service */}
      {activeTab === 'service-gearbox' && (
        <div className="space-y-4">
          {/* Top 3 Summary Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="text-xs font-semibold text-slate-800">
                Engine Oil, Coolant &amp; Plugs
              </div>
              <div className="space-y-1.5 text-xs text-slate-700">
                <div>
                  <span className="font-medium text-slate-900">Oil:</span>{' '}
                  {PINTO_SERVICE_AND_FUEL_SPECS.engineOil}
                </div>
                <div>
                  <span className="font-medium text-slate-900">Coolant:</span>{' '}
                  {PINTO_SERVICE_AND_FUEL_SPECS.cooling}
                </div>
                <div>
                  <span className="font-medium text-slate-900">Plugs:</span>{' '}
                  {PINTO_SERVICE_AND_FUEL_SPECS.sparkPlugs}
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px] tabular-nums">
                <div className="font-semibold text-slate-800">Ignition Timing (p. 5•2)</div>
                {PINTO_SERVICE_AND_FUEL_SPECS.ignitionTiming.map((row) => (
                  <div key={row.variant} className="flex justify-between gap-2">
                    <span className="text-slate-600">{row.variant}</span>
                    <span className="font-mono text-slate-900">
                      {row.leaded} / {row.unleaded} unleaded
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="text-xs font-semibold text-slate-800">
                Weber 32/36 DGAV Baseline Jetting (pp. 4A•1–4A•2)
              </div>
              <div className="text-[11px] text-slate-500">
                {PINTO_SERVICE_AND_FUEL_SPECS.weber3236Dgav.applicability}
              </div>
              <div className="space-y-1.5 text-xs tabular-nums pt-1">
                <div className="flex justify-between">
                  <span className="text-slate-600">Venturi (pri / sec)</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {PINTO_SERVICE_AND_FUEL_SPECS.weber3236Dgav.venturi}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Idle jet</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {PINTO_SERVICE_AND_FUEL_SPECS.weber3236Dgav.idleJet}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Main jet</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {PINTO_SERVICE_AND_FUEL_SPECS.weber3236Dgav.mainJet}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Air corrector</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {PINTO_SERVICE_AND_FUEL_SPECS.weber3236Dgav.airCorrector}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Emulsion tube</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {PINTO_SERVICE_AND_FUEL_SPECS.weber3236Dgav.emulsionTube}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
              <div className="text-xs font-semibold text-slate-800">
                Unleaded Cylinder Head ID Codes (p. 5•18)
              </div>
              <p className="text-[11px] text-slate-500">
                Hardened valve-seat unleaded heads stamped beside No. 4 spark plug.
              </p>
              <div className="space-y-2 pt-1">
                {PINTO_SERVICE_AND_FUEL_SPECS.unleadedHeadIds.map((item) => (
                  <div
                    key={item.engine}
                    className="p-2.5 rounded-md bg-slate-50 border border-slate-200 text-xs"
                  >
                    <div className="font-semibold text-slate-900">{item.engine}</div>
                    <div className="font-mono font-semibold text-sky-700 mt-0.5">{item.codes}</div>
                    <div className="text-[10.5px] text-slate-500 mt-0.5">
                      {item.location} (p. {item.ref})
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Available Gearbox & Final-Drive Service Specs */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-800">
                Gearbox &amp; Final-Drive Service Data Available in This PDF (No Gear Ratios Present)
              </div>
              <div className="text-[11px] text-slate-500">pp. 0•17, 1•2, 1•3, 1•14</div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-2 px-3 font-medium">Transmission / Unit</th>
                    <th className="text-left py-2 px-2 font-medium">Lubricant Spec</th>
                    <th className="text-left py-2 px-2 font-medium">Capacity</th>
                    <th className="text-left py-2 px-2 font-medium">Oil Level Below Filler</th>
                    <th className="text-left py-2 px-3 font-medium">Plug Torque</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {SIERRA_GEARBOX_SERVICE_SPECS.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 font-semibold text-slate-900 whitespace-nowrap">
                        {g.unit}
                      </td>
                      <td className="py-2 px-2 font-mono text-[11px] text-slate-800">{g.oilSpec}</td>
                      <td className="py-2 px-2 font-mono text-slate-800">{g.capacityL}</td>
                      <td className="py-2 px-2 text-slate-700">{g.oilLevelBelowFiller}</td>
                      <td className="py-2 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {g.plugTorqueNm}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Separate Manufacturer Reference: BGH Geartech Type 9 Sporting Gearboxes */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-sky-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  {BGH_GEARTECH_SOURCE.supplier} — {BGH_GEARTECH_SOURCE.title} (E2 · E6 · E7 · E8)
                </div>
                <div className="text-[11px] text-slate-600">
                  {BGH_GEARTECH_SOURCE.subtitle} · Separate manufacturer spec sheet (not from Haynes PDF)
                </div>
              </div>
              <span className="font-mono text-[11px] text-sky-800">
                bghgeartech.co.uk/html/5_speed.html
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-2 px-3 font-medium">Model / Tier</th>
                    <th className="text-left py-2 px-2 font-medium">
                      Std Duty
                      <span className="block text-[10px] font-normal text-slate-500">
                        {BGH_GEARTECH_SOURCE.standardDutyNote}
                      </span>
                    </th>
                    <th className="text-left py-2 px-2 font-medium">
                      Heavy Duty
                      <span className="block text-[10px] font-normal text-slate-500">
                        {BGH_GEARTECH_SOURCE.heavyDutyNote}
                      </span>
                    </th>
                    <th className="text-right py-2 px-2 font-medium">1st</th>
                    <th className="text-right py-2 px-2 font-medium">2nd</th>
                    <th className="text-right py-2 px-2 font-medium">3rd</th>
                    <th className="text-right py-2 px-2 font-medium">4th</th>
                    <th className="text-right py-2 px-3 font-medium">5th Options</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {BGH_TYPE9_SPORTING_SPECS.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3">
                        <div className="font-semibold text-slate-900">
                          <span className="font-mono text-sky-700 mr-1.5">{b.code}</span>
                          {b.title}
                        </div>
                        <div className="text-[11px] text-slate-500">{b.tier}</div>
                        {b.notes ? (
                          <div className="text-[10.5px] text-amber-800 mt-0.5">{b.notes}</div>
                        ) : null}
                      </td>
                      <td className="py-2 px-2 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                        <div>{b.standardDutyRating}</div>
                        <div className="text-slate-500">{b.standardDutyPrice}</div>
                      </td>
                      <td className="py-2 px-2 font-mono text-[11px] text-slate-900 whitespace-nowrap">
                        <div className="font-semibold">{b.heavyDutyRating}</div>
                        <div className="text-sky-800 font-semibold">{b.heavyDutyPrice}</div>
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-slate-900 whitespace-nowrap">
                        {b.firstOptions.map((r) => r.toFixed(2)).join(' / ')}
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-slate-800">
                        {b.second.toFixed(2)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-slate-800">
                        {b.third.toFixed(2)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-slate-800">
                        {b.fourth.toFixed(2)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-slate-900 whitespace-nowrap">
                        {b.fifthOptions.join(' / ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 space-y-1 text-[11px] text-slate-600">
              <div className="text-slate-800 font-medium">{BGH_GEARTECH_SOURCE.hdSynchroNote}</div>
              <div>{BGH_GEARTECH_SOURCE.terms.join(' · ')}</div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Embedded Haynes Manual PDF */}
      {activeTab === 'manual-pdf' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-800">
                {SIERRA_HAYNES_METADATA.title} (ISBN {SIERRA_HAYNES_METADATA.isbn} · 340 pp.)
              </div>
              <a
                href={SIERRA_HAYNES_PDF_SRC}
                download="Haynes-Ford-Sierra-Service-And-Repair-Manual.pdf"
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              >
                <Download className="w-3 h-3" />
                <span>Download PDF</span>
              </a>
            </div>
            <iframe
              title="Haynes Ford Sierra Service and Repair Manual PDF"
              src={SIERRA_HAYNES_PDF_SRC}
              className="w-full h-[640px] bg-slate-100 border-0"
            />
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-200">
              <div className="text-[11px] font-semibold text-slate-700 mb-1.5">
                Quick Page Index (PDF p. 178 ends Ch. 5 at 5•24; PDF p. 179 jumps to Ch. 10 at 10•1)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 text-[11px] text-slate-600">
                {SIERRA_KEY_PDF_PAGES.map((idx) => (
                  <div key={idx.manualRef} className="flex justify-between gap-2 bg-white border border-slate-200 rounded px-2.5 py-1">
                    <span className="truncate">{idx.label}</span>
                    <span className="font-mono text-sky-700 shrink-0">
                      {idx.manualRef} ({idx.pdfPage})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Escort RS2000 / Mexico Compatibility Note */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
        <div className="text-xs font-semibold text-slate-800">
          Escort Mk2 RS2000 / Mexico Differences vs Sierra SOHC
        </div>
        <ul className="list-disc list-inside space-y-1 text-[11.5px] text-slate-600">
          {ESCORT_RS2000_MEXICO_NOTES.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
