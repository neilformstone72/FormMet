import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  FileText,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import {
  ESCORT_MK2_DATUM_TABLE,
  ESCORT_MK2_MAGNUM_PANELS,
  ESCORT_MK2_SECTION_44_9,
  getEscortMk2JigCheckDiagonals,
  getEscortMk2StrutTowerGeometry,
} from '../data/escortMk2ChassisData';
import { exportEscortMk2JigCheckPDF } from '../utils/escortMk2JigPdf';

const FORD_MANUAL_IMG_SRC = '/assets/aistudio/image_d80cd162.png';
const MAGNUM_BROCHURE_PDF_SRC = '/assets/aistudio/Magnum-Classic-Ford-Brochure_48c509d0.pdf';

type DocTab = 'ford-44-9' | 'magnum-brochure';

export const EscortMk2ReferenceDocsPanel: React.FC = () => {
  const [activeDoc, setActiveDoc] = useState<DocTab>('ford-44-9');
  const [imgZoom, setImgZoom] = useState(1);
  const [partQuery, setPartQuery] = useState('');

  const strut = useMemo(() => getEscortMk2StrutTowerGeometry(), []);
  const diagonals = useMemo(() => getEscortMk2JigCheckDiagonals(), []);

  const filteredPanels = useMemo(() => {
    const q = partQuery.trim().toLowerCase();
    if (!q) return ESCORT_MK2_MAGNUM_PANELS;
    return ESCORT_MK2_MAGNUM_PANELS.filter(
      (p) =>
        p.partNumber.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.zone.toLowerCase().includes(q)
    );
  }, [partQuery]);

  return (
    <div className="space-y-4">
      {/* Header Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-slate-900 font-semibold text-base">
            <BookOpen className="w-4 h-4 text-sky-700" />
            <span>Escort Mk2 Workshop Manual &amp; Panel Catalogues</span>
          </div>
          <p className="text-xs text-slate-600">
            {ESCORT_MK2_SECTION_44_9.sourceTitle} · Magnum Classic Ford Replacement Panels Vol. 1 (56 pages)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportEscortMk2JigCheckPDF}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Jig Check Sheet (.pdf)</span>
          </button>
          <a
            href={MAGNUM_BROCHURE_PDF_SRC}
            download="Magnum-Classic-Ford-Brochure.pdf"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Download Magnum Brochure (.pdf)</span>
          </a>
        </div>
      </div>

      {/* Document Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveDoc('ford-44-9')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
            activeDoc === 'ford-44-9'
              ? 'bg-sky-700 border-sky-700 text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Ford Workshop Manual (Section 44-9)
        </button>
        <button
          type="button"
          onClick={() => setActiveDoc('magnum-brochure')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
            activeDoc === 'magnum-brochure'
              ? 'bg-sky-700 border-sky-700 text-white'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Magnum Classic Ford Brochure (56 pp. PDF)
        </button>
      </div>

      {activeDoc === 'ford-44-9' ? (
        <div className="space-y-4">
          {/* Manual Scan Viewer */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-800">
                Original Manual Scan — Escort &apos;75 Onwards: Frame Dimensions (Nov 1974)
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setImgZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                  className="inline-flex items-center justify-center p-1.5 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                  aria-label="Zoom out manual scan"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono tabular-nums text-slate-600 w-12 text-center">
                  {Math.round(imgZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setImgZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                  className="inline-flex items-center justify-center p-1.5 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                  aria-label="Zoom in manual scan"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setImgZoom(1)}
                  className="inline-flex items-center justify-center p-1.5 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                  aria-label="Reset manual scan zoom"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <a
                  href={FORD_MANUAL_IMG_SRC}
                  download="Ford-Escort-Mk2-Section-44-9-Frame-Dimensions.png"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                >
                  <Download className="w-3 h-3" />
                  <span>PNG</span>
                </a>
              </div>
            </div>
            <div className="p-3 overflow-auto max-h-[620px] bg-slate-100">
              <img
                src={FORD_MANUAL_IMG_SRC}
                alt="Ford Workshop Manual Escort '75 Onwards Section 44-9 Frame Dimensions (November 1974)"
                className="mx-auto block rounded shadow-sm bg-white transition-[width] duration-150"
                style={{ width: `${Math.round(imgZoom * 100)}%`, maxWidth: 'none' }}
              />
            </div>
          </div>

          {/* Extracted Factory Datums + Section A-A Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
                Extracted Factory Frame Dimensions &amp; Tolerances (mm)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="text-left py-2 px-3 font-medium">Datum Dimension</th>
                      <th className="text-center py-2 px-2 font-medium">View</th>
                      <th className="text-right py-2 px-3 font-medium">Nominal</th>
                      <th className="text-center py-2 px-3 font-medium">Tol (±)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {ESCORT_MK2_DATUM_TABLE.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-1.5 px-3 text-slate-800">
                          {row.label}
                          {row.binderConfirmed ? ' *' : ''}
                          {row.note ? (
                            <span className="text-[10.5px] text-slate-500 ml-1">({row.note})</span>
                          ) : null}
                        </td>
                        <td className="py-1.5 px-2 text-center text-slate-500">
                          {row.view === 'section-a-a'
                            ? 'Sec A-A'
                            : row.view === 'plan'
                              ? 'Plan'
                              : 'Side'}
                        </td>
                        <td className="py-1.5 px-3 text-right font-mono font-medium text-slate-900">
                          {row.unit === 'deg'
                            ? `${row.valueMm.toFixed(2)}°`
                            : `${row.valueMm.toFixed(row.valueMm % 1 === 0 ? 1 : 2)} mm`}
                        </td>
                        <td className="py-1.5 px-3 text-center font-mono text-slate-600">
                          {row.unit === 'deg' ? '—' : `±${row.toleranceMm.toFixed(1)}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600">
                * Binder-confirmed digits (2248.25, 946.2, 1154.95 mm) cross-checked against printed manual copy.
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                <div className="text-xs font-semibold text-slate-800">
                  Section A-A — Front Strut Towers
                </div>
                <div className="space-y-1.5 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Top centre-to-centre</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {strut.topWidthMm.toFixed(1)} ±0 mm
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Tower inclination</span>
                    <span className="font-mono font-semibold text-slate-900">
                      9°15&apos; ({strut.inclinationDeg.toFixed(2)}°)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Top height above Datum O</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {strut.heightAboveDatumOMm.toFixed(2)} ±3.0 mm
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-1.5">
                    <span className="text-slate-600">Projected width @ Datum O</span>
                    <span className="font-mono font-semibold text-sky-700">
                      {strut.projectedWidthAtDatumOMm.toFixed(1)} mm
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800">
                  Calculated Twist-Check Diagonals
                </div>
                <div className="p-3 space-y-2 text-[11px] tabular-nums">
                  {diagonals.map((d) => (
                    <div key={d.id} className="flex items-start justify-between gap-2">
                      <span className="text-slate-700 leading-tight">{d.label}</span>
                      <span className="font-mono font-semibold text-slate-900 shrink-0">
                        {d.nominalMm.toFixed(1)} mm
                      </span>
                    </div>
                  ))}
                  <p className="text-[10.5px] text-slate-500 border-t border-slate-100 pt-2">
                    Derived mathematically from Section 44-9 nominal X/Y/Z coordinates (not printed in manual). LH→RH and RH→LH should match within ≤3 mm.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Embedded PDF Viewer */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-800">
                Magnum Classic Ford Replacement Panels Vol. 1 (Escort Mk1/Mk2/RS2000/Mk3, Cortina, Fiesta, Capri, Sierra)
              </div>
              <a
                href={MAGNUM_BROCHURE_PDF_SRC}
                download="Magnum-Classic-Ford-Brochure.pdf"
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              >
                <Download className="w-3 h-3" />
                <span>Download PDF</span>
              </a>
            </div>
            <iframe
              title="Magnum Classic Ford Replacement Panels Brochure PDF"
              src={MAGNUM_BROCHURE_PDF_SRC}
              className="w-full h-[640px] bg-slate-100 border-0"
            />
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600">
              Visual &amp; part-number reference only — contains no scale drawings or millimetre CAD tolerances. Key Escort Mk2 pages: pp. 24–39 (chassis p. 20 &amp; p. 37, RS2000 p. 40).
            </div>
          </div>

          {/* Searchable Escort Mk2 Part Number Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-800">
                Escort Mk2 Core Panel Part-Number Cross-Reference
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={partQuery}
                  onChange={(e) => setPartQuery(e.target.value)}
                  placeholder="Filter part no. or panel..."
                  className="pl-8 pr-3 py-1 text-xs rounded-md border border-slate-300 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-2 px-3 font-medium">Part No.</th>
                    <th className="text-left py-2 px-3 font-medium">Panel Description</th>
                    <th className="text-center py-2 px-3 font-medium">Zone</th>
                    <th className="text-center py-2 px-3 font-medium">Brochure Page</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPanels.map((p) => (
                    <tr key={p.partNumber} className="hover:bg-slate-50/70">
                      <td className="py-1.5 px-3 font-mono font-semibold text-sky-700 whitespace-nowrap">
                        {p.partNumber}
                      </td>
                      <td className="py-1.5 px-3 text-slate-800">{p.name}</td>
                      <td className="py-1.5 px-3 text-center text-slate-500">{p.zone}</td>
                      <td className="py-1.5 px-3 text-center font-mono text-slate-600">
                        p.{p.brochurePage}
                      </td>
                    </tr>
                  ))}
                  {filteredPanels.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-slate-500">
                        No matching Escort Mk2 panels for &ldquo;{partQuery}&rdquo;.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
