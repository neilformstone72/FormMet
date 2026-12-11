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
