import React from 'react';
import {
  ExtendedMachineSummary,
  ExtendedToolMakingId,
  ToolMakingInput,
  UnitSystem,
} from '../types/engineering';
import {
  EXTENDED_TOOL_PARAM_SCHEMAS,
  EXTENDED_TOOL_PRESETS,
  getDefaultExtendedParams,
  getExtendedPresetParamsInUnit,
} from '../utils/toolMakingExtendedMath';

interface ExtendedParamsPanelProps {
  toolId: ExtendedToolMakingId;
  input: ToolMakingInput;
  unit: UnitSystem;
  onChange: (next: ToolMakingInput) => void;
}

export const ExtendedToolParametersPanel: React.FC<ExtendedParamsPanelProps> = ({
  toolId,
  input,
  unit,
  onChange,
}) => {
  const schema = EXTENDED_TOOL_PARAM_SCHEMAS[toolId];
  const presets = EXTENDED_TOOL_PRESETS[toolId];
  const defaults = getDefaultExtendedParams(toolId, unit);
  const currentParams = input.extParams ?? defaults;

  const updateParam = (key: string, val: number | string) => {
    onChange({
      ...input,
      extParams: {
        ...defaults,
        ...currentParams,
        [key]: val,
      },
    });
  };

  const unitSuffix = (unitKind: string): string => {
    if (unitKind === 'length') return `(${unit})`;
    if (unitKind === 'mass') return unit === 'in' ? '(lb)' : '(kg)';
    return '';
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() =>
              onChange({
                ...input,
                extParams: getExtendedPresetParamsInUnit(toolId, p.id, unit),
              })
            }
            className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 border border-slate-200 rounded transition-colors cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {schema.map((field) => {
          const val = currentParams[field.key] ?? defaults[field.key];
          if (field.type === 'select' && field.options) {
            return (
              <div key={field.key} className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  {field.label}
                </label>
                <select
                  value={String(val)}
                  onChange={(e) => updateParam(field.key, e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {field.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            );
          }

          const stepVal =
            field.unitKind === 'length' && unit === 'in'
              ? Math.max(0.01, Number(((field.step ?? 1) / 25.4).toFixed(3)))
              : field.step ?? 1;

          return (
            <div key={field.key}>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                {field.label} {unitSuffix(field.unitKind)}
              </label>
              <input
                type="number"
                step={stepVal}
                value={typeof val === 'number' ? val : Number(val)}
                onChange={(e) => {
                  const parsed = parseFloat(e.target.value);
                  if (Number.isFinite(parsed)) {
                    updateParam(field.key, parsed);
                  }
                }}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface ExtendedBlueprintProps {
  summary: ExtendedMachineSummary;
  unit: UnitSystem;
}

export const ExtendedToolBlueprintSVG: React.FC<ExtendedBlueprintProps> = ({
  summary,
  unit,
}) => {
  const { toolId, metrics } = summary;
  const fromMm = unit === 'in' ? 1 / 25.4 : 1;
  const fmtL = (mm: number, d = unit === 'in' ? 2 : 0) =>
    `${(mm * fromMm).toFixed(d)} ${unit}`;

  const renderLeftAndRight = () => {
    switch (toolId) {
      case 'cartridge-c-frame': {
        const isFoot = String(metrics.driveStyle ?? 'hand-lever') === 'foot-pedal';
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE ELEVATION — TWIN C-FRAME &amp; COMPOUND TOGGLE
            </text>
            {/* Baseplate / Pedestal */}
            <rect x={68} y={248} width={220} height={12} fill="#64748b" stroke="#0f172a" strokeWidth={1.5} />
            {isFoot && (
              <rect x={88} y={260} width={38} height={38} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
            )}
            {/* Twin C-Plate Silhouette */}
            <path
              d="M 80 78 L 266 78 L 266 130 L 146 130 Q 134 130 134 142 L 134 190 Q 134 202 146 202 L 266 202 L 266 248 L 80 248 Z"
              fill="#cbd5e1"
              stroke="#0f172a"
              strokeWidth={1.7}
            />
            {/* Drop-In Cartridge Preview (Tools 02-04) */}
            <rect x={222} y={132} width={38} height={28} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
            <rect x={222} y={172} width={38} height={28} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
            <line x1={186} y1={166} x2={310} y2={166} stroke="#dc2626" strokeWidth={3} />
            {/* Clevis Pins */}
            <circle cx={241} cy={120} r={5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            <circle cx={241} cy={214} r={5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            {/* Compound Rocker & Lever / Pushrod */}
            <rect x={198} y={76} width={52} height={14} rx={4} fill="#fef3c7" stroke="#b45309" strokeWidth={1.5} />
            <circle cx={212} cy={83} r={4.5} fill="#0f172a" />
            <line x1={212} y1={83} x2={342} y2={38} stroke="#ea580c" strokeWidth={5} strokeLinecap="round" />
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Throat {fmtL(Number(metrics.throat ?? 115), 0)} · Cart {fmtL(Number(metrics.cartW ?? 38), 1)}×{fmtL(Number(metrics.clevisGap ?? 22.6), 1)}
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Toggle {metrics.mechAdvantage}:1 · Spread {fmtL(Number(metrics.throatFlexMm ?? 0.2), 2)}
            </text>

            {/* Right Panel: Twin C-Plate Clevis Gap & Double-Shear Pins */}
            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              FRONT SECTION — CLEVIS SLOT &amp; QUICK-PIN FIT
            </text>
            {/* Left & Right Cheek Plates */}
            <rect x={498} y={84} width={22} height={164} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            <rect x={614} y={84} width={22} height={164} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            {/* Cartridge Blocks Inside Slot */}
            <rect x={524} y={108} width={86} height={48} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
            <rect x={524} y={176} width={86} height={48} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
            {/* Double-Shear Quick Pins */}
            <rect x={486} y={102} width={162} height={10} rx={2} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            <rect x={486} y={220} width={162} height={10} rx={2} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            {/* Dimension Line for Clevis Slot */}
            <line x1={520} y1={66} x2={614} y2={66} stroke="#dc2626" strokeWidth={1.4} />
            <text x={567} y={60} textAnchor="middle" fontSize={9.5} fontFamily="monospace" fill="#dc2626">
              SLOT {fmtL(Number(metrics.clevisGap ?? 22.6), 1)} (D + 0.4 mm)
            </text>
            <text x={567} y={272} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              Twin {fmtL(Number(metrics.plateT ?? 12), 0)} Plates · Ø{fmtL(Number(metrics.pinDia ?? 9.52), 2)} 4140 Quick-Pins
            </text>
          </>
        );
      }

      case 'belt-grinder-2x72': {
        const mode = String(metrics.mode ?? 'flat-platen');
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE BELT LOOP, TRACKING ARM &amp; CHASSIS
            </text>
            <rect x={44} y={240} width={295} height={10} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={68} y={118} width={118} height={122} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={96} y={168} width={196} height={24} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
            {/* Belt Path */}
            <path
              d="M 88 206 L 122 86 L 314 114 L 314 214 Z"
              fill="none"
              stroke="#dc2626"
              strokeWidth={4}
              strokeDasharray="7,3"
            />
            {/* Drive, Tracking, Platen Wheels */}
            <circle cx={96} cy={190} r={26} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            <circle cx={126} cy={96} r={18} fill="#fef3c7" stroke="#b45309" strokeWidth={1.6} />
            {mode === 'contact-wheel' ? (
              <circle cx={304} cy={164} r={34} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
            ) : (
              <>
                <rect x={282} y={116} width={14} height={96} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
                <circle cx={304} cy={120} r={12} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
                <circle cx={304} cy={208} r={12} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
              </>
            )}
            <rect x={324} y={178} width={36} height={8} fill="#64748b" stroke="#0f172a" strokeWidth={1.2} />
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Belt Speed: {metrics.beltSfpm} SFPM ({metrics.beltSpeedMs} m/s) · 72" Belt
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Drive Ø{fmtL(Number(metrics.driveOD), 1)} · Arm Reach {fmtL(Number(metrics.wheelReachMm))}
            </text>

            {/* Right Panel: Wheel Alignment & NEMA Mount */}
            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              COPLANAR WHEEL ALIGNMENT &amp; MOTOR MOUNT
            </text>
            <rect x={445} y={134} width={92} height={92} rx={6} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={537} y={102} width={14} height={144} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={551} y={172} width={52} height={16} fill="#64748b" stroke="#0f172a" strokeWidth={1.3} />
            <rect x={603} y={142} width={44} height={76} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.6} />
            <rect x={603} y={70} width={44} height={44} fill="#fef3c7" stroke="#b45309" strokeWidth={1.5} />
            <line x1={625} y1={58} x2={625} y2={236} stroke="#dc2626" strokeWidth={1.4} strokeDasharray="5,3" />
            <text x={625} y={252} textAnchor="middle" fontSize={9} fontFamily="monospace" fill="#dc2626">
              BELT CENTERLINE (±0.3 mm)
            </text>
          </>
        );
      }

      case 'press-brake-kit':
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              FRONT ELEVATION — SPRING GUIDE POSTS &amp; PUNCH
            </text>
            <rect x={48} y={230} width={284} height={18} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={76} y={196} width={228} height={34} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={56} y={96} width={14} height={134} fill="#64748b" stroke="#0f172a" strokeWidth={1.3} />
            <rect x={310} y={96} width={14} height={134} fill="#64748b" stroke="#0f172a" strokeWidth={1.3} />
            <rect x={50} y={176} width={26} height={52} fill="none" stroke="#2563eb" strokeWidth={2} strokeDasharray="4,3" />
            <rect x={304} y={176} width={26} height={52} fill="none" stroke="#2563eb" strokeWidth={2} strokeDasharray="4,3" />
            <rect x={48} y={92} width={284} height={22} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={166} y={64} width={48} height={28} fill="#f59e0b" fillOpacity={0.65} stroke="#b45309" strokeWidth={1.5} />
            <rect x={82} y={114} width={216} height={66} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.6} />
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Max Width: {fmtL(Number(metrics.bendW))} · Sheet {fmtL(Number(metrics.sheetT), 2)}
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Air-Bend Load: {metrics.reqTons}T / {metrics.pressTons}T Press
            </text>

            {/* Right Panel: Cross-section Gooseneck & V-Die */}
            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              CROSS-SECTION — GOOSENECK PUNCH &amp; V-DIE
            </text>
            <path
              d="M 480 242 L 660 242 L 660 184 L 612 184 L 570 222 L 528 184 L 480 184 Z"
              fill="#cbd5e1"
              stroke="#0f172a"
              strokeWidth={1.6}
            />
            <path
              d="M 554 70 L 586 70 L 586 112 L 616 142 L 582 174 L 570 198 L 552 170 L 572 142 L 554 116 Z"
              fill="#dbeafe"
              stroke="#1d4ed8"
              strokeWidth={1.7}
            />
            <path d="M 484 150 L 570 206 L 656 150" fill="none" stroke="#dc2626" strokeWidth={4.5} />
            <text x={570} y={262} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              V-Opening {fmtL(Number(metrics.vOpen), 1)} · Inside R {fmtL(Number(metrics.insideBendR), 1)}
            </text>
          </>
        );

      case 'bead-roller-frame':
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              DEEP-THROAT C-FRAME &amp; WELDED RHS SPINE
            </text>
            <path
              d="M 54 72 L 328 72 L 328 134 L 104 134 L 104 186 L 328 186 L 328 242 L 54 242 Z"
              fill="#e2e8f0"
              stroke="#0f172a"
              strokeWidth={1.6}
            />
            <rect x={46} y={62} width={286} height={10} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
            <rect x={46} y={242} width={286} height={10} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
            {/* Upper & Lower Shafts + Dies */}
            <rect x={36} y={136} width={316} height={10} fill="#64748b" stroke="#0f172a" strokeWidth={1.2} />
            <rect x={36} y={174} width={316} height={10} fill="#64748b" stroke="#0f172a" strokeWidth={1.2} />
            <rect x={324} y={124} width={20} height={32} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
            <rect x={324} y={164} width={20} height={32} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <line x1={120} y1={160} x2={354} y2={160} stroke="#dc2626" strokeWidth={3.5} />
            {/* Rear Gears */}
            <rect x={28} y={120} width={14} height={38} fill="#f59e0b" fillOpacity={0.7} stroke="#b45309" strokeWidth={1.4} />
            <rect x={28} y={162} width={14} height={38} fill="#f59e0b" fillOpacity={0.7} stroke="#b45309" strokeWidth={1.4} />
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Throat: {fmtL(Number(metrics.throat))} · Plate {fmtL(Number(metrics.plateT), 1)} + RHS Spine
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Shafts Ø{fmtL(Number(metrics.shaftDia), 1)} · Flex {fmtL(Number(metrics.throatFlexMm), 2)}
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              REAR GEAR TRAIN &amp; STEERING HANDWHEEL
            </text>
            <circle cx={565} cy={126} r={34} fill="#fef3c7" stroke="#b45309" strokeWidth={1.8} strokeDasharray="5,2.5" />
            <circle cx={565} cy={196} r={34} fill="#fef3c7" stroke="#b45309" strokeWidth={1.8} strokeDasharray="5,2.5" />
            <circle cx={565} cy={196} r={66} fill="none" stroke="#0f172a" strokeWidth={4} />
            <line x1={565} y1={130} x2={565} y2={262} stroke="#475569" strokeWidth={2.5} />
            <line x1={499} y1={196} x2={631} y2={196} stroke="#475569" strokeWidth={2.5} />
            <text x={565} y={276} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              24T Mod-2.5 Meshing Gears · c-c {fmtL(Number(metrics.dieOD), 1)}
            </text>
          </>
        );

      case 'dimple-die-set':
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              CROSS-SECTION — MALE &amp; FEMALE CONE ENGAGEMENT
            </text>
            {/* Male Punch */}
            <path
              d="M 96 68 L 284 68 L 284 114 L 244 114 L 222 148 L 222 164 L 158 164 L 158 148 L 136 114 L 96 114 Z"
              fill="#dbeafe"
              stroke="#1d4ed8"
              strokeWidth={1.7}
            />
            {/* Female Die */}
            <path
              d="M 96 164 L 130 164 L 154 202 L 226 202 L 250 164 L 284 164 L 284 242 L 96 242 Z"
              fill="#cbd5e1"
              stroke="#0f172a"
              strokeWidth={1.7}
            />
            {/* Sheet Coupon Flared */}
            <path
              d="M 52 152 L 134 152 L 156 186 M 224 186 L 246 152 L 328 152"
              fill="none"
              stroke="#dc2626"
              strokeWidth={4.5}
            />
            {/* Center Draw Bolt */}
            <rect x={182} y={50} width={16} height={212} fill="#f59e0b" fillOpacity={0.55} stroke="#b45309" strokeWidth={1.4} />
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Pilot Ø{fmtL(Number(metrics.holeDia), 1)} → Flare Ø{fmtL(Number(metrics.flareOuterDia), 1)} @ {metrics.angleDeg}°
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Required Force: {metrics.peakTons} US Tons · Depth {fmtL(Number(metrics.depth), 1)}
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              FINISHED LIGHTENING-HOLE PLAN PROFILE
            </text>
            <rect x={446} y={64} width={248} height={186} rx={6} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.4} />
            <circle cx={570} cy={157} r={66} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} strokeDasharray="5,3" />
            <circle cx={570} cy={157} r={54} fill="#fee2e2" stroke="#dc2626" strokeWidth={1.8} />
            <circle cx={570} cy={157} r={34} fill="#ffffff" stroke="#1d4ed8" strokeWidth={1.8} />
            <text x={570} y={272} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              Die Blank Ø{fmtL(Number(metrics.dieBodyOD), 1)} · 56–58 HRC 4140/O1
            </text>
          </>
        );

      case 'slip-roll':
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              END PROFILE — ASYMMETRIC PINCH &amp; BEND TRIANGLE
            </text>
            <rect x={76} y={86} width={226} height={162} rx={4} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <circle cx={154} cy={138} r={28} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
            <circle cx={154} cy={196} r={28} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.7} />
            <circle cx={238} cy={166} r={28} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.7} />
            <path d="M 52 167 L 194 167 A 64 64 0 1 0 170 46" fill="none" stroke="#dc2626" strokeWidth={4.2} />
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Width {fmtL(Number(metrics.width))} · 3× Ø{fmtL(Number(metrics.rollDia), 1)} Rolls
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Min Cylinder Ø{fmtL(Number(metrics.minCylDia))} · Bow {fmtL(Number(metrics.rollDeflMm), 3)}
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              FRONT ELEVATION — SWING-OUT LATCH &amp; WIRE GROOVES
            </text>
            <rect x={436} y={96} width={20} height={148} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={684} y={96} width={20} height={148} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={456} y={118} width={228} height={30} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
            <rect x={456} y={156} width={228} height={30} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={682} y={92} width={24} height={24} fill="#fef3c7" stroke="#b45309" strokeWidth={1.5} />
            <rect x={412} y={114} width={16} height={76} fill="#f59e0b" fillOpacity={0.65} stroke="#b45309" strokeWidth={1.4} />
            <text x={570} y={266} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#b45309">
              RH SWING-OUT LATCH ALLOWS CLOSED CYLINDER REMOVAL
            </text>
          </>
        );

      case 'planishing-hammer':
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              RHS C-FRAME, PNEUMATIC HEAD &amp; THROAT GUSSETS
            </text>
            <path
              d="M 60 66 L 310 66 L 310 100 L 106 100 L 106 210 L 310 210 L 310 244 L 60 244 Z"
              fill="#e2e8f0"
              stroke="#0f172a"
              strokeWidth={1.6}
            />
            <polygon points="106,100 144,100 106,138" fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
            <polygon points="106,210 144,210 106,172" fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
            <rect x={282} y={50} width={22} height={84} fill="#f59e0b" fillOpacity={0.7} stroke="#b45309" strokeWidth={1.5} />
            <rect x={280} y={134} width={26} height={14} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
            <path d="M 274 176 Q 293 160 312 176 L 312 210 L 274 210 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <line x1={210} y1={158} x2={352} y2={158} stroke="#dc2626" strokeWidth={3.5} />
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Throat: {fmtL(Number(metrics.throat))} × {fmtL(Number(metrics.height))} · {metrics.bpm} BPM
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Impact Flex: {fmtL(Number(metrics.tipFlexMm), 2)} · Sand-Fill Spine Damping
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              INTERCHANGEABLE LOWER ANVIL CROWN SET (Ø1" SHANK)
            </text>
            {[0, 1, 2, 3].map((i) => {
              const ax = 448 + i * 74;
              const crowns = ['FLAT', 'R75', `R${Math.round(Number(metrics.crownR))}`, 'R300'];
              const arch = [0, 14, 9, 4][i];
              return (
                <g key={i}>
                  <path
                    d={`M ${ax - 22} 142 Q ${ax} ${142 - arch} ${ax + 22} 142 L ${ax + 22} 166 L ${ax - 22} 166 Z`}
                    fill="#dbeafe"
                    stroke="#1d4ed8"
                    strokeWidth={1.5}
                  />
                  <rect x={ax - 10} y={166} width={20} height={46} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
                  <text x={ax} y={232} textAnchor="middle" fontSize={9.5} fontFamily="monospace" fill="#0f172a">
                    {crowns[i]}
                  </text>
                </g>
              );
            })}
          </>
        );

      case 'rotary-draw-bender':
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              PLAN VIEW — SWING ARMS, ROTARY DIE &amp; DEGREE RING
            </text>
            <rect x={92} y={128} width={218} height={58} rx={24} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.6} />
            <circle cx={148} cy={157} r={52} fill="none" stroke="#b45309" strokeWidth={6} strokeDasharray="4,3" />
            <circle cx={148} cy={157} r={34} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
            <circle cx={148} cy={157} r={10} fill="#ffffff" stroke="#0f172a" strokeWidth={1.6} />
            <path d="M 48 197 L 148 197 A 40 40 0 0 0 188 157 L 188 76" fill="none" stroke="#dc2626" strokeWidth={7} strokeOpacity={0.8} />
            <rect x={162} y={197} width={68} height={18} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Max Tube Ø{fmtL(Number(metrics.od), 1)}×{fmtL(Number(metrics.wall), 1)} · CLR {fmtL(Number(metrics.clr))}
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Torque {metrics.bendTorqueNm} Nm · Pivot Pin Ø{fmtL(Number(metrics.pinDia), 1)} (FOS {metrics.pinFos}×)
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE STACK — TWIN PLATES, PIVOT PIN &amp; PEDESTAL
            </text>
            <rect x={534} y={176} width={38} height={80} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={442} y={102} width={224} height={14} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={442} y={162} width={224} height={14} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={510} y={116} width={86} height={46} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.6} />
            <rect x={544} y={76} width={18} height={112} fill="#f59e0b" fillOpacity={0.75} stroke="#b45309" strokeWidth={1.5} />
            <text x={554} y={276} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              Twin {fmtL(Number(metrics.plateT), 0)} Arms · Double-Shear Pin Stack
            </text>
          </>
        );

      case 'h-frame-press':
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              FRONT ELEVATION — H-FRAME, BOLSTER &amp; PIN PITCH
            </text>
            <rect x={76} y={52} width={22} height={204} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={282} y={52} width={22} height={204} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={64} y={58} width={252} height={24} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={172} y={66} width={36} height={48} fill="#f59e0b" fillOpacity={0.75} stroke="#b45309" strokeWidth={1.5} />
            <rect x={182} y={114} width={16} height={40} fill="#64748b" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={64} y={170} width={252} height={24} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.6} />
            <circle cx={87} cy={200} r={6} fill="#f59e0b" stroke="#b45309" strokeWidth={1.5} />
            <circle cx={293} cy={200} r={6} fill="#f59e0b" stroke="#b45309" strokeWidth={1.5} />
            {[120, 145, 220, 240].map((py) => (
              <g key={py}>
                <circle cx={87} cy={py} r={3.5} fill="#ffffff" stroke="#0f172a" strokeWidth={1.1} />
                <circle cx={293} cy={py} r={3.5} fill="#ffffff" stroke="#0f172a" strokeWidth={1.1} />
              </g>
            ))}
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Rated {metrics.tons} US Tons · Clear Width {fmtL(Number(metrics.width))}
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Bolster FOS {metrics.bolsterFos}× · 4-Plane Pin Shear FOS {metrics.pinFos}×
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE SECTION — TWIN BOLSTER CHANNELS &amp; ANTI-TIP FOOT
            </text>
            <rect x={546} y={56} width={44} height={190} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={512} y={170} width={30} height={26} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
            <rect x={594} y={170} width={30} height={26} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
            <rect x={500} y={198} width={136} height={9} fill="#f59e0b" stroke="#b45309" strokeWidth={1.4} />
            <rect x={456} y={244} width={224} height={14} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <text x={568} y={278} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              2× {fmtL(Number(metrics.bolsterH))} PFC Straddling Upright Column
            </text>
          </>
        );

      case 'weld-positioner':
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE ELEVATION — 0°–90° TILT CRADLE &amp; WORM DRIVE
            </text>
            <rect x={76} y={216} width={220} height={36} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={144} y={142} width={84} height={74} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <g transform="translate(186, 138) rotate(-35)">
              <rect x={-34} y={-24} width={68} height={42} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
              <rect x={-56} y={-40} width={112} height={14} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.6} />
              <rect x={-26} y={-56} width={52} height={16} fill="#f59e0b" fillOpacity={0.75} stroke="#b45309" strokeWidth={1.5} />
            </g>
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Overturning Torque: {metrics.overturnTorqueNm} Nm · {metrics.gearRatio}:1 Worm
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Faceplate Ø{fmtL(Number(metrics.tableDia))} · {metrics.rpm} RPM
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SLOTTED FACEPLATE &amp; BRASS GROUNDING SLIP RING
            </text>
            <circle cx={568} cy={156} r={78} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.7} />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <rect
                key={deg}
                x={568 + 24}
                y={152}
                width={42}
                height={8}
                rx={3}
                fill="#ffffff"
                stroke="#1d4ed8"
                strokeWidth={1.3}
                transform={`rotate(${deg} 568 156)`}
              />
            ))}
            <circle cx={568} cy={156} r={18} fill="#fef3c7" stroke="#b45309" strokeWidth={1.6} />
            <text x={568} y={258} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              6× Radial M12 Slots + Direct Copper-Carbon Ground Brush
            </text>
          </>
        );

      case 'bench-lever-shear':
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              COMPOUND LEVER LINKAGE &amp; RAKED SHEAR BLADES
            </text>
            <rect x={56} y={232} width={268} height={14} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={78} y={142} width={218} height={90} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={118} y={182} width={154} height={20} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <polygon points="118,176 272,152 272,172 118,184" fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.6} />
            <line x1={254} y1={146} x2={316} y2={54} stroke="#0f172a" strokeWidth={6} strokeLinecap="round" />
            <circle cx={118} cy={180} r={8} fill="#f59e0b" stroke="#b45309" strokeWidth={1.6} />
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Max Mild Steel {fmtL(Number(metrics.maxT), 1)} · Blade {fmtL(Number(metrics.bladeL))}
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Mechanical Advantage {metrics.totalMechAdv}:1 · Pull {metrics.handlePullN} N
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              BLADE EDGE RELIEF &amp; HOLD-DOWN FOOT SECTION
            </text>
            <rect x={516} y={172} width={52} height={74} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            <polygon points="574,88 626,88 626,162 574,170" fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
            <line x1={448} y1={170} x2={682} y2={170} stroke="#dc2626" strokeWidth={4.5} />
            <rect x={470} y={136} width={34} height={32} fill="#fef3c7" stroke="#b45309" strokeWidth={1.5} />
            <text x={570} y={272} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              2° Edge Relief · 7% Sheet Gap Clearance · 58–60 HRC
            </text>
          </>
        );

      case 'fixture-welding-table':
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              PLAN VIEW — LASER-CUT FIXTURE HOLE GRID
            </text>
            <rect x={44} y={62} width={296} height={186} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.7} />
            {Array.from({ length: 9 }).map((_, c) =>
              Array.from({ length: 5 }).map((__, r) => (
                <circle
                  key={`${c}-${r}`}
                  cx={66 + c * 31.5}
                  cy={84 + r * 35.5}
                  r={4.2}
                  fill="#ffffff"
                  stroke="#1d4ed8"
                  strokeWidth={1.2}
                />
              ))
            )}
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Table: {fmtL(Number(metrics.length))} × {fmtL(Number(metrics.width))} · Top {fmtL(Number(metrics.topT), 1)}
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              {metrics.holeCount} Holes (Ø{metrics.boreDiaMm} mm) · Bow {fmtL(Number(metrics.deflMm), 3)}
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              UNDERSIDE EGG-CRATE TAB-AND-SLOT TORSION BOX
            </text>
            <rect x={422} y={70} width={296} height={168} fill="#f8fafc" stroke="#0f172a" strokeWidth={1.6} />
            {[112, 154, 196].map((ry) => (
              <line key={ry} x1={422} y1={ry} x2={718} y2={ry} stroke="#b45309" strokeWidth={4} />
            ))}
            {[481, 540, 599, 658].map((rx) => (
              <line key={rx} x1={rx} y1={70} x2={rx} y2={238} stroke="#1d4ed8" strokeWidth={4} />
            ))}
            <text x={570} y={266} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              Rib Depth {fmtL(Number(metrics.ribD))} · Pitch {fmtL(Number(metrics.ribPitch))} Interlocking
            </text>
          </>
        );

      case 'axle-narrowing-jig':
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              FRONT ELEVATION — COAXIAL ALIGNMENT BAR &amp; PUCK STACK
            </text>
            {/* Base Spine Beam */}
            <rect x={28} y={232} width={324} height={20} fill="#64748b" stroke="#0f172a" strokeWidth={1.6} />
            {/* Sliding End Towers */}
            <rect x={44} y={144} width={22} height={88} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={314} y={144} width={22} height={88} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            {/* Center Diff Cradle */}
            <rect x={164} y={182} width={52} height={50} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            {/* Diff Housing Center Pumpkin & Axle Tubes */}
            <circle cx={190} cy={146} r={34} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.7} />
            <rect x={76} y={132} width={82} height={28} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={222} y={132} width={82} height={28} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
            {/* Carrier Centering Pucks & Outer Bearing Flange Pucks */}
            <rect x={156} y={128} width={14} height={36} fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            <rect x={210} y={128} width={14} height={36} fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            <rect x={68} y={126} width={16} height={40} fill="#3b82f6" stroke="#1e3a8a" strokeWidth={1.4} />
            <rect x={296} y={126} width={16} height={40} fill="#3b82f6" stroke="#1e3a8a" strokeWidth={1.4} />
            {/* Full-Length Precision Ground TGP Bar */}
            <rect x={22} y={140} width={336} height={12} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.6} />
            <line x1={18} y1={146} x2={362} y2={146} stroke="#dc2626" strokeWidth={1} strokeDasharray="6,3" />
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Flange Span {fmtL(Number(metrics.flangeW))} · Bar Ø{fmtL(Number(metrics.barDia), 1)} TGP
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Carrier Ø{fmtL(Number(metrics.carrierBore), 1)} · End Bore Ø{fmtL(Number(metrics.endBearing), 1)} · Sag {String(metrics.barSagMm)} mm
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              END SECTION — STEPPED PUCK &amp; PINION ANGLE DATUM
            </text>
            {/* End Section Concentric Rings */}
            <circle cx={568} cy={148} r={62} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.6} />
            <circle cx={568} cy={148} r={42} fill="#fef3c7" stroke="#b45309" strokeWidth={1.7} />
            <circle cx={568} cy={148} r={19} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.8} />
            {/* Pinion Protractor Flat Pad */}
            <rect x={526} y={214} width={84} height={14} fill="#64748b" stroke="#0f172a" strokeWidth={1.4} />
            <line x1={482} y1={148} x2={654} y2={148} stroke="#dc2626" strokeDasharray="5,3" />
            <line x1={568} y1={66} x2={568} y2={236} stroke="#dc2626" strokeDasharray="5,3" />
            <text x={568} y={266} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              H7/g6 Sliding Puck Fit (±0.015 mm TIR) · Weld 12→6→3→9
            </text>
          </>
        );

      case 'louvre-press-frame':
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE ELEVATION — BOXED DEEP-THROAT C-FRAME &amp; RAM
            </text>
            {/* Boxed Deep-Throat C-Frame */}
            <path
              d="M 44 62 L 326 62 L 326 112 L 112 112 Q 96 112 96 128 L 96 210 Q 96 226 112 226 L 326 226 L 326 266 L 44 266 Z"
              fill="#cbd5e1"
              stroke="#0f172a"
              strokeWidth={1.8}
            />
            {/* Hydraulic Ram + Upper Male Louvre Punch */}
            <rect x={282} y={78} width={34} height={62} fill="#dc2626" stroke="#7f1d1d" strokeWidth={1.5} />
            <rect x={286} y={140} width={26} height={24} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.5} />
            {/* Lower Female Die Bolster */}
            <rect x={274} y={196} width={50} height={30} fill="#fed7aa" stroke="#ea580c" strokeWidth={1.6} />
            {/* Bonnet Sheet Workpiece */}
            <line x1={120} y1={194} x2={352} y2={194} stroke="#2563eb" strokeWidth={3} />
            {/* Twin Guide Post */}
            <line x1={276} y1={112} x2={276} y2={226} stroke="#475569" strokeWidth={3} />
            <text x={24} y={288} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Throat {fmtL(Number(metrics.throat))} · Spine {fmtL(Number(metrics.spineD))} × {fmtL(Number(metrics.plateT))} Twin Plate
            </text>
            <text x={24} y={306} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Req {String(metrics.reqUsTons)} T · Jaw Flex {String(metrics.jawOpenFlexMm)} mm · FOS {String(metrics.spineFos)}×
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              DIE SECTION — SHEAR BLADE &amp; CROWNED FORMING DOME
            </text>
            {/* Upper Male Punch */}
            <path d="M 462 84 L 664 84 L 664 136 Q 563 176 462 136 Z" fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.8} />
            {/* Formed Louvre Sheet Profile */}
            <path d="M 420 176 L 466 176 Q 563 212 660 176 L 708 176" fill="none" stroke="#ea580c" strokeWidth={3.2} />
            {/* Lower Female Die Cavity */}
            <path d="M 454 188 L 474 188 Q 563 226 652 188 L 672 188 L 672 246 L 454 246 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.8} />
            <text x={568} y={276} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              Die Width {fmtL(Number(metrics.louvreW), 1)} · Shear Gap {(Number(metrics.maxT) * 0.09).toFixed(2)} mm
            </text>
          </>
        );

      case 'chassis-datum-table':
        return (
          <>
            <text x={24} y={28} fontSize={10.5} fontWeight={600} fill="#0f172a">
              SIDE ELEVATION — TWIN RHS DATUM RAILS &amp; LEVELING LEGS
            </text>
            {/* Main RHS rail */}
            <rect x={32} y={136} width={320} height={24} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.7} />
            {/* Leveling jack-screw legs */}
            {[54, 186, 318].map((lx) => (
              <g key={lx}>
                <rect x={lx} y={160} width={14} height={74} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
                <rect x={lx - 6} y={234} width={26} height={8} fill="#f59e0b" stroke="#92400e" strokeWidth={1.2} />
              </g>
            ))}
            {/* Sliding datum towers holding chassis */}
            {[94, 266].map((tx) => (
              <g key={tx}>
                <rect x={tx} y={84} width={16} height={52} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
                <rect x={tx - 6} y={76} width={28} height={8} fill="#ea580c" />
              </g>
            ))}
            <line x1={68} y1={74} x2={316} y2={74} stroke="#2563eb" strokeWidth={4} />
            <text x={24} y={280} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Jig {fmtL(Number(metrics.length))} × {fmtL(Number(metrics.width))} · {String(metrics.railH)}×{String(metrics.railW)}×{String(metrics.railT)} RHS
            </text>
            <text x={24} y={298} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Mid-Bay Sag {String(metrics.midBayDeflMm)} mm · {Number(metrics.legPairs) * 2}× M24 Jack Feet
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              END SECTION — CROSS-BRIDGE &amp; CENTERLINE WIRE
            </text>
            <rect x={448} y={142} width={28} height={38} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.7} />
            <rect x={660} y={142} width={28} height={38} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.7} />
            <rect x={436} y={124} width={264} height={18} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.6} />
            <rect x={455} y={180} width={14} height={62} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={667} y={180} width={14} height={62} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
            <line x1={568} y1={60} x2={568} y2={252} stroke="#dc2626" strokeDasharray="5,3" strokeWidth={1.5} />
            <text x={568} y={272} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              Laser/Water Datum ±0.25 mm · Piano Wire Centerline
            </text>
          </>
        );

      case 'universal-compact-bender':
        return (
          <>
            <text x={24} y={28} fontSize={10.5} fontWeight={600} fill="#0f172a">
              PLAN VIEW — PIVOT DIE, BACK-STOP &amp; LEVERAGE SWING ARM
            </text>
            <rect x={58} y={76} width={186} height={156} rx={6} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.7} />
            <circle cx={152} cy={154} r={34} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={2} />
            <circle cx={152} cy={154} r={12} fill="#f59e0b" stroke="#92400e" strokeWidth={1.6} />
            {/* Workpiece flat bar */}
            <path d="M 48 118 L 152 118 Q 186 118 186 154 L 186 220" fill="none" stroke="#dc2626" strokeWidth={7} />
            {/* Leverage arm */}
            <line x1={152} y1={154} x2={342} y2={92} stroke="#0f172a" strokeWidth={8} strokeLinecap="round" />
            <circle cx={204} cy={137} r={9} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <text x={24} y={276} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Die R{fmtL(Number(metrics.dieR))} · Main Pin Ø{fmtL(Number(metrics.pinDia))} 4140
            </text>
            <text x={24} y={294} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Torque {String(metrics.bendMomentNm)} Nm · Pull {String(metrics.handPullN)} N · FOS {String(metrics.pinFos)}×
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE ELEVATION — TWIN STRADDLE ARM &amp; PEDESTAL MOUNT
            </text>
            <rect x={462} y={208} width={212} height={22} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.7} />
            <rect x={548} y={102} width={36} height={106} fill="#f59e0b" stroke="#92400e" strokeWidth={1.6} />
            <rect x={522} y={128} width={88} height={52} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
            <rect x={508} y={110} width={196} height={16} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={508} y={182} width={196} height={16} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <text x={568} y={266} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              Handle {fmtL(Number(metrics.handleL))} · Twin 16 mm Straddle Plates
            </text>
          </>
        );

      case 'engine-run-stand':
        return (
          <>
            <text x={24} y={28} fontSize={10.5} fontWeight={600} fill="#0f172a">
              SIDE ELEVATION — FRAME, RADIATOR &amp; CONTROL MAST
            </text>
            {/* Main RHS rail + 2 castors */}
            <rect x={44} y={214} width={296} height={18} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.7} />
            <circle cx={68} cy={244} r={12} fill="#334155" stroke="#0f172a" strokeWidth={1.5} />
            <circle cx={316} cy={244} r={12} fill="#334155" stroke="#0f172a" strokeWidth={1.5} />
            {/* Front Radiator Cradle */}
            <rect x={52} y={104} width={26} height={110} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.6} />
            {/* Sliding Mounts + Engine Block */}
            <rect x={122} y={158} width={18} height={56} fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            <rect x={232} y={158} width={18} height={56} fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            <rect x={106} y={96} width={156} height={74} rx={5} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.8} />
            {/* Rear Gauge Control Mast */}
            <rect x={312} y={76} width={14} height={138} fill="#64748b" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={294} y={66} width={44} height={24} fill="#fef3c7" stroke="#b45309" strokeWidth={1.5} />
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Frame {fmtL(Number(metrics.standL))} × {fmtL(Number(metrics.standW))} · Load {String(metrics.engMass)} kg
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Blip Roll FOS {String(metrics.rollStabilityFos)}× · Tip Angle {String(metrics.staticTipAngleDeg)}°
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              FRONT STABILITY ENVELOPE &amp; TRACK WIDTH
            </text>
            <rect x={464} y={214} width={208} height={18} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.7} />
            <circle cx={484} cy={244} r={12} fill="#334155" />
            <circle cx={652} cy={244} r={12} fill="#334155" />
            <polygon points="568,108 484,244 652,244" fill="#dbeafe" fillOpacity={0.45} stroke="#2563eb" strokeDasharray="5,3" strokeWidth={1.6} />
            <circle cx={568} cy={108} r={8} fill="#dc2626" />
            <text x={568} y={94} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#b91c1c">
              Engine CG
            </text>
            <text x={568} y={276} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              Track {fmtL(Number(metrics.standW))} · Stability Margin {String(metrics.rollStabilityFos)}×
            </text>
          </>
        );

      case 'vehicle-rotisserie':
        return (
          <>
            <text x={24} y={28} fontSize={10.5} fontWeight={600} fill="#0f172a">
              SIDE ELEVATION — HYDRAULIC MASTS, DROP-ARMS &amp; SHELL
            </text>
            {/* Floor Line & Center Telescoping Tie-Beam */}
            <line x1={26} y1={246} x2={354} y2={246} stroke="#94a3b8" strokeDasharray="4,3" />
            <rect x={54} y={224} width={272} height={10} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
            {/* Front & Rear Rolling H-Bases + Castors */}
            <rect x={36} y={220} width={44} height={14} fill="#64748b" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={300} y={220} width={44} height={14} fill="#64748b" stroke="#0f172a" strokeWidth={1.4} />
            {[42, 74, 306, 338].map((cx) => (
              <circle key={cx} cx={cx} cy={240} r={6} fill="#334155" stroke="#0f172a" strokeWidth={1.2} />
            ))}
            {/* Vertical Telescoping Masts & Long-Ram Hydraulic Jacks */}
            <rect x={50} y={120} width={16} height={100} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={314} y={120} width={16} height={100} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={38} y={142} width={8} height={74} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            <rect x={334} y={142} width={8} height={74} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            {/* Pivot Spindles + Index Discs + CG Drop-Arms */}
            <line x1={44} y1={134} x2={336} y2={134} stroke="#dc2626" strokeWidth={1.2} strokeDasharray="6,3" />
            <rect x={78} y={128} width={12} height={44} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.4} />
            <rect x={290} y={128} width={12} height={44} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.4} />
            {/* MK2 Escort / Generic Bodyshell Side Silhouette around CG line */}
            <path
              d="M 92 164 L 288 164 L 288 128 L 244 126 L 218 96 L 146 96 L 128 128 L 92 132 Z"
              fill="#dbeafe"
              fillOpacity={0.75}
              stroke="#1d4ed8"
              strokeWidth={1.8}
            />
            <text x={24} y={276} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Shell {fmtL(Number(metrics.bodyL))} × {fmtL(Number(metrics.bodyW))} ({String(metrics.shellMass)} kg) · CG +{fmtL(Number(metrics.cgH))}
            </text>
            <text x={24} y={294} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Pivot H {fmtL(Number(metrics.pivotHeightMm))} · Spindle Ø{fmtL(Number(metrics.spindleOD), 1)} (FOS {String(metrics.pivotFos)}×)
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              END ELEVATION — 360° SWING CIRCLE &amp; H-BASE STANCE
            </text>
            <line x1={426} y1={246} x2={710} y2={246} stroke="#94a3b8" strokeDasharray="4,3" />
            {/* Outrigger H-Base & Upright Mast */}
            <rect x={474} y={222} width={188} height={12} fill="#64748b" stroke="#0f172a" strokeWidth={1.5} />
            <circle cx={484} cy={240} r={6} fill="#334155" />
            <circle cx={652} cy={240} r={6} fill="#334155" />
            <rect x={560} y={126} width={16} height={96} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
            {/* Full 360° Swing Envelope Circle */}
            <circle cx={568} cy={138} r={78} fill="#eff6ff" fillOpacity={0.45} stroke="#2563eb" strokeDasharray="5,3" strokeWidth={1.7} />
            {/* Rotated Bodyshell End Section */}
            <g transform="translate(568, 138) rotate(32)">
              <rect x={-48} y={-24} width={96} height={34} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
              <polygon points="-40,-24 40,-24 30,-50 -30,-50" fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
            </g>
            <circle cx={568} cy={138} r={6} fill="#dc2626" />
            <text x={568} y={272} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              Swing Ø{fmtL(Number(metrics.maxSwingR) * 2)} · Track {fmtL(Number(metrics.standTrackW))} · 115 mm Clear
            </text>
          </>
        );

      case 'power-hacksaw':
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE ELEVATION — PRISMATIC BOW, VISE &amp; CRANK DRIVE
            </text>
            {/* Bed & Chip Pan */}
            <rect x={44} y={214} width={296} height={24} fill="#64748b" stroke="#0f172a" strokeWidth={1.6} />
            {/* Rear Motor & Crank Bull-Wheel */}
            <circle cx={68} cy={176} r={22} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            <circle cx={68} cy={176} r={6} fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            {/* Trunnion Post & Prismatic Guide Rails */}
            <rect x={112} y={144} width={22} height={70} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <line x1={122} y1={134} x2={316} y2={134} stroke="#475569" strokeWidth={4} />
            <line x1={122} y1={146} x2={316} y2={146} stroke="#475569" strokeWidth={4} />
            {/* Connecting Rod */}
            <line x1={84} y1={164} x2={156} y2={132} stroke="#b45309" strokeWidth={5} strokeLinecap="round" />
            {/* Deep U-Bow + Commercial Blade + Sliding Weight */}
            <path d="M 152 106 L 328 106 L 328 176 L 316 176 L 316 118 L 164 118 L 164 176 L 152 176 Z" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            <rect x={218} y={88} width={44} height={18} fill="#334155" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={164} y={168} width={152} height={8} fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            {/* Vise & Stock Workpiece */}
            <rect x={228} y={182} width={52} height={32} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <circle cx={254} cy={184} r={18} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.7} />
            <text x={24} y={276} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Blade {fmtL(Number(metrics.nomPinMm), 0)} × {fmtL(Number(metrics.bladeWidthMm), 1)} · Cap Ø{fmtL(Number(metrics.maxStockDia), 0)}
            </text>
            <text x={24} y={294} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Stroke {fmtL(Number(metrics.strokeLength), 0)} @ {String(metrics.strokesPerMin)} SPM ({String(metrics.avgCutSpeedMMin)} m/min)
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              UK / US COMMERCIAL BLADE CHUCK &amp; STEPPED PINS
            </text>
            {/* Slotted Universal Blade Tangs + Pin Slot */}
            <rect x={442} y={108} width={252} height={32} fill="#fef3c7" stroke="#b45309" strokeWidth={1.7} />
            {/* Saw Teeth along bottom edge */}
            <path
              d="M 442 140 L 450 148 L 458 140 L 466 148 L 474 140 L 482 148 L 490 140 L 498 148 L 506 140 L 514 148 L 522 140 L 530 148 L 538 140 L 546 148 L 554 140 L 562 148 L 570 140 L 578 148 L 586 140 L 594 148 L 602 140 L 610 148 L 618 140 L 626 148 L 634 140 L 642 148 L 650 140 L 658 148 L 666 140 L 674 148 L 682 140 L 694 140"
              fill="none"
              stroke="#b45309"
              strokeWidth={1.6}
            />
            {/* Front & Rear Slotted Chuck Blocks */}
            <rect x={426} y={96} width={44} height={56} fill="#cbd5e1" fillOpacity={0.65} stroke="#0f172a" strokeWidth={1.5} />
            <rect x={666} y={96} width={44} height={56} fill="#cbd5e1" fillOpacity={0.65} stroke="#0f172a" strokeWidth={1.5} />
            <circle cx={456} cy={124} r={6} fill="#1d4ed8" />
            <rect x={672} y={118} width={24} height={12} rx={6} fill="#ffffff" stroke="#1d4ed8" strokeWidth={1.6} />
            <circle cx={684} cy={124} r={5} fill="#1d4ed8" />
            <line x1={456} y1={174} x2={684} y2={174} stroke="#dc2626" strokeDasharray="5,3" />
            <text x={570} y={194} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              Pin Center {fmtL(Number(metrics.nomPinMm), 0)} ±18 mm (Metric &amp; Inch Blades)
            </text>
            <text x={570} y={216} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1d4ed8">
              Stepped Ø{String(metrics.pinDiaMm)} / 6.5 mm Pins
            </text>
            <text x={570} y={234} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1d4ed8">
              Bow Spine {String(metrics.bowSpineH)}×40 RHS (FOS {String(metrics.bowFos)}×)
            </text>
          </>
        );

      case 'mini-lathe': {
        const isDremel = String(metrics.headstockDrive) === 'rotary-dremel-micro';
        const isBelt = String(metrics.headstockDrive) === 'treadmill-dc-belt';
        return (
          <>
            <text x={24} y={28} fontSize={10.5} fontWeight={600} fill="#0f172a">
              FRONT ELEVATION — COUPLED POWERHEAD, WAYS &amp; TAILSTOCK
            </text>
            {/* Heavy Sand-Filled Channel Bed + Feet */}
            <rect x={28} y={222} width={328} height={22} fill="#64748b" stroke="#0f172a" strokeWidth={1.6} />
            <rect x={36} y={244} width={32} height={12} fill="#334155" />
            <rect x={316} y={244} width={32} height={12} fill="#334155" />
            {/* Linear Ways + Z Leadscrew */}
            <rect x={36} y={214} width={312} height={8} fill="#cbd5e1" stroke="#334155" strokeWidth={1.2} />
            <line x1={40} y1={233} x2={344} y2={233} stroke="#f59e0b" strokeWidth={2.5} strokeDasharray="3,2" />
            <circle cx={354} cy={233} r={8} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.4} />
            {/* Powerhead (Corded Drill / Dremel / Belt Motor) */}
            {isBelt ? (
              <>
                <rect x={30} y={162} width={44} height={50} rx={5} fill="#334155" stroke="#0f172a" strokeWidth={1.5} />
                <line x1={52} y1={162} x2={98} y2={132} stroke="#0f172a" strokeWidth={2.4} />
                <line x1={62} y1={188} x2={106} y2={156} stroke="#0f172a" strokeWidth={2.4} />
              </>
            ) : (
              <>
                <rect
                  x={28}
                  y={isDremel ? 132 : 122}
                  width={isDremel ? 56 : 54}
                  height={isDremel ? 24 : 38}
                  rx={6}
                  fill="#2563eb"
                  stroke="#1e3a8a"
                  strokeWidth={1.5}
                />
                {!isDremel && (
                  <path d="M 38 160 L 48 160 L 54 196 L 36 196 Z" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth={1.3} />
                )}
                {/* Split Neck Clamp */}
                <rect x={76} y={128} width={14} height={86} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
                {/* Flexible Spider Coupling */}
                <rect x={90} y={136} width={14} height={16} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
              </>
            )}
            {/* Twin Pillow Block Spindle + Chuck */}
            <rect x={106} y={130} width={14} height={84} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={136} y={130} width={14} height={84} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <line x1={96} y1={144} x2={166} y2={144} stroke="#0f172a" strokeWidth={6} />
            <rect x={156} y={120} width={22} height={48} fill="#475569" stroke="#0f172a" strokeWidth={1.6} />
            {/* Turned Workpiece + Centerline */}
            <rect x={178} y={134} width={92} height={20} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
            <line x1={24} y1={144} x2={358} y2={144} stroke="#dc2626" strokeWidth={1.1} strokeDasharray="5,3" />
            {/* Carriage Saddle + Cross-Slide + Toolpost */}
            <rect x={196} y={196} width={60} height={18} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={210} y={178} width={34} height={18} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={218} y={154} width={18} height={24} fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            <polygon points="222,154 222,146 230,154" fill="#0f172a" />
            {/* Sliding Tailstock + Live Center */}
            <rect x={294} y={130} width={44} height={84} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <polygon points="270,144 294,137 294,151" fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            <circle cx={346} cy={144} r={10} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.4} />
            <text x={24} y={278} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Swing {fmtL(Number(metrics.swingMm), 0)} × Centers {fmtL(Number(metrics.centersMm), 0)} · Chuck Ø{fmtL(Number(metrics.chuckDia), 0)}
            </text>
            <text x={24} y={296} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Center H {fmtL(Number(metrics.centerH), 1)} · Bed {fmtL(Number(metrics.bedLengthMm), 0)} · {String(metrics.rpm)} RPM
            </text>

            {/* Right: End Cross-Section */}
            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              END SECTION — BED WAYS, CENTER HEIGHT &amp; TOOLPOST
            </text>
            {/* Channel Bed + Sand Core */}
            <rect x={478} y={214} width={184} height={36} fill="#64748b" stroke="#0f172a" strokeWidth={1.6} />
            <rect x={492} y={222} width={156} height={20} fill="#fef3c7" stroke="#b45309" strokeDasharray="3,2" />
            <text x={570} y={236} textAnchor="middle" fontSize={9.5} fontFamily="monospace" fill="#92400e">
              SAND / EPOXY-GRANITE CORE
            </text>
            {/* Twin Supported Ways */}
            <circle cx={508} cy={204} r={9} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            <circle cx={632} cy={204} r={9} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            {/* Carriage + Cross-Slide + Toolbit on Centerline */}
            <rect x={488} y={182} width={164} height={14} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={582} y={154} width={54} height={28} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={596} y={128} width={28} height={26} fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            <line x1={576} y1={134} x2={618} y2={134} stroke="#0f172a" strokeWidth={4} />
            {/* Spindle Chuck Circle */}
            <circle cx={542} cy={134} r={34} fill="#dbeafe" fillOpacity={0.75} stroke="#1d4ed8" strokeWidth={1.8} />
            <circle cx={542} cy={134} r={10} fill="#334155" />
            <line x1={470} y1={134} x2={672} y2={134} stroke="#dc2626" strokeDasharray="4,3" />
            <line x1={542} y1={72} x2={542} y2={212} stroke="#dc2626" strokeDasharray="4,3" />
            <text x={570} y={276} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#1e293b">
              Tool Bit Tip Shimmed Dead on Center H ({fmtL(Number(metrics.centerH), 1)})
            </text>
            <text x={570} y={294} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#1d4ed8">
              Spindle Shaft Ø{fmtL(Number(metrics.spindleShaftDia), 0)} · Pitch {fmtL(Number(metrics.leadPitchMm), 2)}
            </text>
          </>
        );
      }

      case 'mini-mill': {
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE ELEVATION — RIGID COLUMN, Z-SLIDE &amp; POWERHEAD
            </text>
            {/* Heavy Bolted Base Plate */}
            <rect x={44} y={232} width={286} height={18} fill="#64748b" stroke="#0f172a" strokeWidth={1.6} />
            {/* Sand-Filled Column + Triangular Side Gusset */}
            <rect x={68} y={54} width={44} height={178} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.7} />
            <polygon points="112,232 162,232 112,164" fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            {/* Top Z-Axis Handwheel + Leadscrew */}
            <rect x={92} y={44} width={44} height={10} fill="#334155" />
            <circle cx={114} cy={38} r={8} fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            <line x1={118} y1={54} x2={118} y2={198} stroke="#475569" strokeWidth={3.5} />
            {/* Z-Carriage + Split Spindle Clamp + Powerhead (Router/Drill/Dremel/ER11) */}
            <rect x={112} y={96} width={22} height={68} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={134} y={108} width={66} height={16} fill="#f59e0b" stroke="#92400e" strokeWidth={1.5} />
            <rect x={134} y={136} width={66} height={14} fill="#f59e0b" stroke="#92400e" strokeWidth={1.5} />
            <rect x={162} y={76} width={40} height={82} rx={5} fill="#2563eb" stroke="#1e3a8a" strokeWidth={1.6} />
            {/* Collet & Endmill */}
            <rect x={174} y={158} width={16} height={12} fill="#334155" />
            <line x1={182} y1={170} x2={182} y2={196} stroke="#dc2626" strokeWidth={4} />
            {/* Stacked XY Compound Table + Mini Vise + Workpiece */}
            <rect x={136} y={214} width={162} height={18} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={122} y={198} width={186} height={16} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={158} y={182} width={58} height={16} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={168} y={176} width={34} height={10} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.4} />
            <circle cx={316} cy={206} r={9} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            {/* Throat Dimension */}
            <line x1={112} y1={66} x2={182} y2={66} stroke="#1d4ed8" strokeDasharray="4,2" />
            <text x={24} y={278} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              X×Y×Z: {fmtL(Number(metrics.xTrav), 0)} × {fmtL(Number(metrics.yTrav), 0)} × {fmtL(Number(metrics.zTrav), 0)} · Throat {fmtL(Number(metrics.throatReachMm), 0)}
            </text>
            <text x={24} y={296} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Spindle Collar Ø{Number(metrics.clampDiaMm).toFixed(1)} mm · Col Flex {fmtL(Number(metrics.colDeflMm), 3)}
            </text>

            {/* Right: Front Elevation & Tramming Sweep */}
            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              FRONT ELEVATION — COLUMN TRAMMING &amp; XY STAGE
            </text>
            <rect x={442} y={232} width={256} height={18} fill="#64748b" stroke="#0f172a" strokeWidth={1.6} />
            <rect x={542} y={54} width={56} height={178} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            {/* Twin Z Rails */}
            <line x1={552} y1={62} x2={552} y2={198} stroke="#475569" strokeWidth={3} />
            <line x1={588} y1={62} x2={588} y2={198} stroke="#475569" strokeWidth={3} />
            {/* Z Carriage + Spindle Centered */}
            <rect x={534} y={96} width={72} height={66} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={550} y={76} width={40} height={82} rx={5} fill="#2563eb" stroke="#1e3a8a" strokeWidth={1.6} />
            <line x1={570} y1={158} x2={570} y2={196} stroke="#dc2626" strokeWidth={3.5} />
            {/* Wide X-Table + Dual X Handwheels */}
            <rect x={456} y={214} width={228} height={18} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={446} y={198} width={248} height={16} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <circle cx={434} cy={206} r={9} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            <circle cx={706} cy={206} r={9} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            <text x={570} y={276} textAnchor="middle" fontSize={9.4} fontFamily="monospace" fill="#1e293b">
              Shim Base Flange for ≤ 0.05 mm Tram Error Over Ø120 mm Sweep
            </text>
            <text x={570} y={294} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#1d4ed8">
              Col H {fmtL(Number(metrics.colHeightMm), 0)} · Endmill Ø{fmtL(Number(metrics.cutterDia), 1)} · Alu DOC {fmtL(Number(metrics.recDocAluMm), 2)}
            </text>
          </>
        );
      }

      case 'benchtop-vertical-mill': {
        const isDaedalus = String(metrics.spindleType ?? 'daedalus-600w-er11') === 'daedalus-600w-er11';
        return (
          <>
            <text x={24} y={28} fontSize={10.2} fontWeight={600} fill="#0f172a">
              SIDE ELEVATION — SHS COLUMN, GUSSETS &amp; SBR20 Z-SLIDE
            </text>
            {/* Heavy Steel Baseplate */}
            <rect x={36} y={232} width={302} height={18} fill="#64748b" stroke="#0f172a" strokeWidth={1.6} />
            {/* Rear Triangular Gusset (Rear Face Welded) */}
            <polygon points="44,232 82,232 82,162" fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            {/* Welded SHS Column */}
            <rect x={82} y={50} width={44} height={182} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.7} />
            {/* Side Triangular Gusset (Side Face Welded — Front Face Unwelded!) */}
            <polygon points="104,232 152,232 104,168" fill="#94a3b8" fillOpacity={0.85} stroke="#0f172a" strokeWidth={1.4} strokeDasharray="3,2" />
            {/* Top Bearing Cap + Thrust Bearing + Tr12x2 Z-Handwheel */}
            <rect x={80} y={40} width={66} height={10} fill="#334155" stroke="#0f172a" strokeWidth={1.3} />
            <circle cx={136} cy={32} r={9} fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            <line x1={136} y1={50} x2={136} y2={196} stroke="#d97706" strokeWidth={3} strokeDasharray="3,2" />
            {/* SBR20 Supported Rail on Unwelded Front Face */}
            <rect x={126} y={56} width={10} height={148} fill="#e2e8f0" stroke="#334155" strokeWidth={1.3} />
            {/* Z-Carriage Steel Plate + Positive Z-Lock Bolt */}
            <rect x={136} y={88} width={14} height={74} fill="#475569" stroke="#0f172a" strokeWidth={1.5} />
            <circle cx={143} cy={98} r={4} fill="#f59e0b" stroke="#78350f" strokeWidth={1.2} />
            {/* 4-Bolt Machined Split Clamp + Brushless ER11 Spindle */}
            <rect x={150} y={102} width={58} height={36} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <rect
              x={178}
              y={70}
              width={36}
              height={86}
              rx={4}
              fill={isDaedalus ? '#1e293b' : '#2563eb'}
              stroke="#0f172a"
              strokeWidth={1.6}
            />
            {/* Silver Endbell + Integral ER11 Collet & 1-Flute Carbide Cutter */}
            <rect x={178} y={142} width={36} height={14} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.2} />
            <rect x={189} y={156} width={14} height={14} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.2} />
            <line x1={196} y1={170} x2={196} y2={196} stroke="#dc2626" strokeWidth={3.5} />
            {/* Cast-Iron X-Y Cross-Slide Table + Toolmaker Vise + HE30 Billet */}
            <rect x={148} y={214} width={166} height={18} fill="#64748b" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={134} y={198} width={190} height={16} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={168} y={184} width={56} height={14} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.3} />
            <rect x={178} y={176} width={36} height={10} fill="#bfdbfe" stroke="#1d4ed8" strokeWidth={1.4} />
            <circle cx={332} cy={206} r={8} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            {/* Throat Callout Line */}
            <line x1={126} y1={60} x2={196} y2={60} stroke="#1d4ed8" strokeWidth={1.3} strokeDasharray="4,2" />
            <text x={161} y={56} textAnchor="middle" fontSize={9} fontFamily="monospace" fill="#1d4ed8">
              Throat {fmtL(Number(metrics.throatReach), 0)}
            </text>
            <text x={24} y={276} fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              SHS {String(metrics.colSize)}×{String(metrics.colSize)}×{String(metrics.colWall)} ({String(metrics.stiffnessVsDrillStand)}× Rigid) · 100N Flex {fmtL(Number(metrics.colDefl100NGussetMm), 4)}
            </text>
            <text x={24} y={294} fontSize={9.2} fontFamily="monospace" fill="#1d4ed8">
              Clamp Ø{Number(metrics.clampDiaMm).toFixed(Number.isInteger(Number(metrics.clampDiaMm)) ? 0 : 1)} mm · Z-Dial {Number(metrics.zDialResMm).toFixed(2)}/div · Base {fmtL(Number(metrics.baseWidth), 0)}×{fmtL(Number(metrics.baseDepth), 0)}
            </text>

            {/* Right: Front Elevation & Float-Glass Tramming */}
            <text x={404} y={28} fontSize={10.2} fontWeight={600} fill="#0f172a">
              FRONT ELEVATION — TWIN SBR20 &amp; TRAM SHIMS
            </text>
            <rect x={436} y={232} width={268} height={18} fill="#64748b" stroke="#0f172a" strokeWidth={1.6} />
            {/* Twin Side Gussets Visible on Left & Right of Column */}
            <polygon points="540,232 486,232 540,164" fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <polygon points="600,232 654,232 600,164" fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            {/* SHS Column */}
            <rect x={540} y={50} width={60} height={182} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            {/* Twin SBR20 Rails + Center Tr12 Leadscrew */}
            <line x1={550} y1={58} x2={550} y2={200} stroke="#475569" strokeWidth={4} />
            <line x1={590} y1={58} x2={590} y2={200} stroke="#475569" strokeWidth={4} />
            <line x1={570} y1={44} x2={570} y2={200} stroke="#d97706" strokeWidth={3} strokeDasharray="3,2" />
            <circle cx={570} cy={32} r={9} fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            {/* Steel Z-Carriage Plate + 4-Bolt Split Clamp + Spindle */}
            <rect x={526} y={88} width={88} height={74} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={542} y={102} width={56} height={36} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.4} />
            <rect
              x={552}
              y={70}
              width={36}
              height={86}
              rx={4}
              fill={isDaedalus ? '#1e293b' : '#2563eb'}
              stroke="#0f172a"
              strokeWidth={1.6}
            />
            <line x1={570} y1={156} x2={570} y2={196} stroke="#dc2626" strokeWidth={3.5} />
            {/* Cast-Iron X-Y Table + Handwheels */}
            <rect x={460} y={214} width={220} height={18} fill="#64748b" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={446} y={198} width={248} height={16} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <circle cx={434} cy={206} r={8.5} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            <circle cx={706} cy={206} r={8.5} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            <text x={570} y={276} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              Vc {String(metrics.vcMMin)} m/min · fz {Number(metrics.chipLoadMm).toFixed(4)} · {String(metrics.manualCrankRpm)} RPM ({String(metrics.manualCrankHz)}/s)
            </text>
            <text x={570} y={294} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1d4ed8">
              MRR {String(metrics.mrrMm3Min)} mm³/min · {String(metrics.netCutPowerW)} W · {String(metrics.peakLateralN)} N · {String(metrics.railCenterSpacingMm)} mm Pitch
            </text>
          </>
        );
      }

      case 'fixed-bridge-cnc-mill': {
        const isSquare = String(metrics.mountStyle ?? 'round-clamp') === 'square-flange';
        const is2200w = Number(metrics.spindlePowerW ?? 2200) >= 2000;
        return (
          <>
            <text x={24} y={28} fontSize={10.2} fontWeight={600} fill="#0f172a">
              FRONT ELEVATION — DUAL-COLUMN FIXED BRIDGE &amp; X/Z HEAD
            </text>
            {/* Base Bed Frame */}
            <rect x={36} y={230} width={316} height={20} fill="#475569" stroke="#0f172a" strokeWidth={1.6} />
            {/* Left & Right Fixed-Bridge Upright Columns */}
            <rect x={48} y={62} width={34} height={168} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.6} />
            <rect x={306} y={62} width={34} height={168} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.6} />
            {/* Heavy Fixed Bridge Beam + Twin X Profile Rails */}
            <rect x={44} y={76} width={300} height={42} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.8} />
            <line x1={82} y1={86} x2={306} y2={86} stroke="#334155" strokeWidth={3.5} />
            <line x1={82} y1={108} x2={306} y2={108} stroke="#334155" strokeWidth={3.5} />
            <line x1={82} y1={97} x2={306} y2={97} stroke="#d97706" strokeWidth={2.5} strokeDasharray="4,2" />
            {/* X Stepper Motor */}
            <rect x={340} y={84} width={22} height={24} rx={2} fill="#1e293b" stroke="#0f172a" strokeWidth={1.4} />
            {/* Z-Axis Carriage & Spindle Mount */}
            <rect x={166} y={80} width={56} height={74} fill="#64748b" stroke="#0f172a" strokeWidth={1.5} />
            <rect
              x={isSquare ? 174 : 176}
              y={54}
              width={isSquare ? 40 : 36}
              height={102}
              rx={isSquare ? 2 : 5}
              fill={is2200w ? '#1e3a8a' : '#1e293b'}
              stroke="#0f172a"
              strokeWidth={1.6}
            />
            <rect x={182} y={156} width={24} height={14} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.3} />
            <line x1={194} y1={170} x2={194} y2={196} stroke="#dc2626" strokeWidth={3.5} />
            {/* Moving 6082-T6 Table & Saddle */}
            <rect x={110} y={214} width={168} height={16} fill="#64748b" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={96} y={198} width={196} height={16} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            {/* Span dimension */}
            <line x1={82} y1={52} x2={306} y2={52} stroke="#1d4ed8" strokeWidth={1.2} strokeDasharray="3,2" />
            <text x={194} y={48} textAnchor="middle" fontSize={8.8} fontFamily="monospace" fill="#1d4ed8">
              Span {String(metrics.bridgeSpanMm)} mm · X {String(metrics.xTravel)} mm
            </text>
            <text x={24} y={276} fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              Bridge {String(metrics.bridgeH)}×{String(metrics.bridgeB)} · Flex {(Number(metrics.totalFrameFlex100NMm) * 1000).toFixed(2)} µm/100N
            </text>
            <text x={24} y={294} fontSize={9.2} fontFamily="monospace" fill="#1d4ed8">
              {String(metrics.spindlePowerW)} W · {String(metrics.ratedTorqueNm)} N·m · Ø{Number(metrics.clampDiaMm).toFixed(1)} {isSquare ? '(Sq)' : '(Rnd)'}
            </text>

            {/* Right: Side Elevation — Moving Y-Table & Gussets */}
            <text x={404} y={28} fontSize={10.2} fontWeight={600} fill="#0f172a">
              SIDE ELEVATION — MOVING Y-TABLE &amp; PORTAL GUSSET
            </text>
            <rect x={420} y={230} width={300} height={20} fill="#475569" stroke="#0f172a" strokeWidth={1.6} />
            <rect x={534} y={62} width={44} height={168} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.6} />
            <polygon points="534,230 468,230 534,158" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
            <polygon points="578,230 638,230 578,162" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={578} y={76} width={34} height={42} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            <rect x={612} y={80} width={16} height={74} fill="#64748b" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={628} y={54} width={36} height={102} rx={isSquare ? 2 : 5} fill={is2200w ? '#1e3a8a' : '#1e293b'} stroke="#0f172a" strokeWidth={1.6} />
            <line x1={646} y1={156} x2={646} y2={196} stroke="#dc2626" strokeWidth={3.5} />
            <rect x={516} y={214} width={162} height={16} fill="#64748b" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={498} y={198} width={198} height={16} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={720} y={218} width={22} height={22} rx={2} fill="#1e293b" stroke="#0f172a" strokeWidth={1.3} />
            <text x={570} y={276} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              Y {String(metrics.yTravel)} · Z {String(metrics.zTravel)} · Clear {String(metrics.clearanceUnderBridgeMm)} mm
            </text>
            <text x={570} y={294} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1d4ed8">
              Nc {String(metrics.criticalRpm)} RPM · Rapid {(Number(metrics.maxSafeRapidMmMin) / 1000).toFixed(1)} m/min · ~{Number(metrics.totalMassKg).toFixed(0)} kg
            </text>
          </>
        );
      }

      case 'tube-beader': {
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE SECTION — MANDREL, CONVEX ROLL &amp; DEPTH COLLAR
            </text>
            {/* Vise Tang / Base */}
            <rect x={110} y={248} width={64} height={24} fill="#475569" stroke="#0f172a" strokeWidth={1.5} />
            {/* C-Frame Cheek */}
            <path
              d="M 88 92 L 222 92 L 222 128 L 136 128 L 136 212 L 222 212 L 222 248 L 88 248 Z"
              fill="#cbd5e1"
              stroke="#0f172a"
              strokeWidth={1.7}
            />
            {/* Upper Screw & Star Knob */}
            <rect x={188} y={64} width={14} height={28} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
            <rect x={174} y={50} width={42} height={14} rx={4} fill="#1e293b" />
            {/* Sliding Upper Block & Convex Bead Roller */}
            <rect x={178} y={128} width={36} height={28} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.4} />
            <circle cx={238} cy={148} r={20} fill="#f59e0b" stroke="#92400e" strokeWidth={1.6} />
            {/* Lower Cantilevered 4140 Mandrel + Groove + Depth Stop */}
            <rect x={122} y={178} width={174} height={18} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.5} />
            <rect x={232} y={178} width={12} height={5} fill="#1e40af" />
            <rect x={208} y={170} width={12} height={34} fill="#b45309" stroke="#78350f" strokeWidth={1.3} />
            {/* Workpiece Tube Cutaway + Formed Bead */}
            <path
              d="M 220 166 L 232 166 Q 238 156 244 166 L 344 166 M 220 208 L 344 208"
              fill="none"
              stroke="#dc2626"
              strokeWidth={3}
            />
            <text x={24} y={292} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Tube Ø{fmtL(Number(metrics.minTubeOd), 1)}–{fmtL(Number(metrics.maxTubeOd), 1)} · Mandrel Ø{fmtL(Number(metrics.mandrelDia), 1)}
            </text>
            <text x={24} y={310} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Bead {fmtL(Number(metrics.beadHeight), 1)} × {fmtL(Number(metrics.beadGrooveW), 1)} · Setback {fmtL(Number(metrics.beadOffset), 1)}
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              GEAR END — SYNCHRONIZED DRIVE &amp; CRANK LEVER
            </text>
            {/* Synchronized Spur Gears */}
            <circle cx={536} cy={136} r={34} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.8} strokeDasharray="6,3" />
            <circle cx={536} cy={136} r={11} fill="#64748b" stroke="#0f172a" strokeWidth={1.4} />
            <circle cx={536} cy={204} r={34} fill="#cbd5e1" stroke="#1d4ed8" strokeWidth={1.8} strokeDasharray="6,3" />
            <circle cx={536} cy={204} r={11} fill="#2563eb" stroke="#1e3a8a" strokeWidth={1.4} />
            {/* Hand Crank Arm */}
            <line x1={536} y1={204} x2={656} y2={132} stroke="#ea580c" strokeWidth={7} strokeLinecap="round" />
            <circle cx={656} cy={132} r={10} fill="#1e293b" />
            <text x={570} y={276} textAnchor="middle" fontSize={9.4} fontFamily="monospace" fill="#1e293b">
              Mod-{metrics.gearMod} {metrics.gearTeeth}T:{metrics.gearTeeth}T Sync Spur Drive (No Tube Slip)
            </text>
            <text x={570} y={294} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#1d4ed8">
              Pinch {(Number(metrics.pinchForceN) / 1000).toFixed(2)} kN · Pull {metrics.crankPullN} N · Mandrel FOS {metrics.mandrelFos}×
            </text>
          </>
        );
      }

      case 'sheet-punch-crimper': {
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE ELEVATION — C-THROAT &amp; COMPOUND CAM LEVER
            </text>
            {/* Twin C-Frame Plate */}
            <path
              d="M 64 102 L 222 102 L 222 150 L 128 150 L 128 202 L 222 202 L 222 248 L 64 248 Z"
              fill="#cbd5e1"
              stroke="#0f172a"
              strokeWidth={1.7}
            />
            {/* Upper & Lower Compound Handles */}
            <line x1={154} y1={246} x2={346} y2={246} stroke="#475569" strokeWidth={9} strokeLinecap="round" />
            <line x1={174} y1={118} x2={344} y2={88} stroke="#dc2626" strokeWidth={9} strokeLinecap="round" />
            {/* Eccentric Cam Pivot & Ram Plunger */}
            <circle cx={174} cy={118} r={8} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={188} y={132} width={22} height={36} fill="#2563eb" stroke="#1e3a8a" strokeWidth={1.5} />
            {/* Punch / Crimper Head & Lower Die */}
            <rect x={193} y={168} width={12} height={22} fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            <rect x={184} y={202} width={30} height={18} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            {/* Sheet Workpiece */}
            <line x1={146} y1={194} x2={294} y2={194} stroke="#0284c7" strokeWidth={3.5} />
            <text x={24} y={292} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Throat {fmtL(Number(metrics.throat), 0)} · Lever {fmtL(Number(metrics.leverLen), 0)} ({metrics.mechAdv}:1)
            </text>
            <text x={24} y={310} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Ram {(Number(metrics.peakRamForceN) / 1000).toFixed(2)} kN · Grip {metrics.gripForceN} N · Pin FOS {metrics.pinFos}×
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              INTERCHANGEABLE PUNCH/DIE &amp; JOGGLE JAW DETAIL
            </text>
            {/* Punch & Cleared Die Section */}
            <rect x={442} y={76} width={30} height={68} fill="#f59e0b" stroke="#92400e" strokeWidth={1.5} />
            <polygon points="452,144 462,144 457,150" fill="#1e293b" />
            <line x1={418} y1={156} x2={496} y2={156} stroke="#0284c7" strokeWidth={4} />
            <polygon points="424,162 446,162 444,218 424,218" fill="#64748b" stroke="#0f172a" strokeWidth={1.4} />
            <polygon points="468,162 490,162 490,218 470,218" fill="#64748b" stroke="#0f172a" strokeWidth={1.4} />
            <text x={457} y={238} textAnchor="middle" fontSize={9.5} fontFamily="monospace" fill="#1e293b">
              Ø{fmtL(Number(metrics.maxHoleDia), 1)} / Die Ø{fmtL(Number(metrics.dieBoreMm), 2)}
            </text>
            {/* Stepped Lap-Flange Joggle Jaw Profile */}
            <path d="M 556 108 L 622 108 L 622 138 L 652 138 L 652 152 L 556 152 Z" fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.5} />
            <path d="M 556 164 L 616 164 L 630 176 L 688 176" fill="none" stroke="#dc2626" strokeWidth={4} />
            <path d="M 556 186 L 652 186 L 652 218 L 620 218 L 620 198 L 556 198 Z" fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <text x={626} y={238} textAnchor="middle" fontSize={9.5} fontFamily="monospace" fill="#1e293b">
              Joggle {fmtL(Number(metrics.flangeStepW), 1)} × {fmtL(Number(metrics.joggleOffsetMm), 2)}
            </text>
            <text x={570} y={294} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#1d4ed8">
              Quick-Swap O1/D2 Heads · Throat Flex {fmtL(Number(metrics.throatDeflMm), 3)}
            </text>
          </>
        );
      }

      case 'matched-bending-seamers': {
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE ELEVATION — 4-BAR COMPOUND PARALLEL SEAMER
            </text>
            {/* Upper & Lower Jaw Carriers with 3.5 deg front relief */}
            <polygon points="84,126 176,126 170,152 84,152" fill="#94a3b8" stroke="#0f172a" strokeWidth={1.6} />
            <polygon points="84,174 170,174 176,200 84,200" fill="#64748b" stroke="#0f172a" strokeWidth={1.6} />
            {/* Bolt-On Non-Marring Brass / Delrin Jaw Inserts */}
            <rect x={86} y={152} width={84} height={9} rx={2} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            <rect x={86} y={165} width={84} height={9} rx={2} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            {/* Depth Index Witness Ticks on Upper Jaw */}
            <line x1={106} y1={126} x2={106} y2={134} stroke="#0f172a" strokeWidth={1.2} />
            <line x1={126} y1={126} x2={126} y2={134} stroke="#0f172a" strokeWidth={1.2} />
            <line x1={146} y1={126} x2={146} y2={134} stroke="#0f172a" strokeWidth={1.2} />
            {/* Thin-Gauge Sheet Coupon Folding Over Nose Radius */}
            <path d="M 38 112 L 72 162 L 154 162" fill="none" stroke="#0284c7" strokeWidth={3.5} strokeLinecap="round" />
            <text x={54} y={104} fontSize={9.5} fontWeight={600} fill="#0369a1">
              R{fmtL(Number(metrics.jawNoseR), 2)}
            </text>
            {/* CNC-Plasma Compound Cheek Plate & 4x Pivot Pins */}
            <polygon points="164,116 232,120 232,206 164,210" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            <circle cx={178} cy={138} r={5.5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            <circle cx={178} cy={188} r={5.5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            <circle cx={216} cy={142} r={5.5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            <circle cx={216} cy={184} r={5.5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            {/* Compact Handles + Return Coil */}
            <line x1={216} y1={142} x2={346} y2={114} stroke="#dc2626" strokeWidth={9} strokeLinecap="round" />
            <line x1={216} y1={184} x2={346} y2={212} stroke="#475569" strokeWidth={9} strokeLinecap="round" />
            <line x1={258} y1={134} x2={258} y2={192} stroke="#16a34a" strokeWidth={2.5} strokeDasharray="3,2" />
            <text x={24} y={292} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Jaw {fmtL(Number(metrics.jawWidth), 0)} × {fmtL(Number(metrics.jawDepth), 0)} · Handle {fmtL(Number(metrics.handleLen), 0)} ({metrics.mechAdv}:1)
            </text>
            <text x={24} y={310} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Clamp {metrics.clampForceN} N · Grip {metrics.handGripN} N · Pin FOS {metrics.pinFos}×
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              MATCHED {metrics.toolCount}× HEAD PROFILES &amp; SPRINGBACK
            </text>
            {/* Wide Straight Jaw */}
            <rect x={418} y={66} width={96} height={48} rx={3} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.6} />
            <rect x={418} y={104} width={96} height={10} fill="#f59e0b" stroke="#92400e" strokeWidth={1.2} />
            <text x={466} y={132} textAnchor="middle" fontSize={9.5} fontFamily="monospace" fill="#1e293b">
              Wide {fmtL(Number(metrics.jawWidth), 0)}
            </text>
            {/* 45° / 90° Cranked Offset Jaw */}
            <polygon points="546,66 616,66 616,96 594,114 546,114" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            <rect x={546} y={104} width={48} height={10} fill="#f59e0b" stroke="#92400e" strokeWidth={1.2} />
            <text x={580} y={132} textAnchor="middle" fontSize={9.5} fontFamily="monospace" fill="#1e293b">
              45°/90° Offset
            </text>
            {/* Narrow Tight-Access Curved Lip */}
            <rect x={648} y={66} width={52} height={48} rx={8} fill="#bfdbfe" stroke="#1d4ed8" strokeWidth={1.6} />
            <rect x={648} y={104} width={52} height={10} fill="#f59e0b" stroke="#92400e" strokeWidth={1.2} />
            <text x={674} y={132} textAnchor="middle" fontSize={9.5} fontFamily="monospace" fill="#1e293b">
              Narrow {fmtL(Number(metrics.narrowJawW), 0)}
            </text>
            {/* Springback Compensation & Cheek Relief Box */}
            <path d="M 432 232 L 538 232 L 552 174" fill="none" stroke="#94a3b8" strokeWidth={2.5} strokeDasharray="4,3" />
            <path d="M 432 232 L 538 232 L 534 172" fill="none" stroke="#dc2626" strokeWidth={3} />
            <text x={625} y={196} textAnchor="middle" fontSize={10} fontWeight={600} fill="#b91c1c">
              +{metrics.springbackDeg}° Overbend
            </text>
            <text x={625} y={214} textAnchor="middle" fontSize={9.5} fontFamily="monospace" fill="#1e293b">
              3.5° Cheek Relief
            </text>
            <text x={570} y={294} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#1d4ed8">
              Fold {metrics.wristTorqueNm} N·m · Min Safe R{fmtL(Number(metrics.minSafeNoseR), 2)} · {metrics.cheekPlateT} mm Plate
            </text>
          </>
        );
      }

      case 'panel-slappers-dollies': {
        return (
          <>
            <text x={24} y={28} fontSize={10.2} fontWeight={600} fill="#0f172a">
              SIDE ACTION — OFF-DOLLY PLANISHING SLAPPER
            </text>
            {/* Domed RS200 Aluminium Skin */}
            <path d="M 42 192 Q 186 154 338 192" fill="none" stroke="#0284c7" strokeWidth={4} strokeLinecap="round" />
            {/* Crowned Heel Dolly beneath off-dolly zone */}
            <path
              d="M 154 252 L 238 252 Q 248 212 222 198 Q 196 184 164 198 Q 144 212 154 252 Z"
              fill="#94a3b8"
              stroke="#0f172a"
              strokeWidth={1.6}
            />
            <text x={196} y={268} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              Heel Dolly R{fmtL(Number(metrics.crownR), 0)}
            </text>
            {/* Cranked 5160 Spring-Steel Smooth Planishing Slapper */}
            <path
              d="M 48 92 L 154 92 Q 184 92 204 128 L 322 128 Q 334 128 332 138 L 200 138 Q 178 102 150 102 L 48 102 Z"
              fill="#cbd5e1"
              stroke="#0f172a"
              strokeWidth={1.6}
            />
            {/* Walnut/Ash Handle Scales + Brass Rivets */}
            <rect x={46} y={84} width={96} height={24} rx={5} fill="#b45309" stroke="#78350f" strokeWidth={1.4} />
            <circle cx={68} cy={96} r={3.2} fill="#fbbf24" stroke="#78350f" strokeWidth={1} />
            <circle cx={96} cy={96} r={3.2} fill="#fbbf24" stroke="#78350f" strokeWidth={1} />
            <circle cx={124} cy={96} r={3.2} fill="#fbbf24" stroke="#78350f" strokeWidth={1} />
            {/* Off-dolly strike trajectory arrow */}
            <path d="M 278 144 L 278 170" stroke="#dc2626" strokeWidth={2.2} strokeDasharray="3,2" />
            <polygon points="273,168 283,168 278,176" fill="#dc2626" />
            <text x={278} y={118} textAnchor="middle" fontSize={9.2} fontWeight={600} fill="#b91c1c">
              Off-Dolly High Spot
            </text>
            <text x={24} y={292} fontSize={10} fontFamily="monospace" fill="#1e293b">
              Leaf {fmtL(Number(metrics.slapperLen), 0)} × {fmtL(Number(metrics.slapperW), 0)} × {fmtL(Number(metrics.slapperT), 1)} · {metrics.modalWhipHz} Hz Whip
            </text>
            <text x={24} y={310} fontSize={10} fontFamily="monospace" fill="#1d4ed8">
              Dolly {metrics.primaryDollyKg} kg · Inertia Ratio {metrics.inertiaRatio}:1
            </text>

            <text x={400} y={28} fontSize={10.2} fontWeight={600} fill="#0f172a">
              MATCHED {metrics.slapperCount}× SLAPPERS &amp; {metrics.dollyCount}× CROWN DOLLIES
            </text>
            {/* Cross-Scored Shrinking Slapper Face Detail */}
            <rect x={418} y={64} width={116} height={38} rx={4} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <line x1={428} y1={72} x2={524} y2={94} stroke="#475569" strokeWidth={1.3} />
            <line x1={428} y1={94} x2={524} y2={72} stroke="#475569" strokeWidth={1.3} />
            <line x1={454} y1={66} x2={498} y2={100} stroke="#475569" strokeWidth={1.3} />
            <text x={476} y={118} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              1.5 mm Shrinker Pad
            </text>
            {/* Smooth Planishing Face Detail */}
            <rect x={576} y={64} width={132} height={38} rx={6} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.5} />
            <text x={642} y={118} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1d4ed8">
              Mirror Ra &lt;= 0.2 um
            </text>
            {/* 3x Contoured Dollies: Heel, Low Toe, Curved Comma */}
            <path d="M 424 222 L 494 222 Q 498 188 459 178 Q 422 188 424 222 Z" fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <text x={459} y={240} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              Heel Dolly
            </text>
            <polygon points="528,222 608,222 608,204 528,176" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <text x={568} y={240} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              Low Toe
            </text>
            <path
              d="M 636 218 Q 674 232 718 208 Q 726 186 700 182 Q 672 198 642 186 Q 626 196 636 218 Z"
              fill="#64748b"
              stroke="#0f172a"
              strokeWidth={1.5}
            />
            <text x={678} y={240} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              Comma Dolly
            </text>
            <text x={570} y={294} textAnchor="middle" fontSize={9.5} fontFamily="monospace" fill="#1d4ed8">
              Dolly {metrics.dollyL} × {metrics.dollyW} × {metrics.dollyH} mm · Crown R{fmtL(Number(metrics.crownR), 0)}
            </text>
          </>
        );
      }

      case 'cleco-edge-pliers': {
        return (
          <>
            <text x={24} y={28} fontSize={10.2} fontWeight={600} fill="#0f172a">
              SIDE KINEMATICS — CLECO CUP &amp; U-FORK CRADLE
            </text>
            {/* Upper Recessed Plunger Cup Jaw */}
            <polygon points="88,128 166,128 166,144 102,144 102,152 88,152" fill="#94a3b8" stroke="#0f172a" strokeWidth={1.6} />
            {/* Lower Stepped U-Fork Cradle */}
            <rect x={84} y={178} width={82} height={16} rx={2} fill="#64748b" stroke="#0f172a" strokeWidth={1.6} />
            {/* Cleco Body + Spring Collar + Prongs */}
            <rect x={94} y={154} width={22} height={24} rx={2} fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            <rect x={99} y={144} width={12} height={10} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.2} />
            <line x1={103} y1={194} x2={103} y2={220} stroke="#0f172a" strokeWidth={2.4} />
            <line x1={107} y1={194} x2={107} y2={220} stroke="#0f172a" strokeWidth={2.4} />
            {/* Overlapping Bodywork Skin Sheets */}
            <line x1={52} y1={202} x2={166} y2={202} stroke="#0284c7" strokeWidth={3.5} />
            <line x1={52} y1={208} x2={166} y2={208} stroke="#1d4ed8" strokeWidth={3.5} />
            {/* CNC-Plasma Compound Cheek Plate & 4x Pivot Pins */}
            <polygon points="164,120 226,124 226,204 164,208" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            <circle cx={178} cy={138} r={5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            <circle cx={178} cy={190} r={5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            <circle cx={212} cy={142} r={5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            <circle cx={212} cy={186} r={5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            {/* Ergonomic Compound Handles + Return Spring */}
            <line x1={212} y1={142} x2={342} y2={114} stroke="#dc2626" strokeWidth={9} strokeLinecap="round" />
            <line x1={212} y1={186} x2={342} y2={214} stroke="#475569" strokeWidth={9} strokeLinecap="round" />
            <line x1={256} y1={134} x2={256} y2={194} stroke="#16a34a" strokeWidth={2.5} strokeDasharray="3,2" />
            <text x={24} y={292} fontSize={10} fontFamily="monospace" fill="#1e293b">
              Throat {fmtL(Number(metrics.throatDepth), 0)} · Stroke {fmtL(Number(metrics.plungerStroke), 1)} · Open {metrics.handleSpanOpenMm} mm
            </text>
            <text x={24} y={310} fontSize={10} fontFamily="monospace" fill="#1d4ed8">
              Grip {metrics.handSqueezeN} N ({metrics.mechAdv}:1) vs {metrics.springForceN} N Cleco Load
            </text>

            <text x={400} y={28} fontSize={10.2} fontWeight={600} fill="#0f172a">
              U-FORK SLOT, CUP POCKET &amp; 45° TIGHT ACCESS
            </text>
            {/* Top-Down U-Fork Collar Seat */}
            <path
              d="M 426 76 L 516 76 L 516 146 L 486 146 L 486 106 Q 471 94 456 106 L 456 146 L 426 146 Z"
              fill="#f59e0b"
              stroke="#92400e"
              strokeWidth={1.6}
            />
            <circle cx={471} cy={112} r={22} fill="none" stroke="#1d4ed8" strokeWidth={1.5} strokeDasharray="4,3" />
            <text x={471} y={168} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              Slot {metrics.forkSlotMm} · Seat Ø{metrics.collarPocketMm}
            </text>
            {/* Edge-Grip & 45° Tight Access Nose Silhouette */}
            <path
              d="M 564 134 L 614 96 L 672 96 L 672 114 L 624 114 L 584 146 Z"
              fill="#93c5fd"
              stroke="#1d4ed8"
              strokeWidth={1.6}
            />
            <rect x={638} y={114} width={28} height={32} rx={3} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            <line x1={624} y1={154} x2={710} y2={154} stroke="#dc2626" strokeWidth={3.5} />
            <text x={642} y={176} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              45° / Edge-Grip Nose
            </text>
            <text x={570} y={294} textAnchor="middle" fontSize={9.5} fontFamily="monospace" fill="#1d4ed8">
              {metrics.toolCount}× Set · {metrics.cheekPlateT} mm Plate · Ø{metrics.pinDia} Pin ({metrics.pinFos}× FOS)
            </text>
          </>
        );
      }

      case 'fluting-shrinking-pliers': {
        return (
          <>
            <text x={24} y={28} fontSize={10.2} fontWeight={600} fill="#0f172a">
              SIDE KINEMATICS — TWIN ANVIL &amp; NOSE BLADE
            </text>
            {/* Upper Jaw Carrier & Central Nose Blade */}
            <rect x={82} y={128} width={88} height={18} rx={2} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.6} />
            <path d="M 88 146 L 156 146 L 152 162 L 94 162 Z" fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            {/* Lower Jaw Carrier, Twin Anvil Posts & Corner Depth Stop */}
            <rect x={82} y={182} width={88} height={18} rx={2} fill="#64748b" stroke="#0f172a" strokeWidth={1.6} />
            <rect x={92} y={170} width={58} height={12} rx={3} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            <rect x={72} y={166} width={12} height={18} fill="#dc2626" stroke="#7f1d1d" strokeWidth={1.3} />
            {/* Curved Sheet Flange with Corner Clearance Gap */}
            <path d="M 46 112 L 46 165 L 158 165" fill="none" stroke="#0284c7" strokeWidth={3.5} strokeLinecap="round" />
            <text x={68} y={114} fontSize={9} fontWeight={600} fill="#b91c1c">
              3 mm Clear Stop
            </text>
            {/* CNC-Plasma Cheek Plate & 4x Pins */}
            <polygon points="164,118 228,122 228,206 164,210" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            <circle cx={178} cy={138} r={5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            <circle cx={178} cy={190} r={5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            <circle cx={214} cy={142} r={5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            <circle cx={214} cy={186} r={5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            {/* Handles & Return Spring */}
            <line x1={214} y1={142} x2={346} y2={114} stroke="#dc2626" strokeWidth={9} strokeLinecap="round" />
            <line x1={214} y1={186} x2={346} y2={214} stroke="#475569" strokeWidth={9} strokeLinecap="round" />
            <line x1={258} y1={134} x2={258} y2={194} stroke="#16a34a" strokeWidth={2.5} strokeDasharray="3,2" />
            <text x={24} y={292} fontSize={10} fontFamily="monospace" fill="#1e293b">
              Pitch {fmtL(Number(metrics.flutePitch), 0)} · Throat {fmtL(Number(metrics.jawThroatMm), 0)} · Nose R{fmtL(Number(metrics.bladeNoseR), 2)}
            </text>
            <text x={24} y={310} fontSize={10} fontFamily="monospace" fill="#1d4ed8">
              Blade {metrics.nosePressForceN} N · Grip {metrics.handGripN} N ({metrics.mechAdv}:1)
            </text>

            <text x={400} y={28} fontSize={10.2} fontWeight={600} fill="#0f172a">
              FLUTE GATHER GEOMETRY — {metrics.flutesPer300Mm}× PER 300 MM
            </text>
            {/* Front Section: Twin Anvil Posts + Central Blade Pressing Parabolic Flute */}
            <circle cx={456} cy={156} r={14} fill="#f59e0b" stroke="#92400e" strokeWidth={1.6} />
            <circle cx={586} cy={156} r={14} fill="#f59e0b" stroke="#92400e" strokeWidth={1.6} />
            <rect x={511} y={72} width={20} height={66} rx={8} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.6} />
            {/* Gathered Sheet Flute Curve */}
            <path
              d="M 412 138 L 456 138 Q 488 138 504 152 Q 521 168 538 152 Q 554 138 586 138 L 632 138"
              fill="none"
              stroke="#dc2626"
              strokeWidth={3.8}
              strokeLinecap="round"
            />
            <text x={521} y={194} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              Anvil Span {fmtL(Number(metrics.flutePitch), 0)} · Tuck {fmtL(Number(metrics.fluteDepthMm), 2)}
            </text>
            {/* Curved Flange Sweep Icon */}
            <path d="M 656 196 Q 686 114 736 96" fill="none" stroke="#0284c7" strokeWidth={4} />
            <text x={696} y={214} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#0369a1">
              R{fmtL(Number(metrics.curveR), 0)} Sweep
            </text>
            <text x={570} y={276} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              Flange {fmtL(Number(metrics.flangeH), 0)} ({metrics.flangeStrainPct}% Strain) · {metrics.shrinkPerFluteMm} mm/Flute
            </text>
            <text x={570} y={294} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1d4ed8">
              {metrics.toolCount}× Set · {metrics.cheekPlateT} mm Plate · Ø{metrics.pinDia} Pin ({metrics.pinFos}× FOS)
            </text>
          </>
        );
      }

      case 'tube-saddle-protractor': {
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              END ELEVATION — SELF-CENTERING {metrics.vAngleDeg}° V-SADDLE
            </text>
            {/* Steel Digital Cube Pad */}
            <rect x={126} y={68} width={104} height={20} fill="#475569" stroke="#0f172a" strokeWidth={1.5} />
            <text x={178} y={82} textAnchor="middle" fontSize={9} fontWeight={600} fill="#f8fafc">
              DIGITAL CUBE DATUM
            </text>
            {/* V-Saddle Cheek Plate */}
            <polygon
              points="96,88 260,88 260,218 220,218 178,176 136,218 96,218"
              fill="#cbd5e1"
              stroke="#0f172a"
              strokeWidth={1.7}
            />
            {/* Small & Large Tube Envelopes */}
            <circle cx={178} cy={204} r={22} fill="none" stroke="#16a34a" strokeWidth={1.8} strokeDasharray="4,3" />
            <circle cx={178} cy={224} r={42} fill="#93c5fd" fillOpacity={0.55} stroke="#1d4ed8" strokeWidth={2} />
            <line x1={178} y1={56} x2={178} y2={272} stroke="#dc2626" strokeWidth={1.4} strokeDasharray="5,3" />
            <text x={24} y={292} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Range Ø{fmtL(Number(metrics.minTubeOd), 1)}–{fmtL(Number(metrics.maxTubeOd), 1)} · V-Mouth {fmtL(Number(metrics.saddleMouthW), 1)}
            </text>
            <text x={24} y={310} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Coaxial CL Shift {fmtL(Number(metrics.centerShiftTravelMm), 1)} · Apex Slot {fmtL(Number(metrics.apexReliefSlotW), 1)}
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE VIEW — 360° CLOCKING DIAL &amp; SCRIBER ARM
            </text>
            {/* Side Tube + Saddle */}
            <rect x={420} y={182} width={286} height={36} fill="#93c5fd" fillOpacity={0.65} stroke="#1d4ed8" strokeWidth={1.7} />
            <rect x={474} y={142} width={88} height={40} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.5} />
            {/* 360 Degree Ring */}
            <circle cx={518} cy={128} r={48} fill="#f8fafc" stroke="#1d4ed8" strokeWidth={2} />
            <circle cx={518} cy={128} r={32} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.3} />
            <line x1={518} y1={128} x2={554} y2={92} stroke="#ea580c" strokeWidth={3.2} strokeLinecap="round" />
            {/* Sliding Centerline Scriber Arm */}
            <rect x={556} y={196} width={116} height={10} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            <polygon points="672,196 686,201 672,206" fill="#dc2626" />
            <text x={570} y={276} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#1e293b">
              Dial Ø{fmtL(Number(metrics.dialDia), 0)} ({metrics.degTickSpacingMm} mm/deg) · Scribe {fmtL(Number(metrics.scribeReach), 0)}
            </text>
            <text x={570} y={294} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#1d4ed8">
              {metrics.clockTargetDeg}° Clock Wrap Arc = {fmtL(Number(metrics.targetWrapArcMaxMm), 1)} on Ø{fmtL(Number(metrics.maxTubeOd), 1)}
            </text>
          </>
        );
      }

      case 'connector-pin-tool': {
        return (
          <>
            <text x={24} y={28} fontSize={10.5} fontWeight={600} fill="#0f172a">
              WIRE PREP — 4-INDENT SOLID + OPEN-BARREL F-CRIMP
            </text>
            {/* 1) 4-Indent / 8-Impression Solid Contact Ratchet Crimper (Top Left) */}
            <path d="M 38 56 L 146 72 L 146 86 L 38 102" fill="none" stroke="#dc2626" strokeWidth={6} strokeLinecap="round" />
            <circle cx={158} cy={79} r={20} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.6} />
            <circle cx={158} cy={79} r={9} fill="#f59e0b" stroke="#92400e" strokeWidth={1.4} />
            {/* 4 radial indenter pins */}
            <line x1={158} y1={63} x2={158} y2={71} stroke="#0f172a" strokeWidth={2.5} />
            <line x1={158} y1={87} x2={158} y2={95} stroke="#0f172a" strokeWidth={2.5} />
            <line x1={142} y1={79} x2={150} y2={79} stroke="#0f172a" strokeWidth={2.5} />
            <line x1={166} y1={79} x2={174} y2={79} stroke="#0f172a" strokeWidth={2.5} />
            <text x={274} y={76} textAnchor="middle" fontSize={9} fontFamily="monospace" fill="#1e293b">
              4-Indent Turret #{metrics.turretPos}
            </text>
            <text x={274} y={90} textAnchor="middle" fontSize={9} fontFamily="monospace" fill="#dc2626">
              Closure Ø{fmtL(Number(metrics.indentClosureMm), 2)} · {metrics.crimperMechAdv}:1
            </text>

            {/* 2) Open-Barrel F-Crimp & Silicone Seal Crimper (Middle Left) */}
            <path d="M 38 122 L 144 138 L 144 152 L 38 168" fill="none" stroke="#2563eb" strokeWidth={6} strokeLinecap="round" />
            <rect x={144} y={128} width={38} height={34} rx={4} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={152} y={139} width={24} height={12} fill="#e2e8f0" stroke="#1e3a8a" strokeWidth={1.2} />
            <text x={274} y={142} textAnchor="middle" fontSize={9} fontFamily="monospace" fill="#1e293b">
              F-Crimp Cond {fmtL(Number(metrics.fCrimpCondH), 2)}×{fmtL(Number(metrics.fCrimpCondW), 2)}
            </text>
            <text x={274} y={156} textAnchor="middle" fontSize={9} fontFamily="monospace" fill="#1d4ed8">
              Seal Wing {fmtL(Number(metrics.fCrimpInsuH), 2)}×{fmtL(Number(metrics.fCrimpInsuW), 2)}
            </text>

            {/* 3) Stepped Wire Stripper & Axial Length Stop (Lower Left) */}
            <path d="M 42 188 L 146 202 L 146 214 L 42 228" fill="none" stroke="#16a34a" strokeWidth={5.5} strokeLinecap="round" />
            <polygon points="146,196 184,202 184,214 146,220" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
            <line x1={184} y1={208} x2={208} y2={208} stroke="#f59e0b" strokeWidth={2.5} />
            <rect x={202} y={200} width={6} height={16} fill="#92400e" />
            <text x={286} y={205} textAnchor="middle" fontSize={9} fontFamily="monospace" fill="#1e293b">
              Notch Ø{fmtL(Number(metrics.stripBladeBoreMm), 2)} (No-Nick)
            </text>
            <text x={286} y={219} textAnchor="middle" fontSize={9} fontFamily="monospace" fill="#15803d">
              Stop {fmtL(Number(metrics.stripLenDeutschMm), 1)} / {fmtL(Number(metrics.stripLenSupersealMm), 1)}
            </text>

            <text x={24} y={272} fontSize={10} fontFamily="monospace" fill="#1e293b">
              4-Indent {metrics.indentJawForceN} N ({metrics.handGripForceN} N hand) · Pull ≥ {metrics.pullMinN} N
            </text>
            <text x={24} y={292} fontSize={10} fontFamily="monospace" fill="#1d4ed8">
              Crimper Lever {fmtL(Number(metrics.crimperLeverLen), 0)} · Plug Pin Ø{fmtL(Number(metrics.cavityPlugPinDia), 1)}
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SEAL, BENCH VICE &amp; PIN EXTRACTION TOOLING
            </text>
            {/* Red Deutsch Driver: Split Sleeve (Left) + 90 deg Wedge Hook (Right) */}
            <rect x={442} y={54} width={118} height={18} rx={4} fill="#dc2626" stroke="#7f1d1d" strokeWidth={1.5} />
            <rect x={406} y={59} width={36} height={8} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.3} />
            <path d="M 560 63 L 598 63 L 598 75" fill="none" stroke="#1e293b" strokeWidth={3} strokeLinecap="round" />
            <text x={676} y={66} textAnchor="middle" fontSize={8.5} fontFamily="monospace" fill="#1e293b">
              DT Hook + Split Sleeve
            </text>

            {/* Blue Superseal Driver: Seal Pusher (Left) + Twin-Lance JPT Fork (Right) */}
            <rect x={442} y={88} width={118} height={18} rx={4} fill="#2563eb" stroke="#1e3a8a" strokeWidth={1.5} />
            <rect x={408} y={92} width={34} height={10} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            <line x1={560} y1={92} x2={600} y2={92} stroke="#1e293b" strokeWidth={2.2} />
            <line x1={560} y1={102} x2={600} y2={102} stroke="#1e293b" strokeWidth={2.2} />
            <text x={676} y={100} textAnchor="middle" fontSize={8.5} fontFamily="monospace" fill="#1d4ed8">
              SS Fork + {fmtL(Number(metrics.pusherSlotW), 1)} Pusher
            </text>

            {/* Housing Cavity Unlocking Cross-section + Delrin Bench Block */}
            <rect x={428} y={124} width={284} height={74} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={428} y={150} width={284} height={24} fill="#f8fafc" stroke="#64748b" strokeWidth={1.2} />
            <rect x={512} y={156} width={76} height={11} fill="#f59e0b" stroke="#92400e" strokeWidth={1.3} />
            <line x1={588} y1={161} x2={728} y2={161} stroke="#dc2626" strokeWidth={4.5} />
            <polygon points="498,150 554,150 554,158 524,158" fill="#475569" stroke="#0f172a" strokeWidth={1.1} />
            <rect x={408} y={151} width={126} height={5} fill="#2563eb" stroke="#1e3a8a" strokeWidth={1.1} />

            {/* Delrin Bench Block + Go/No-Go Bar */}
            <rect x={436} y={204} width={268} height={24} rx={3} fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.4} />
            <rect x={456} y={210} width={38} height={12} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.2} />
            <rect x={512} y={210} width={38} height={12} fill="#fed7aa" stroke="#ea580c" strokeWidth={1.2} />
            <rect x={568} y={210} width={44} height={12} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.2} />
            <circle cx={652} cy={216} r={7} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.2} />

            <text x={570} y={248} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              1) Strip &amp; Crimp (4-Indent / F-Crimp) · 2) Seat w/ Pusher
            </text>
            <text x={570} y={265} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              3) Pop Wedge or Slide Sleeve/Blade · 4) Pull Out Rear
            </text>
            <text x={570} y={288} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1d4ed8">
              Sleeve Ø{fmtL(Number(metrics.sleeveIdMm), 2)}/Ø{fmtL(Number(metrics.sleeveOdMm), 2)} · Blade {fmtL(Number(metrics.bladeW), 1)}×{fmtL(Number(metrics.bladeT), 2)} · FOS {metrics.bladeBuckleFos}×
            </text>
          </>
        );
      }

      case 'cardboard-cad-template': {
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              CARDBOARD CAD — SQUARE BLANK TO OCTAGON SNIP
            </text>
            {/* Outer Square Cardboard Blank (Dashed) + 4 Corner Triangles */}
            <rect x={68} y={56} width={196} height={196} fill="#f3dfc1" fillOpacity={0.55} stroke="#92400e" strokeWidth={1.4} strokeDasharray="5,3" />
            {/* Trimmed Octagon Body */}
            <polygon
              points="126,56 206,56 264,114 264,194 206,252 126,252 68,194 68,114"
              fill="#d4a373"
              stroke="#78350f"
              strokeWidth={2}
            />
            {/* Sharpie Cut Lines & Flying Corner Triangle */}
            <line x1={206} y1={56} x2={264} y2={114} stroke="#dc2626" strokeWidth={2.5} strokeDasharray="4,3" />
            <polygon points="222,48 274,48 274,100" fill="#e5c79e" stroke="#92400e" strokeWidth={1.3} strokeDasharray="3,2" />
            {/* Center Crosshair & "(c) BOM" Sharpie Stamp */}
            <text
              x={166}
              y={160}
              textAnchor="middle"
              fontSize={22}
              fontWeight={800}
              fontFamily="monospace"
              fill="#1e293b"
              transform="rotate(-5 166 154)"
            >
              (c) BOM
            </text>
            {/* Pair of Open Workshop Scissors Snipping Top-Right Corner (Crossed-X at Pivot) */}
            <g transform="translate(268, 118) rotate(-135)">
              {/* Lower blade (+X, -Y) crossing to upper thumb handle (-X, +Y) */}
              <g transform="rotate(-14)">
                <polygon points="-8,0 60,-2 56,-11 -8,-6" fill="#94a3b8" stroke="#0f172a" strokeWidth={1.3} />
                <line x1="-6" y1="2" x2="-46" y2="11" stroke="#dc2626" strokeWidth={4.2} strokeLinecap="round" />
                <circle cx={-56} cy={13} r={10} fill="none" stroke="#dc2626" strokeWidth={3.5} />
              </g>
              {/* Upper blade (+X, +Y) crossing to lower finger handle (-X, -Y) */}
              <g transform="rotate(14)">
                <polygon points="-8,0 60,2 56,11 -8,6" fill="#cbd5e1" stroke="#0f172a" strokeWidth={1.3} />
                <line x1="-6" y1="-2" x2="-44" y2="-12" stroke="#dc2626" strokeWidth={4.2} strokeLinecap="round" />
                <ellipse cx={-57} cy={-14} rx={12.5} ry={9} fill="none" stroke="#dc2626" strokeWidth={3.5} />
              </g>
              {/* Brass pivot screw */}
              <circle cx={0} cy={0} r={3.6} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />
            </g>
            <text x={24} y={282} fontSize={10} fontFamily="monospace" fill="#1e293b">
              Flat {fmtL(Number(metrics.flatMm), 0)} · Side {fmtL(Number(metrics.sideLenMm), 1)} · 45° Trim {fmtL(Number(metrics.cornerCutLegMm), 1)}
            </text>
            <text x={24} y={300} fontSize={10} fontFamily="monospace" fill="#92400e">
              Scissors {fmtL(Number(metrics.scissorLen), 0)} · Sharpie Tol ±{fmtL(Number(metrics.jitter), 1)}
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              CORRUGATED FLUTE SECTION &amp; TAPE FIXTURING
            </text>
            {/* Corrugated Cardboard Edge Cross-Section */}
            <rect x={436} y={96} width={268} height={7} fill="#d4a373" stroke="#78350f" strokeWidth={1.3} />
            <polyline
              points="436,123 456,103 476,123 496,103 516,123 536,103 556,123 576,103 596,123 616,103 636,123 656,103 676,123 696,103 704,113"
              fill="none"
              stroke="#b45309"
              strokeWidth={2.2}
            />
            <rect x={436} y={123} width={268} height={7} fill="#d4a373" stroke="#78350f" strokeWidth={1.3} />
            {/* Masking Tape Strip */}
            <rect x={516} y={84} width={108} height={16} fill="#fef3c7" fillOpacity={0.9} stroke="#d97706" strokeWidth={1.3} />
            <text x={570} y={95} textAnchor="middle" fontSize={8.5} fontFamily="monospace" fill="#92400e">
              MASKING TAPE DATUM
            </text>

            {/* Open Scissor Blades Shearing Edge */}
            <line x1={470} y1={172} x2={650} y2={198} stroke="#64748b" strokeWidth={5} strokeLinecap="round" />
            <line x1={470} y1={212} x2={650} y2={186} stroke="#475569" strokeWidth={5} strokeLinecap="round" />
            <circle cx={560} cy={192} r={4.5} fill="#f59e0b" stroke="#0f172a" strokeWidth={1.3} />

            <text x={570} y={248} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              1) Flatten Box · 2) Trace Octagon w/ Sharpie
            </text>
            <text x={570} y={266} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1e293b">
              3) Snip 4 Corners w/ Scissors · 4) Tape &amp; Squint
            </text>
            <text x={570} y={288} textAnchor="middle" fontSize={9.2} fontFamily="monospace" fill="#1d4ed8">
              Kraft {fmtL(Number(metrics.boardThick), 1)} · Area {metrics.octagonAreaCm2} cm² · {metrics.scissorForceN} N Pinch
            </text>
          </>
        );
      }

      default:
        // lathe-ball-turner
        return (
          <>
            <text x={24} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              SIDE ELEVATION — LATHE CENTERLINE &amp; BRONZE PIVOT
            </text>
            <rect x={68} y={214} width={236} height={26} fill="#94a3b8" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={152} y={178} width={68} height={36} fill="#fef3c7" stroke="#b45309" strokeWidth={1.6} />
            <rect x={164} y={142} width={126} height={26} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.5} />
            <rect x={256} y={92} width={26} height={54} fill="#dbeafe" stroke="#1d4ed8" strokeWidth={1.6} />
            <polygon points="256,104 232,110 256,118" fill="#f59e0b" stroke="#b45309" strokeWidth={1.3} />
            <circle cx={186} cy={110} r={42} fill="#fee2e2" stroke="#dc2626" strokeWidth={2} />
            <line x1={48} y1={110} x2={336} y2={110} stroke="#2563eb" strokeWidth={1.3} strokeDasharray="5,3" />
            <line x1={186} y1={56} x2={186} y2={250} stroke="#0f172a" strokeWidth={1.2} strokeDasharray="4,3" />
            <text x={24} y={282} fontSize={10.5} fontFamily="monospace" fill="#1e293b">
              Max Sphere Ø{fmtL(Number(metrics.maxBall), 1)} · Center H {fmtL(Number(metrics.centerH), 1)}
            </text>
            <text x={24} y={300} fontSize={10.5} fontFamily="monospace" fill="#1d4ed8">
              Pivot Ø{fmtL(Number(metrics.pivotDia), 1)} Bronze · Base {fmtL(Number(metrics.basePlateH), 1)}
            </text>

            <text x={404} y={28} fontSize={11} fontWeight={600} fill="#0f172a">
              PLAN VIEW — 180° SPHERE SWEEP &amp; RADIUS FORMULA
            </text>
            <circle cx={568} cy={156} r={46} fill="#fee2e2" stroke="#dc2626" strokeWidth={2} />
            <path d="M 568 84 A 72 72 0 1 1 568 228" fill="none" stroke="#1d4ed8" strokeWidth={2.5} strokeDasharray="6,3" />
            <rect x={568} y={148} width={86} height={16} fill="#e2e8f0" stroke="#0f172a" strokeWidth={1.4} />
            <circle cx={568} cy={156} r={12} fill="#fef3c7" stroke="#b45309" strokeWidth={1.6} />
            <text x={568} y={266} textAnchor="middle" fontSize={10} fontFamily="monospace" fill="#0f172a">
              Set Tool-Tip to Pivot Distance = Sphere OD ÷ 2
            </text>
          </>
        );
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{summary.diagramTitle}</h3>
          <p className="text-xs text-slate-500">{summary.diagramSubtitle}</p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-600">
          {summary.exportSummary}
        </span>
      </div>
      <svg
        viewBox="0 0 760 326"
        className="w-full h-auto border border-slate-200 rounded bg-slate-50"
        role="img"
        aria-label={summary.title}
      >
        <line x1={380} y1={14} x2={380} y2={312} stroke="#cbd5e1" strokeDasharray="4,3" />
        {renderLeftAndRight()}
      </svg>
    </div>
  );
};

export const ExtendedToolKpiRow: React.FC<{ summary: ExtendedMachineSummary }> = ({
  summary,
}) => {
  const accentClass = (accent?: string) =>
    accent === 'blue'
      ? 'text-blue-600'
      : accent === 'emerald'
        ? 'text-emerald-700'
        : accent === 'amber'
          ? 'text-amber-700'
          : 'text-slate-900';

  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
      {summary.kpis.map((kpi, idx) => (
        <div key={idx} className="bg-white border border-slate-200 rounded-lg p-3.5">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
            {kpi.label}
          </div>
          <div className={`mt-1 text-lg font-bold font-mono tabular-nums ${accentClass(kpi.accent)}`}>
            {kpi.value}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
            {kpi.subtext}
          </div>
        </div>
      ))}
    </div>
  );
};

export const ExtendedToolSpecsPanel: React.FC<{ summary: ExtendedMachineSummary }> = ({
  summary,
}) => {
  const hlClass = (h?: string) =>
    h === 'blue'
      ? 'font-mono font-semibold text-blue-700'
      : h === 'emerald'
        ? 'font-mono font-semibold text-emerald-700'
        : h === 'amber'
          ? 'font-mono font-semibold text-amber-700'
          : 'font-mono text-slate-800';

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
      {summary.specs.map((row, idx) => (
        <div key={idx} className={idx >= 4 ? 'col-span-2' : ''}>
          <dt className="text-slate-500">{row.label}</dt>
          <dd className={hlClass(row.highlight)}>{row.value}</dd>
        </div>
      ))}
      <div className="col-span-2 text-slate-600 bg-slate-50 border border-slate-200 rounded p-2">
        {summary.shopNote}
      </div>
    </dl>
  );
};
