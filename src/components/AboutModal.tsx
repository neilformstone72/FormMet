import React, { useEffect } from 'react';
import {
  AlertTriangle,
  BookCheck,
  Compass,
  HardDrive,
  Info,
  Wrench,
  X,
} from 'lucide-react';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
            <h2 id="about-modal-title" className="text-base font-semibold text-slate-900">
              About FormMet &amp; Engineering Disclaimer
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about dialog"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 space-y-4 overflow-y-auto text-xs text-slate-700 leading-relaxed">
          {/* Software Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-slate-900">
                FormMet Fabrication &amp; Chassis Engineering Suite
              </div>
              <span className="text-[11px] font-mono tabular-nums text-slate-600">
                v1.0 · Metric (mm / kg) &amp; Imperial (in / lb)
              </span>
            </div>
            <p className="text-slate-600">
              FormMet is an integrated workshop calculation, 2D/3D CAD export, and chassis
              fabrication suite designed for sheet-metal fabricators, rollcage builders,
              race/rally mechanics, and motorsport engineers.
            </p>
          </div>

          {/* Module Overview Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="border border-slate-200 rounded-md p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Wrench className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                Sheet, Rolling &amp; Forming
              </div>
              <p className="text-[11.5px] text-slate-600">
                DIN 6935 bend allowance &amp; K-factor deduction, 3-roll cylinder and cone blanks,
                shrinker/stretcher sweep strips, bead/dimple/joggle panel forming, and gusseted
                mounting brackets with 1:1 printable templates and 2D/3D DXF/DWG export.
              </p>
            </div>

            <div className="border border-slate-200 rounded-md p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <Compass className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                Tube, Coping, Cage &amp; Suspension
              </div>
              <p className="text-[11.5px] text-slate-600">
                Rotary-draw tube bending with CLR &amp; springback compensation, compound dual-end
                joint notching wraps, 3D multi-member rollcage BOMs, and suspension travel/bind,
                bump steer, axle tramp, and anti-squat/anti-dive analysis.
              </p>
            </div>

            <div className="border border-slate-200 rounded-md p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <BookCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                Shop Tooling, Welding, Drilling &amp; Wiring
              </div>
              <p className="text-[11.5px] text-slate-600">
                Custom die, jig, broach, and T-slot clamp blueprints; MIG/TIG filler &amp; shielding
                gas calculators; drill press RPM/feed pulley charts; fastener torque specs; and
                voltage-drop &amp; sensor-shielding harness tables.
              </p>
            </div>

            <div className="border border-slate-200 rounded-md p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <HardDrive className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                Local Data &amp; Project Portability
              </div>
              <p className="text-[11.5px] text-slate-600">
                All workspace models and saved projects are stored locally in your browser&apos;s
                storage. Use the <span className="font-semibold text-slate-800">Projects</span>{' '}
                library to export or import <span className="font-mono">.formmet.json</span>{' '}
                backups across devices.
              </p>
            </div>
          </div>

          {/* Engineering & Safety Disclaimer */}
          <div className="bg-amber-50 border border-amber-300 rounded-md p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Engineering, Fabrication &amp; Safety Disclaimer
            </div>
            <ul className="list-disc pl-4 space-y-1.5 text-[11.5px] text-amber-950">
              <li>
                <strong>Design Aid Only:</strong> All calculations, flat-pattern templates, CAD
                exports, torque figures, wiring gauge recommendations, and suspension kinematic
                outputs are provided for general engineering estimation and workshop planning.
              </li>
              <li>
                <strong>Test on Scrap Coupons First:</strong> Sheet springback, press-brake V-die
                wear, tube wall thinning, and notcher clearances vary by material batch and
                machine setup. Always perform a test bend or test cut before committing final stock.
              </li>
              <li>
                <strong>Safety-Critical Systems &amp; Homologation:</strong> Rollcages, chassis
                structures, steering and suspension linkages, braking systems, and high-current
                vehicle wiring directly affect occupant safety. Verify final designs against
                applicable sanctioning-body rules (FIA Appendix J, Motorsport UK, SCCA, NASA, or
                local road-registration standards) and have critical welds and geometry inspected by
                a qualified engineer or scrutineer.
              </li>
              <li>
                <strong>No Warranty:</strong> This software is provided &ldquo;as is&rdquo; without
                warranty of any kind, express or implied. The user assumes full responsibility for
                verifying all dimensions, tolerances, material selections, and physical fabrication
                outcomes.
              </li>
            </ul>
          </div>

          <p className="text-center text-xs font-medium text-slate-700 pt-1">
            Have Fun &amp; Be Inspired - Neil Formstone
          </p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 bg-slate-50 shrink-0">
          <span className="text-[11px] font-mono text-slate-500">
            FormMet · Precision Sheet, Tube, Chassis &amp; Motorsport Shop Suite
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer whitespace-nowrap"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
