import {
  CadDocument,
  Layer,
  Line,
  TextEntity,
  XYZ,
} from '@node-projects/acad-ts';
import {
  ExtendedMachineSummary,
  ToolMakingResult,
  UnitSystem,
} from '../types/engineering';
import { formatMass } from './units';

function esc(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function num(m: Record<string, number | string>, key: string, fallback: number): number {
  const v = Number(m[key]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

function buildExtendedSchematicMarkup(ext: ExtendedMachineSummary): string {
  const m = ext.metrics;
  switch (ext.toolId) {
    case 'cartridge-c-frame':
      return `
        <rect x="64" y="274" width="240" height="14" fill="#64748b" stroke="#0f172a" stroke-width="1.5"/>
        <path d="M 78 96 L 284 96 L 284 148 L 154 148 L 154 222 L 284 222 L 284 274 L 78 274 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.8"/>
        <rect x="236" y="150" width="42" height="30" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.5"/>
        <rect x="236" y="190" width="42" height="30" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.5"/>
        <circle cx="257" cy="138" r="5.5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
        <circle cx="257" cy="232" r="5.5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
        <line x1="224" y1="100" x2="352" y2="56" stroke="#ea580c" stroke-width="5.5" stroke-linecap="round"/>
        <line x1="196" y1="185" x2="332" y2="185" stroke="#dc2626" stroke-width="3"/>
        <text x="64" y="324" font-family="monospace" font-size="10" fill="#1e293b">Throat ${esc(String(m.throat ?? 115))} mm · Clevis Slot ${esc(String(m.clevisGap ?? 22.6))} mm · Ø${esc(String(m.pinDia ?? 9.52))} Pin</text>`;

    case 'belt-grinder-2x72':
      return `
        <rect x="44" y="290" width="320" height="12" fill="#94a3b8" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="74" y="148" width="128" height="142" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="104" y="206" width="214" height="24" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
        <circle cx="116" cy="240" r="34" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="2"/>
        <circle cx="164" cy="126" r="22" fill="#fed7aa" stroke="#ea580c" stroke-width="1.8"/>
        <circle cx="326" cy="176" r="18" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
        <circle cx="326" cy="260" r="18" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
        <path d="M 88 220 L 146 112 M 176 108 L 332 160 M 344 176 L 344 260 M 322 276 L 112 274" fill="none" stroke="#dc2626" stroke-width="2.6"/>
        <rect x="336" y="182" width="12" height="72" fill="#1e293b"/>
        <rect x="352" y="218" width="40" height="10" fill="#94a3b8" stroke="#0f172a" stroke-width="1.2"/>
        <text x="46" y="324" font-family="monospace" font-size="10" fill="#1e293b">50 mm Tooling Arm · Belt Loop 1829 mm (72 in) · ${esc(String(m.beltSfpm ?? 3600))} SFPM</text>`;

    case 'press-brake-kit':
      return `
        <rect x="64" y="274" width="286" height="24" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="78" y="114" width="258" height="20" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="86" y="134" width="16" height="140" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.4"/>
        <rect x="312" y="134" width="16" height="140" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.4"/>
        <polygon points="122,134 292,134 292,184 207,214 122,184" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.6"/>
        <polygon points="118,224 182,224 207,250 232,224 296,224 296,274 118,274" fill="#94a3b8" stroke="#0f172a" stroke-width="1.6"/>
        <path d="M 112 214 L 182 214 L 207 238 L 232 214 L 302 214" fill="none" stroke="#ea580c" stroke-width="3"/>
        <text x="64" y="324" font-family="monospace" font-size="10" fill="#1e293b">Dual Guide Posts · V-Opening ${esc(String(m.vOpen ?? 24))} mm · Req ${esc(String(m.reqTons ?? 12))} US Tons</text>`;

    case 'bead-roller-frame':
      return `
        <path d="M 60 112 L 352 112 L 352 152 L 122 152 L 122 252 L 352 252 L 352 292 L 60 292 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.8"/>
        <rect x="52" y="162" width="18" height="80" fill="#94a3b8" stroke="#0f172a" stroke-width="1.3"/>
        <line x1="126" y1="152" x2="126" y2="252" stroke="#2563eb" stroke-dasharray="4,3"/>
        <rect x="114" y="172" width="236" height="14" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.3"/>
        <rect x="114" y="218" width="236" height="14" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.3"/>
        <rect x="334" y="160" width="28" height="36" fill="#fed7aa" stroke="#ea580c" stroke-width="1.6"/>
        <rect x="334" y="206" width="28" height="36" fill="#fed7aa" stroke="#ea580c" stroke-width="1.6"/>
        <line x1="168" y1="201" x2="386" y2="201" stroke="#2563eb" stroke-width="2.6"/>
        <text x="60" y="324" font-family="monospace" font-size="10" fill="#1e293b">Throat ${esc(String(m.throat ?? 460))} mm · Shaft Ø${esc(String(m.shaftDia ?? 22))} mm · Flex ${esc(String(m.throatFlexMm ?? 0.3))} mm</text>`;

    case 'dimple-die-set':
      return `
        <polygon points="146,114 268,114 268,154 242,196 172,196 146,154" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.8"/>
        <polygon points="128,220 176,220 190,256 224,256 238,220 286,220 286,288 128,288" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.8"/>
        <rect x="198" y="96" width="18" height="214" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.3"/>
        <path d="M 86 210 L 164 210 L 184 244 L 230 244 L 250 210 L 328 210" fill="none" stroke="#ea580c" stroke-width="3.2"/>
        <text x="72" y="324" font-family="monospace" font-size="10" fill="#1e293b">Hole Ø${esc(String(m.holeDia ?? 50.8))} mm · Flare Ø${esc(String(m.flareOuterDia ?? 70))} mm · ${esc(String(m.angleDeg ?? 37))} deg Cone</text>`;

    case 'slip-roll':
      return `
        <rect x="64" y="138" width="28" height="156" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="322" y="138" width="28" height="156" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="92" y="160" width="230" height="28" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.6"/>
        <rect x="92" y="196" width="230" height="28" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="92" y="242" width="230" height="26" fill="#fed7aa" stroke="#ea580c" stroke-width="1.5"/>
        <rect x="52" y="286" width="310" height="14" fill="#64748b" stroke="#0f172a" stroke-width="1.4"/>
        <text x="64" y="324" font-family="monospace" font-size="10" fill="#1e293b">Width ${esc(String(m.width ?? 610))} mm · Rolls Ø${esc(String(m.rollDia ?? 50))} mm · Min Cyl Ø${esc(String(m.minCylDia ?? 75))} mm</text>`;

    case 'planishing-hammer':
      return `
        <path d="M 74 106 L 316 106 L 316 142 L 116 142 L 116 254 L 316 254 L 316 290 L 74 290 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.8"/>
        <rect x="282" y="142" width="32" height="50" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.6"/>
        <rect x="286" y="192" width="24" height="14" fill="#1e293b"/>
        <path d="M 280 226 Q 298 214 316 226 L 316 254 L 280 254 Z" fill="#fed7aa" stroke="#ea580c" stroke-width="1.6"/>
        <path d="M 224 214 Q 298 202 368 214" fill="none" stroke="#2563eb" stroke-width="2.6"/>
        <text x="74" y="324" font-family="monospace" font-size="10" fill="#1e293b">Throat ${esc(String(m.throat ?? 600))} mm · ${esc(String(m.bpm ?? 3200))} BPM · Tip Flex ${esc(String(m.tipFlexMm ?? 0.3))} mm</text>`;

    case 'rotary-draw-bender':
      return `
        <rect x="78" y="182" width="240" height="16" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="78" y="252" width="240" height="16" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
        <circle cx="206" cy="186" r="56" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.8"/>
        <circle cx="206" cy="186" r="11" fill="#0f172a"/>
        <rect x="196" y="242" width="96" height="18" fill="#fed7aa" stroke="#ea580c" stroke-width="1.5"/>
        <path d="M 88 238 L 206 238 A 52 52 0 0 0 258 186" fill="none" stroke="#dc2626" stroke-width="5"/>
        <text x="74" y="324" font-family="monospace" font-size="10" fill="#1e293b">Tube Ø${esc(String(m.od ?? 44.5))} mm · CLR ${esc(String(m.clr ?? 140))} mm · Torque ${esc(String(m.bendTorqueNm ?? 1800))} Nm</text>`;

    case 'h-frame-press':
      return `
        <rect x="108" y="96" width="198" height="24" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="108" y="120" width="20" height="178" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="286" y="120" width="20" height="178" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="188" y="120" width="38" height="62" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.5"/>
        <rect x="198" y="182" width="18" height="26" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.3"/>
        <rect x="96" y="220" width="222" height="24" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.6"/>
        <circle cx="118" cy="248" r="5" fill="#0f172a"/>
        <circle cx="296" cy="248" r="5" fill="#0f172a"/>
        <rect x="84" y="294" width="246" height="12" fill="#475569"/>
        <text x="84" y="324" font-family="monospace" font-size="10" fill="#1e293b">${esc(String(m.tons ?? 20))} US Ton Press · Daylight ${esc(String(m.width ?? 600))} mm · Pin Ø${esc(String(m.pinDia ?? 25))} mm</text>`;

    case 'weld-positioner':
      return `
        <rect x="76" y="276" width="256" height="18" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>
        <polygon points="122,276 154,190 256,190 288,276" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <circle cx="205" cy="182" r="46" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.6"/>
        <ellipse cx="205" cy="136" rx="74" ry="18" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.8"/>
        <line x1="152" y1="136" x2="258" y2="136" stroke="#1d4ed8" stroke-dasharray="3,2"/>
        <rect x="190" y="148" width="30" height="34" fill="#fed7aa" stroke="#ea580c" stroke-width="1.4"/>
        <text x="76" y="324" font-family="monospace" font-size="10" fill="#1e293b">Faceplate Ø${esc(String(m.tableDia ?? 300))} mm · ${esc(String(m.gearRatio ?? 60))}:1 Worm · ${esc(String(m.massLoadKg ?? 100))} kg Load</text>`;

    case 'bench-lever-shear':
      return `
        <rect x="70" y="266" width="268" height="18" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>
        <polygon points="94,266 94,162 246,162 296,214 296,266" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="114" y="220" width="144" height="14" fill="#1e293b"/>
        <polygon points="114,202 258,186 258,200 114,216" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.5"/>
        <line x1="256" y1="184" x2="366" y2="96" stroke="#dc2626" stroke-width="6" stroke-linecap="round"/>
        <circle cx="120" cy="206" r="7" fill="#ea580c" stroke="#0f172a" stroke-width="1.4"/>
        <circle cx="256" cy="184" r="6" fill="#0f172a"/>
        <text x="70" y="324" font-family="monospace" font-size="10" fill="#1e293b">Blade ${esc(String(m.bladeL ?? 200))} mm · Rake ${esc(String(m.rakeDeg ?? 7))} deg · Advantage ${esc(String(m.totalMechAdv ?? 18))}:1</text>`;

    case 'fixture-welding-table': {
      const holes: string[] = [];
      for (let gx = 0; gx < 7; gx++) {
        for (let gy = 0; gy < 4; gy++) {
          holes.push(`<circle cx="${86 + gx * 38}" cy="${122 + gy * 34}" r="4.2" fill="#f8fafc" stroke="#1d4ed8" stroke-width="1.1"/>`);
        }
      }
      return `
        <rect x="64" y="102" width="276" height="148" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.8"/>
        ${holes.join('')}
        <rect x="64" y="264" width="276" height="28" fill="#94a3b8" stroke="#0f172a" stroke-width="1.5"/>
        <line x1="114" y1="264" x2="114" y2="292" stroke="#0f172a"/>
        <line x1="176" y1="264" x2="176" y2="292" stroke="#0f172a"/>
        <line x1="238" y1="264" x2="238" y2="292" stroke="#0f172a"/>
        <line x1="296" y1="264" x2="296" y2="292" stroke="#0f172a"/>
        <text x="64" y="324" font-family="monospace" font-size="10" fill="#1e293b">${esc(String(m.length ?? 1200))}×${esc(String(m.width ?? 800))} mm · ${esc(String(m.holeCount ?? 150))}× Ø${esc(String(m.boreDiaMm ?? 16))} Holes</text>`;
    }

    case 'axle-narrowing-jig':
      return `
        <rect x="44" y="254" width="320" height="18" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="64" y="168" width="22" height="86" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="322" y="168" width="22" height="86" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
        <circle cx="204" cy="176" r="34" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="92" y="162" width="78" height="28" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.4"/>
        <rect x="238" y="162" width="78" height="28" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.4"/>
        <rect x="166" y="158" width="14" height="36" fill="#f59e0b" stroke="#92400e" stroke-width="1.3"/>
        <rect x="228" y="158" width="14" height="36" fill="#f59e0b" stroke="#92400e" stroke-width="1.3"/>
        <rect x="36" y="170" width="336" height="12" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.6"/>
        <text x="46" y="324" font-family="monospace" font-size="10" fill="#1e293b">Flange Span ${esc(String(m.flangeW ?? 1350))} mm · Bar Ø${esc(String(m.barDia ?? 38.1))} TGP · Sag ${esc(String(m.barSagMm ?? 0.04))} mm</text>`;

    case 'louvre-press-frame':
      return `
        <path d="M 60 100 L 348 100 L 348 144 L 128 144 L 128 246 L 348 246 L 348 288 L 60 288 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.8"/>
        <rect x="302" y="114" width="34" height="58" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.5"/>
        <rect x="306" y="172" width="26" height="22" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.5"/>
        <rect x="294" y="216" width="48" height="30" fill="#fed7aa" stroke="#ea580c" stroke-width="1.6"/>
        <line x1="142" y1="214" x2="372" y2="214" stroke="#2563eb" stroke-width="3"/>
        <text x="60" y="324" font-family="monospace" font-size="10" fill="#1e293b">Throat ${esc(String(m.throat ?? 760))} mm · Die ${esc(String(m.louvreW ?? 76.2))} mm · Req ${esc(String(m.reqUsTons ?? 4.5))} US Tons</text>`;

    case 'chassis-datum-table':
      return `
        <rect x="44" y="170" width="320" height="24" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.8"/>
        <rect x="64" y="194" width="16" height="82" fill="#94a3b8" stroke="#0f172a" stroke-width="1.4"/>
        <rect x="196" y="194" width="16" height="82" fill="#94a3b8" stroke="#0f172a" stroke-width="1.4"/>
        <rect x="328" y="194" width="16" height="82" fill="#94a3b8" stroke="#0f172a" stroke-width="1.4"/>
        <rect x="104" y="118" width="18" height="52" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.5"/>
        <rect x="278" y="118" width="18" height="52" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.5"/>
        <line x1="78" y1="112" x2="326" y2="112" stroke="#2563eb" stroke-width="4"/>
        <text x="46" y="324" font-family="monospace" font-size="10" fill="#1e293b">Datum Table ${esc(String(m.length ?? 3600))}×${esc(String(m.width ?? 1100))} mm · Sag ${esc(String(m.midBayDeflMm ?? 0.12))} mm</text>`;

    case 'universal-compact-bender':
      return `
        <rect x="74" y="118" width="170" height="146" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.8"/>
        <circle cx="158" cy="190" r="34" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.8"/>
        <circle cx="158" cy="190" r="12" fill="#f59e0b" stroke="#92400e" stroke-width="1.5"/>
        <line x1="158" y1="190" x2="352" y2="128" stroke="#0f172a" stroke-width="7" stroke-linecap="round"/>
        <path d="M 56 154 L 158 154 Q 192 154 192 190 L 192 254" fill="none" stroke="#dc2626" stroke-width="6"/>
        <text x="64" y="324" font-family="monospace" font-size="10" fill="#1e293b">Die R${esc(String(m.dieR ?? 25))} mm · Pin Ø${esc(String(m.pinDia ?? 32))} mm · Pull ${esc(String(m.handPullN ?? 240))} N</text>`;

    case 'engine-run-stand':
      return `
        <rect x="52" y="232" width="296" height="18" fill="#94a3b8" stroke="#0f172a" stroke-width="1.6"/>
        <circle cx="76" cy="264" r="12" fill="#334155"/>
        <circle cx="324" cy="264" r="12" fill="#334155"/>
        <rect x="62" y="126" width="26" height="106" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.6"/>
        <rect x="116" y="120" width="146" height="68" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.8"/>
        <rect x="132" y="188" width="16" height="44" fill="#f59e0b"/>
        <rect x="234" y="188" width="16" height="44" fill="#f59e0b"/>
        <rect x="318" y="96" width="14" height="136" fill="#64748b"/>
        <text x="54" y="324" font-family="monospace" font-size="10" fill="#1e293b">Run Stand ${esc(String(m.standL ?? 1150))}×${esc(String(m.standW ?? 760))} mm · Roll FOS ${esc(String(m.rollStabilityFos ?? 2.4))}×</text>`;

    case 'vehicle-rotisserie':
      return `
        <rect x="44" y="256" width="320" height="10" fill="#94a3b8" stroke="#0f172a" stroke-width="1.3"/>
        <rect x="34" y="250" width="44" height="16" fill="#64748b" stroke="#0f172a" stroke-width="1.4"/>
        <rect x="330" y="250" width="44" height="16" fill="#64748b" stroke="#0f172a" stroke-width="1.4"/>
        <circle cx="42" cy="272" r="7" fill="#334155"/><circle cx="70" cy="272" r="7" fill="#334155"/>
        <circle cx="338" cy="272" r="7" fill="#334155"/><circle cx="366" cy="272" r="7" fill="#334155"/>
        <rect x="48" y="140" width="16" height="110" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="344" y="140" width="16" height="110" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="36" y="164" width="8" height="82" fill="#f59e0b" stroke="#92400e" stroke-width="1.2"/>
        <rect x="364" y="164" width="8" height="82" fill="#f59e0b" stroke="#92400e" stroke-width="1.2"/>
        <line x1="42" y1="154" x2="366" y2="154" stroke="#dc2626" stroke-dasharray="5,3"/>
        <path d="M 94 188 L 314 188 L 314 148 L 262 146 L 234 114 L 154 114 L 134 148 L 94 154 Z" fill="#93c5fd" fill-opacity="0.72" stroke="#1d4ed8" stroke-width="1.7"/>
        <text x="44" y="324" font-family="monospace" font-size="10" fill="#1e293b">Shell ${esc(String(m.bodyL ?? 3980))}×${esc(String(m.bodyW ?? 1570))} mm · Swing Ø${esc(String(Number(m.maxSwingR ?? 885) * 2))} · Pivot H ${esc(String(m.pivotHeightMm ?? 1000))} mm</text>`;

    case 'power-hacksaw':
      return `
        <rect x="44" y="250" width="320" height="24" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>
        <circle cx="72" cy="212" r="22" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="116" y="178" width="22" height="72" fill="#94a3b8" stroke="#0f172a" stroke-width="1.5"/>
        <line x1="126" y1="168" x2="328" y2="168" stroke="#475569" stroke-width="4"/>
        <line x1="88" y1="200" x2="164" y2="164" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>
        <path d="M 160 136 L 340 136 L 340 208 L 328 208 L 328 148 L 172 148 L 172 208 L 160 208 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="172" y="200" width="156" height="9" fill="#f59e0b" stroke="#92400e" stroke-width="1.4"/>
        <circle cx="264" cy="216" r="20" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.7"/>
        <text x="44" y="324" font-family="monospace" font-size="10" fill="#1e293b">Blade ${esc(String(m.nomPinMm ?? 350))}×${esc(String(m.bladeWidthMm ?? 25.4))} mm · Cap Ø${esc(String(m.maxStockDia ?? 135))} mm · ${esc(String(m.strokesPerMin ?? 75))} SPM</text>`;

    case 'mini-lathe':
      return `
        <rect x="34" y="254" width="332" height="22" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="40" y="246" width="318" height="8" fill="#cbd5e1" stroke="#334155" stroke-width="1.2"/>
        <rect x="36" y="160" width="54" height="38" rx="5" fill="#2563eb" stroke="#1e3a8a" stroke-width="1.5"/>
        <rect x="92" y="166" width="14" height="80" fill="#94a3b8" stroke="#0f172a" stroke-width="1.4"/>
        <rect x="122" y="166" width="14" height="80" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.4"/>
        <rect x="148" y="156" width="24" height="46" fill="#475569" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="172" y="170" width="96" height="18" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.6"/>
        <rect x="196" y="226" width="58" height="20" fill="#94a3b8" stroke="#0f172a" stroke-width="1.4"/>
        <rect x="214" y="192" width="22" height="34" fill="#f59e0b" stroke="#92400e" stroke-width="1.4"/>
        <rect x="292" y="164" width="48" height="82" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
        <polygon points="268,179 292,172 292,186" fill="#f59e0b" stroke="#92400e" stroke-width="1.3"/>
        <line x1="30" y1="179" x2="366" y2="179" stroke="#dc2626" stroke-dasharray="5,3"/>
        <text x="36" y="324" font-family="monospace" font-size="10" fill="#1e293b">Mini Lathe ${esc(String(m.swingMm ?? 140))}×${esc(String(m.centersMm ?? 300))} mm · Chuck Ø${esc(String(m.chuckDia ?? 80))} mm · ${esc(String(m.rpm ?? 1100))} RPM</text>`;

    case 'mini-mill':
      return `
        <rect x="52" y="264" width="290" height="18" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="78" y="76" width="46" height="188" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.7"/>
        <polygon points="124,264 176,264 124,196" fill="#94a3b8" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="124" y="122" width="24" height="70" fill="#94a3b8" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="148" y="136" width="66" height="16" fill="#f59e0b" stroke="#92400e" stroke-width="1.5"/>
        <rect x="174" y="102" width="42" height="86" rx="5" fill="#2563eb" stroke="#1e3a8a" stroke-width="1.6"/>
        <line x1="195" y1="188" x2="195" y2="226" stroke="#dc2626" stroke-width="4"/>
        <rect x="146" y="244" width="174" height="20" fill="#94a3b8" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="134" y="228" width="198" height="16" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="170" y="214" width="52" height="14" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.4"/>
        <text x="52" y="324" font-family="monospace" font-size="10" fill="#1e293b">Mini Mill ${esc(String(m.xTrav ?? 200))}×${esc(String(m.yTrav ?? 110))}×${esc(String(m.zTrav ?? 150))} mm · Collar Ø${esc(String(m.clampDiaMm ?? 65))} mm · Throat ${esc(String(m.throatReachMm ?? 148))} mm</text>`;

    case 'benchtop-vertical-mill':
      return `
        <rect x="44" y="264" width="308" height="18" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>
        <polygon points="52,264 90,264 90,192" fill="#94a3b8" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="90" y="72" width="46" height="192" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.7"/>
        <polygon points="114,264 162,264 114,198" fill="#94a3b8" fill-opacity="0.8" stroke="#0f172a" stroke-width="1.4" stroke-dasharray="3,2"/>
        <rect x="88" y="62" width="66" height="10" fill="#334155"/>
        <circle cx="146" cy="54" r="8" fill="#f59e0b" stroke="#92400e" stroke-width="1.4"/>
        <rect x="136" y="78" width="10" height="150" fill="#e2e8f0" stroke="#334155" stroke-width="1.2"/>
        <rect x="146" y="114" width="14" height="72" fill="#475569" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="160" y="128" width="58" height="36" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="188" y="96" width="36" height="86" rx="4" fill="#1e293b" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="188" y="168" width="36" height="14" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.2"/>
        <line x1="206" y1="182" x2="206" y2="224" stroke="#dc2626" stroke-width="3.5"/>
        <rect x="156" y="244" width="172" height="20" fill="#64748b" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="142" y="228" width="198" height="16" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="178" y="214" width="54" height="14" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.4"/>
        <text x="44" y="324" font-family="monospace" font-size="9.5" fill="#1e293b">Welded Mill ${esc(String(m.colSize ?? 80))}×${esc(String(m.colSize ?? 80))}×${esc(String(m.colWall ?? 6))} SHS (${esc(String(m.stiffnessVsDrillStand ?? 169.5))}x) · Clamp Ø${esc(String(m.clampDiaMm ?? 55))} · Vc ${esc(String(m.vcMMin ?? 169.6))} m/min · Crank ${esc(String(m.manualCrankRpm ?? 110))} RPM</text>`;

    case 'fixed-bridge-cnc-mill':
      return `
        <rect x="44" y="264" width="316" height="20" fill="#475569" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="56" y="88" width="36" height="176" fill="#94a3b8" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="312" y="88" width="36" height="176" fill="#94a3b8" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="52" y="102" width="300" height="44" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.8"/>
        <rect x="174" y="108" width="56" height="72" fill="#64748b" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="184" y="80" width="36" height="96" rx="4" fill="#1e3a8a" stroke="#0f172a" stroke-width="1.6"/>
        <line x1="202" y1="176" x2="202" y2="226" stroke="#dc2626" stroke-width="3.5"/>
        <rect x="108" y="232" width="188" height="18" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5"/>
        <text x="44" y="324" font-family="monospace" font-size="9.5" fill="#1e293b">Fixed-Bridge ${esc(String(m.xTravel ?? 400))}×${esc(String(m.yTravel ?? 300))}×${esc(String(m.zTravel ?? 130))} mm · ${esc(String(m.spindlePowerW ?? 2200))} W (${esc(String(m.ratedTorqueNm ?? 0.875))} N·m) · Flex ${(Number(m.totalFrameFlex100NMm ?? 0.002) * 1000).toFixed(2)} µm/100N</text>`;

    case 'tube-beader':
      return `
        <rect x="118" y="264" width="76" height="28" fill="#475569" stroke="#0f172a" stroke-width="1.5"/>
        <path d="M 96 106 L 238 106 L 238 144 L 146 144 L 146 226 L 238 226 L 238 264 L 96 264 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.7"/>
        <rect x="200" y="72" width="16" height="34" fill="#94a3b8" stroke="#0f172a" stroke-width="1.4"/>
        <rect x="184" y="58" width="48" height="14" rx="4" fill="#1e293b"/>
        <rect x="190" y="138" width="38" height="32" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.4"/>
        <circle cx="252" cy="154" r="20" fill="#f59e0b" stroke="#92400e" stroke-width="1.6"/>
        <rect x="132" y="182" width="174" height="20" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.5"/>
        <rect x="218" y="176" width="14" height="34" fill="#b45309" stroke="#78350f" stroke-width="1.3"/>
        <path d="M 206 170 L 336 170 L 336 222 L 206 222" fill="none" stroke="#dc2626" stroke-width="3"/>
        <line x1="88" y1="192" x2="54" y2="122" stroke="#1e293b" stroke-width="5.5" stroke-linecap="round"/>
        <circle cx="96" cy="192" r="22" fill="#64748b" stroke="#0f172a" stroke-width="1.4"/>
        <text x="52" y="324" font-family="monospace" font-size="10" fill="#1e293b">Tube OD ${esc(String(m.minTubeOd ?? 15.9))}–${esc(String(m.maxTubeOd ?? 76.2))} mm · Mandrel Ø${esc(String(m.mandrelDia ?? 10.9))} · Bead ${esc(String(m.beadHeight ?? 1.8))} mm</text>`;

    case 'sheet-punch-crimper':
      return `
        <path d="M 74 114 L 224 114 L 224 156 L 138 156 L 138 206 L 224 206 L 224 252 L 74 252 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.7"/>
        <line x1="164" y1="252" x2="348" y2="252" stroke="#475569" stroke-width="8" stroke-linecap="round"/>
        <line x1="176" y1="126" x2="346" y2="96" stroke="#dc2626" stroke-width="8" stroke-linecap="round"/>
        <rect x="192" y="138" width="22" height="36" fill="#2563eb" stroke="#1e3a8a" stroke-width="1.5"/>
        <rect x="196" y="174" width="14" height="18" fill="#f59e0b" stroke="#92400e" stroke-width="1.4"/>
        <rect x="188" y="206" width="30" height="20" fill="#94a3b8" stroke="#0f172a" stroke-width="1.5"/>
        <line x1="156" y1="194" x2="296" y2="194" stroke="#0284c7" stroke-width="3.5"/>
        <circle cx="176" cy="126" r="7" fill="#f59e0b" stroke="#0f172a" stroke-width="1.4"/>
        <text x="54" y="324" font-family="monospace" font-size="10" fill="#1e293b">Punch Ø${esc(String(m.maxHoleDia ?? 8.5))} / Die Ø${esc(String(m.dieBoreMm ?? 8.66))} · Reach ${esc(String(m.throat ?? 52))} mm · ${esc(String(m.mechAdv ?? 17))}:1 Lever</text>`;

    case 'matched-bending-seamers':
      return `
        <polygon points="62,138 152,138 146,162 62,162" fill="#94a3b8" stroke="#0f172a" stroke-width="1.6"/>
        <polygon points="62,184 146,184 152,208 62,208" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="64" y="162" width="82" height="8" rx="2" fill="#f59e0b" stroke="#92400e" stroke-width="1.3"/>
        <rect x="64" y="174" width="82" height="8" rx="2" fill="#f59e0b" stroke="#92400e" stroke-width="1.3"/>
        <path d="M 30 124 L 54 172 L 136 172" fill="none" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"/>
        <polygon points="140,128 206,132 206,214 140,218" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <circle cx="154" cy="148" r="5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
        <circle cx="154" cy="198" r="5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
        <circle cx="192" cy="152" r="5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
        <circle cx="192" cy="194" r="5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
        <line x1="192" y1="152" x2="342" y2="126" stroke="#dc2626" stroke-width="8" stroke-linecap="round"/>
        <line x1="192" y1="194" x2="342" y2="220" stroke="#475569" stroke-width="8" stroke-linecap="round"/>
        <text x="52" y="324" font-family="monospace" font-size="10" fill="#1e293b">${esc(String(m.toolCount ?? 3))}× Set · Jaw ${esc(String(m.jawWidth ?? 75))}×${esc(String(m.jawDepth ?? 28))} mm · ${esc(String(m.mechAdv ?? 11.1))}:1 Compound · Grip ${esc(String(m.handGripN ?? 140))} N</text>`;

    case 'panel-slappers-dollies':
      return `
        <path d="M 46 218 Q 198 176 356 218" fill="none" stroke="#0284c7" stroke-width="4" stroke-linecap="round"/>
        <path d="M 164 274 L 246 274 Q 254 236 228 222 Q 204 208 174 222 Q 154 236 164 274 Z" fill="#94a3b8" stroke="#0f172a" stroke-width="1.6"/>
        <path d="M 52 118 L 160 118 Q 190 118 210 152 L 332 152 Q 344 152 342 162 L 206 162 Q 184 128 156 128 L 52 128 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="48" y="110" width="98" height="24" rx="5" fill="#b45309" stroke="#78350f" stroke-width="1.4"/>
        <circle cx="72" cy="122" r="3" fill="#fbbf24"/>
        <circle cx="98" cy="122" r="3" fill="#fbbf24"/>
        <circle cx="124" cy="122" r="3" fill="#fbbf24"/>
        <path d="M 284 166 L 284 196" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="3,2"/>
        <text x="48" y="324" font-family="monospace" font-size="9.8" fill="#1e293b">Leaf ${esc(String(m.slapperLen ?? 285))}×${esc(String(m.slapperW ?? 46))} mm · Dolly ${esc(String(m.primaryDollyKg ?? 1.66))} kg (${esc(String(m.inertiaRatio ?? 4.74))}:1) · R${esc(String(m.crownR ?? 110))}</text>`;

    case 'cleco-edge-pliers':
      return `
        <polygon points="84,138 164,138 164,154 98,154 98,162 84,162" fill="#94a3b8" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="80" y="186" width="84" height="16" rx="2" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="90" y="162" width="22" height="24" rx="2" fill="#f59e0b" stroke="#92400e" stroke-width="1.4"/>
        <rect x="95" y="152" width="12" height="10" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.2"/>
        <line x1="50" y1="212" x2="164" y2="212" stroke="#0284c7" stroke-width="3.5"/>
        <polygon points="162,130 226,134 226,214 162,218" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <circle cx="176" cy="148" r="5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
        <circle cx="176" cy="198" r="5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
        <circle cx="212" cy="152" r="5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
        <circle cx="212" cy="194" r="5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
        <line x1="212" y1="152" x2="344" y2="124" stroke="#dc2626" stroke-width="8" stroke-linecap="round"/>
        <line x1="212" y1="194" x2="344" y2="222" stroke="#475569" stroke-width="8" stroke-linecap="round"/>
        <text x="48" y="324" font-family="monospace" font-size="9.8" fill="#1e293b">${esc(String(m.toolCount ?? 2))}× Cleco Set · Slot ${esc(String(m.forkSlotMm ?? 6.2))} mm · ${esc(String(m.mechAdv ?? 3.45))}:1 · Grip ${esc(String(m.handSqueezeN ?? 42))} N</text>`;

    case 'fluting-shrinking-pliers':
      return `
        <rect x="78" y="138" width="88" height="18" rx="2" fill="#94a3b8" stroke="#0f172a" stroke-width="1.6"/>
        <path d="M 84 156 L 154 156 L 150 172 L 90 172 Z" fill="#f59e0b" stroke="#92400e" stroke-width="1.4"/>
        <rect x="78" y="192" width="88" height="18" rx="2" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="88" y="180" width="58" height="12" rx="3" fill="#f59e0b" stroke="#92400e" stroke-width="1.3"/>
        <path d="M 46 122 L 46 175 L 158 175" fill="none" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round"/>
        <polygon points="164,128 228,132 228,216 164,220" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <circle cx="178" cy="148" r="5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
        <circle cx="178" cy="200" r="5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
        <circle cx="214" cy="152" r="5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
        <circle cx="214" cy="196" r="5" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
        <line x1="214" y1="152" x2="344" y2="124" stroke="#dc2626" stroke-width="8" stroke-linecap="round"/>
        <line x1="214" y1="196" x2="344" y2="224" stroke="#475569" stroke-width="8" stroke-linecap="round"/>
        <text x="48" y="324" font-family="monospace" font-size="9.8" fill="#1e293b">${esc(String(m.toolCount ?? 2))}× Fluter · Pitch ${esc(String(m.flutePitch ?? 16))} mm · Tuck ${esc(String(m.fluteDepthMm ?? 3.19))} mm · Grip ${esc(String(m.handGripN ?? 76))} N</text>`;

    case 'tube-saddle-protractor':
      return `
        <polygon points="94,116 254,116 254,236 218,236 174,192 130,236 94,236" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.7"/>
        <rect x="122" y="96" width="104" height="20" fill="#475569" stroke="#0f172a" stroke-width="1.5"/>
        <circle cx="174" cy="212" r="36" fill="#93c5fd" fill-opacity="0.7" stroke="#1d4ed8" stroke-width="2"/>
        <circle cx="294" cy="182" r="56" fill="#f8fafc" stroke="#1d4ed8" stroke-width="2"/>
        <circle cx="294" cy="182" r="38" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.3"/>
        <line x1="294" y1="126" x2="294" y2="238" stroke="#dc2626" stroke-dasharray="4,3"/>
        <line x1="294" y1="182" x2="334" y2="142" stroke="#ea580c" stroke-width="3" stroke-linecap="round"/>
        <text x="54" y="324" font-family="monospace" font-size="10" fill="#1e293b">${esc(String(m.vAngleDeg ?? 90))} deg V-Saddle · Ø${esc(String(m.minTubeOd ?? 22.2))}–${esc(String(m.maxTubeOd ?? 63.5))} mm · Dial Ø${esc(String(m.dialDia ?? 96))} mm</text>`;

    case 'connector-pin-tool':
      return `
        <path d="M 52 96 L 142 114 L 142 132 L 52 146" fill="none" stroke="#dc2626" stroke-width="6" stroke-linecap="round"/>
        <circle cx="152" cy="123" r="18" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <circle cx="152" cy="123" r="8" fill="#f59e0b" stroke="#92400e" stroke-width="1.3"/>
        <path d="M 52 174 L 140 190 L 140 206 L 52 220" fill="none" stroke="#2563eb" stroke-width="6" stroke-linecap="round"/>
        <rect x="138" y="180" width="38" height="34" rx="3" fill="#94a3b8" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="208" y="96" width="114" height="18" rx="4" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.4"/>
        <path d="M 322 103 L 352 103 L 352 114" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
        <rect x="208" y="132" width="114" height="18" rx="4" fill="#2563eb" stroke="#1e3a8a" stroke-width="1.4"/>
        <line x1="322" y1="137" x2="354" y2="137" stroke="#1e293b" stroke-width="2.2"/>
        <line x1="322" y1="145" x2="354" y2="145" stroke="#1e293b" stroke-width="2.2"/>
        <rect x="202" y="172" width="138" height="32" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="216" y="180" width="26" height="16" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.2"/>
        <rect x="256" y="180" width="26" height="16" fill="#fed7aa" stroke="#ea580c" stroke-width="1.2"/>
        <rect x="296" y="180" width="30" height="16" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.2"/>
        <text x="48" y="324" font-family="monospace" font-size="9.5" fill="#1e293b">4-Indent Ø${esc(String(m.indentClosureMm ?? 1.77))} · F-Crimp ${esc(String(m.fCrimpCondH ?? 1.48))} · Sleeve Ø${esc(String(m.sleeveIdMm ?? 2.75))}/${esc(String(m.sleeveOdMm ?? 3.47))}</text>`;

    case 'cardboard-cad-template':
      return `
        <rect x="86" y="88" width="184" height="184" fill="#e5c79e" fill-opacity="0.45" stroke="#92400e" stroke-dasharray="5,3" stroke-width="1.5"/>
        <polygon points="140,88 216,88 270,142 270,218 216,272 140,272 86,218 86,142" fill="#d4a373" stroke="#78350f" stroke-width="2"/>
        <line x1="216" y1="88" x2="270" y2="142" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="4,2"/>
        <g transform="translate(274, 146) rotate(-135)">
          <g transform="rotate(-14)">
            <polygon points="-7,0 54,-2 50,-9 -7,-5" fill="#94a3b8" stroke="#0f172a" stroke-width="1.2"/>
            <line x1="-5" y1="2" x2="-38" y2="10" stroke="#dc2626" stroke-width="3.8" stroke-linecap="round"/>
            <circle cx="-48" cy="12" r="9" fill="none" stroke="#dc2626" stroke-width="3.2"/>
          </g>
          <g transform="rotate(14)">
            <polygon points="-7,0 54,2 50,9 -7,5" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.2"/>
            <line x1="-5" y1="-2" x2="-37" y2="-10" stroke="#dc2626" stroke-width="3.8" stroke-linecap="round"/>
            <ellipse cx="-49" cy="-12" rx="11" ry="8" fill="none" stroke="#dc2626" stroke-width="3.2"/>
          </g>
          <circle cx="0" cy="0" r="3.2" fill="#f59e0b" stroke="#0f172a" stroke-width="1.2"/>
        </g>
        <text x="178" y="186" text-anchor="middle" font-family="monospace" font-size="22" font-weight="bold" fill="#1e293b" transform="rotate(-5 178 180)">(c) BOM</text>
        <text x="52" y="324" font-family="monospace" font-size="10" fill="#1e293b">${esc(String(m.flatMm ?? 200))} mm Cardboard Octagon · Corner Cut ${esc(String(m.cornerCutLegMm ?? 58.6))} mm · Scissors ${esc(String(m.scissorLen ?? 95))} mm</text>`;

    case 'lathe-ball-turner':
    default:
      return `
        <rect x="76" y="264" width="248" height="22" fill="#64748b" stroke="#0f172a" stroke-width="1.6"/>
        <rect x="172" y="206" width="56" height="58" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
        <path d="M 192 206 L 192 146 L 266 146 L 266 170 L 218 170 L 218 206 Z" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.6"/>
        <circle cx="200" cy="146" r="34" fill="#fed7aa" stroke="#ea580c" stroke-width="1.8"/>
        <line x1="88" y1="146" x2="312" y2="146" stroke="#dc2626" stroke-dasharray="5,3"/>
        <line x1="228" y1="234" x2="348" y2="214" stroke="#1e293b" stroke-width="6" stroke-linecap="round"/>
        <text x="76" y="324" font-family="monospace" font-size="10" fill="#1e293b">Center H ${esc(String(m.centerH ?? 65))} mm · Max Ball Ø${esc(String(m.maxBall ?? 50))} mm · Pivot Ø${esc(String(m.pivotDia ?? 25))} mm</text>`;
  }
}

export function buildExtendedBlueprintSVGString(
  result: ToolMakingResult,
  unit: UnitSystem
): string {
  const ext = result.extendedSummary!;
  const bomCount = Math.max(1, result.bom.length);
  const bomPitch = bomCount > 5 ? Math.floor(276 / bomCount) : 54;
  const bomLines = result.bom
    .map((b, idx) => {
      const y0 = 96 + idx * bomPitch;
      if (bomCount > 5) {
        return `<text x="455" y="${y0}" font-family="monospace" font-size="9.5" fill="#0f172a" font-weight="bold">${b.itemNo}. ${esc(b.partName.slice(0, 58))} (×${b.qty})</text>
         <text x="466" y="${y0 + 12}" font-family="monospace" font-size="8.5" fill="#475569">${esc(b.material.slice(0, 62))}</text>
         <text x="466" y="${y0 + 23}" font-family="monospace" font-size="8.5" fill="#2563eb">${esc(b.finishedSize.slice(0, 64))}</text>`;
      }
      return `<text x="455" y="${105 + idx * 54}" font-family="monospace" font-size="11" fill="#0f172a" font-weight="bold">${b.itemNo}. ${esc(b.partName)} (Qty ${b.qty})</text>
         <text x="468" y="${120 + idx * 54}" font-family="monospace" font-size="10" fill="#475569">${esc(b.material)} | Stock: ${esc(b.rawStockSize)}</text>
         <text x="468" y="${133 + idx * 54}" font-family="monospace" font-size="10" fill="#2563eb">Finish: ${esc(b.finishedSize)} | ${esc(b.toleranceSpec)}</text>`;
    })
    .join('\n');

  const specLine1 = ext.specs
    .slice(0, 2)
    .map((s) => `${s.label}: ${s.value}`)
    .join(' | ');
  const specLine2 = ext.specs
    .slice(2, 4)
    .map((s) => `${s.label}: ${s.value}`)
    .join(' | ');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="880" height="450" viewBox="0 0 880 450">
  <rect width="880" height="450" fill="#f8fafc"/>
  <rect x="12" y="12" width="856" height="426" fill="none" stroke="#0f172a" stroke-width="1.5"/>
  <line x1="438" y1="12" x2="438" y2="438" stroke="#cbd5e1" stroke-width="1"/>
  <text x="28" y="38" font-family="sans-serif" font-size="13.5" font-weight="bold" fill="#0f172a">FORMMET SHOP BLUEPRINT — ${esc(ext.title.toUpperCase())}</text>
  <text x="28" y="56" font-family="monospace" font-size="10.5" fill="#475569">${esc(ext.exportSummary)}</text>
  <line x1="28" y1="68" x2="424" y2="68" stroke="#cbd5e1" stroke-width="1"/>
  ${buildExtendedSchematicMarkup(ext)}
  <line x1="28" y1="342" x2="424" y2="342" stroke="#cbd5e1" stroke-width="1"/>
  <text x="28" y="362" font-family="monospace" font-size="10" fill="#1e293b">${esc(specLine1.slice(0, 74))}</text>
  <text x="28" y="379" font-family="monospace" font-size="10" fill="#1e293b">${esc(specLine2.slice(0, 74))}</text>
  <text x="28" y="398" font-family="monospace" font-size="10" fill="#475569">Alloy / Treatment: ${esc(result.heatTreatJaw.alloyName)} (${esc(result.heatTreatJaw.targetHrc)})</text>
  <text x="28" y="418" font-family="monospace" font-size="10" fill="#2563eb">Total Net Mass: ${esc(formatMass(result.totalFinishedMassKg, unit, 1))} | FormMet Fabrication Suite</text>

  <text x="455" y="40" font-family="sans-serif" font-size="13" font-weight="bold" fill="#0f172a">MACHINING STOCK &amp; HARDWARE BOM</text>
  <text x="455" y="58" font-family="monospace" font-size="10.5" fill="#475569">${esc(ext.subtitle.slice(0, 66))}</text>
  <line x1="455" y1="74" x2="848" y2="74" stroke="#cbd5e1" stroke-width="1"/>
  ${bomLines}
  <text x="455" y="395" font-family="monospace" font-size="9.5" fill="#475569">Shop Note: ${esc(ext.shopNote.slice(0, 68))}</text>
  <text x="455" y="418" font-family="monospace" font-size="10" fill="#2563eb">FormMet Tool Making Suite (${unit.toUpperCase()})</text>
</svg>`;
}

export function appendExtendedDXFEntities(
  doc: CadDocument,
  ext: ExtendedMachineSummary,
  unit: UnitSystem,
  outlineLayer: Layer,
  boreLayer: Layer,
  textLayer: Layer,
  addPoly: (pts: Array<[number, number]>, layer: Layer) => void,
  centerLayer?: Layer
) {
  const fromMm = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * fromMm).toFixed(4));
  const m = ext.metrics;

  const addCircleAt = (cx: number, cy: number, r: number, layer: Layer, segs = 32) => {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    addPoly(pts, layer);
  };

  const addRect = (x: number, y: number, w: number, h: number, layer: Layer) => {
    addPoly(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      layer
    );
  };

  const addText = (x: number, y: number, text: string, heightMm = 10) => {
    const label = new TextEntity(text);
    label.insertPoint = new XYZ(x, y, 0);
    label.height = s(heightMm);
    label.layer = textLayer;
    doc.entities?.add(label);
  };

  switch (ext.toolId) {
    case 'cartridge-c-frame': {
      const throat = num(m, 'throat', 115);
      const spineD = num(m, 'spineDepth', 100);
      const frameH = num(m, 'frameHeight', 225);
      const frameD = num(m, 'frameDepth', 242);
      const clevisGap = num(m, 'clevisGap', 22.6);
      const pinDia = num(m, 'pinDia', 9.52);
      const cartW = num(m, 'cartW', 38);
      const jawH = s(62);
      const totalL = s(frameD);
      const totalH = s(frameH);
      const backW = s(spineD);
      // C-Frame Side Cheek Plate (Cut Qty 2)
      addPoly(
        [
          [0, 0],
          [totalL, 0],
          [totalL, jawH],
          [backW, jawH],
          [backW, totalH - jawH],
          [totalL, totalH - jawH],
          [totalL, totalH],
          [0, totalH],
        ],
        outlineLayer
      );
      const pinX = totalL - s(cartW * 0.55);
      addCircleAt(pinX, jawH - s(14), s(pinDia * 0.5), boreLayer, 24);
      addCircleAt(pinX - s(30), totalH - s(16), s(pinDia * 0.5), boreLayer, 24);
      // Spine Spacer Strip adjacent
      const sx = totalL + s(35);
      addRect(sx, 0, s(clevisGap), s(spineD), outlineLayer);
      addText(
        0,
        -s(26),
        `FORMMET CARTRIDGE C-FRAME CHEEK (CUT QTY 2 | THROAT ${Math.round(throat)} mm | SLOT ${clevisGap} mm | PIN Ø${pinDia} mm)`,
        9
      );
      break;
    }

    case 'belt-grinder-2x72': {
      const platenH = num(m, 'platenH', 200);
      const plateW = s(220);
      const plateH = s(280);
      // Chassis upright plate
      addRect(0, 0, plateW, plateH, outlineLayer);
      // 50mm tooling arm pass-through slot
      addRect(s(70), s(110), s(52), s(52), boreLayer);
      // Tracking pivot bore + 4 motor flange holes
      addCircleAt(s(145), s(235), s(8), boreLayer);
      addCircleAt(s(50), s(75), s(5.5), boreLayer);
      addCircleAt(s(120), s(75), s(5.5), boreLayer);
      addCircleAt(s(50), s(145), s(5.5), boreLayer);
      addCircleAt(s(120), s(145), s(5.5), boreLayer);
      // Platen backing plate adjacent
      const px = plateW + s(40);
      addRect(px, 0, s(55), s(platenH + 40), outlineLayer);
      addCircleAt(px + s(27.5), s(20), s(6.5), boreLayer);
      addCircleAt(px + s(27.5), s(platenH + 20), s(6.5), boreLayer);
      addText(0, -s(26), `FORMMET 2x72 CHASSIS PLATE & PLATEN (${Math.round(platenH)} mm | ${m.beltSfpm} SFPM)`, 9);
      break;
    }

    case 'press-brake-kit': {
      const bendW = num(m, 'bendW', 300);
      const vOpen = num(m, 'vOpen', 24);
      const postDia = num(m, 'postDia', 25);
      const baseW = s(bendW + postDia * 4 + 30);
      const baseD = s(110);
      // Top/Bottom Guide Plate Plan
      addRect(0, 0, baseW, baseD, outlineLayer);
      addCircleAt(s(postDia * 1.1 + 10), baseD * 0.5, s(postDia * 0.5), boreLayer);
      addCircleAt(baseW - s(postDia * 1.1 + 10), baseD * 0.5, s(postDia * 0.5), boreLayer);
      // V-Die Cross Section
      const vx = baseW + s(35);
      const vW = s(Math.max(55, vOpen * 2.2));
      const vH = s(Math.max(40, vOpen * 1.35));
      const halfV = s(vOpen * 0.5);
      addPoly(
        [
          [vx, 0],
          [vx + vW, 0],
          [vx + vW, vH],
          [vx + vW * 0.5 + halfV, vH],
          [vx + vW * 0.5, vH - halfV],
          [vx + vW * 0.5 - halfV, vH],
          [vx, vH],
        ],
        outlineLayer
      );
      addText(0, -s(22), `FORMMET PRESS BRAKE GUIDE PLATE & V-DIE (${Math.round(bendW)} mm | V=${Math.round(vOpen)} mm)`, 8);
      break;
    }

    case 'bead-roller-frame': {
      const throat = num(m, 'throat', 460);
      const shaftDia = num(m, 'shaftDia', 22);
      const spineW = s(130);
      const armH = s(75);
      const gapH = s(95);
      const totalW = s(throat) + spineW;
      const totalH = armH * 2 + gapH;
      // C-Frame Side Plate
      addPoly(
        [
          [0, 0],
          [totalW, 0],
          [totalW, armH],
          [spineW, armH],
          [spineW, armH + gapH],
          [totalW, armH + gapH],
          [totalW, totalH],
          [0, totalH],
        ],
        outlineLayer
      );
      // Front bearing block bores
      addCircleAt(totalW - s(30), armH * 0.5, s(shaftDia * 0.6), boreLayer);
      addCircleAt(totalW - s(30), totalH - armH * 0.5, s(shaftDia * 0.6), boreLayer);
      addText(0, -s(28), `FORMMET BEAD ROLLER C-FRAME (${Math.round(throat)} mm THROAT | SHAFT ${Math.round(shaftDia)} mm)`, 11);
      break;
    }

    case 'dimple-die-set': {
      const holeDia = num(m, 'holeDia', 50.8);
      const flareOD = num(m, 'flareOuterDia', 72);
      const dieOD = num(m, 'dieBodyOD', 94);
      const depth = num(m, 'depth', 10);
      const halfOD = s(dieOD * 0.5);
      const halfHole = s(holeDia * 0.5);
      const halfFlare = s(flareOD * 0.5);
      // Female Die Section
      addPoly(
        [
          [-halfOD, 0],
          [halfOD, 0],
          [halfOD, s(30)],
          [halfFlare, s(30)],
          [halfHole, s(30 - depth)],
          [-halfHole, s(30 - depth)],
          [-halfFlare, s(30)],
          [-halfOD, s(30)],
        ],
        outlineLayer
      );
      // Male Punch Section shifted up
      const oy = s(44);
      addPoly(
        [
          [-halfOD, oy + s(28)],
          [halfOD, oy + s(28)],
          [halfOD, oy + s(12)],
          [halfFlare, oy + s(12)],
          [halfHole, oy],
          [-halfHole, oy],
          [-halfFlare, oy + s(12)],
          [-halfOD, oy + s(12)],
        ],
        outlineLayer
      );
      // Centerline
      const cl = new Line(new XYZ(0, -s(10), 0), new XYZ(0, oy + s(38), 0));
      cl.layer = centerLayer ?? boreLayer;
      doc.entities?.add(cl);
      addText(-halfOD, -s(18), `FORMMET DIMPLE DIE SECTION (HOLE ${holeDia.toFixed(1)} mm | FLARE ${flareOD.toFixed(1)} mm)`, 6);
      break;
    }

    case 'slip-roll': {
      const rollDia = num(m, 'rollDia', 50);
      const cheekW = s(rollDia * 3.8);
      const cheekH = s(rollDia * 4.2);
      // Side Cheek Plate
      addRect(0, 0, cheekW, cheekH, outlineLayer);
      // Front upper & lower roll bores + rear bending roll bore
      addCircleAt(cheekW * 0.34, cheekH * 0.64, s(rollDia * 0.32), boreLayer);
      addCircleAt(cheekW * 0.34, cheekH * 0.34, s(rollDia * 0.32), boreLayer);
      addCircleAt(cheekW * 0.72, cheekH * 0.44, s(rollDia * 0.32), boreLayer);
      // Base mount holes
      addCircleAt(cheekW * 0.2, s(15), s(5.5), boreLayer);
      addCircleAt(cheekW * 0.8, s(15), s(5.5), boreLayer);
      addText(0, -s(20), `FORMMET SLIP ROLL CHEEK PLATE (ROLL DIA ${Math.round(rollDia)} mm | WIDTH ${m.width} mm)`, 8);
      break;
    }

    case 'planishing-hammer': {
      const throat = num(m, 'throat', 600);
      const height = num(m, 'height', 420);
      const leg = s(Math.min(260, throat * 0.38));
      // Corner Reinforcing Gusset Plate (Qty 2)
      addPoly(
        [
          [0, 0],
          [leg, 0],
          [0, leg],
        ],
        outlineLayer
      );
      // Anvil Base Flange Plate
      const fx = leg + s(40);
      const rF = s(55);
      addCircleAt(fx + rF, rF, rF, outlineLayer, 48);
      addCircleAt(fx + rF, rF, s(16), boreLayer, 32);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        addCircleAt(fx + rF + Math.cos(a) * s(38), rF + Math.sin(a) * s(38), s(5.5), boreLayer, 20);
      }
      addText(0, -s(24), `FORMMET PLANISHING HAMMER GUSSET & ANVIL FLANGE (${Math.round(throat)}x${Math.round(height)} mm)`, 9);
      break;
    }

    case 'rotary-draw-bender': {
      const clr = num(m, 'clr', 140);
      const pinDia = num(m, 'pinDia', 25);
      const armW = s(clr * 2.1);
      const armH = s(clr * 1.05);
      // Main Top/Bottom Frame Cheek Plate
      addRect(0, 0, armW, armH, outlineLayer);
      addCircleAt(armW * 0.5, armH * 0.5, s(pinDia * 0.5), boreLayer);
      // 15° index pin holes along sweep arc
      for (let deg = 0; deg <= 90; deg += 15) {
        const rad = (deg * Math.PI) / 180;
        addCircleAt(
          armW * 0.5 + Math.cos(rad) * s(clr * 0.72),
          armH * 0.5 + Math.sin(rad) * s(clr * 0.38),
          s(pinDia * 0.35),
          boreLayer,
          20
        );
      }
      addText(0, -s(24), `FORMMET ROTARY BENDER CHEEK PLATE (CLR ${Math.round(clr)} mm | PIN ${Math.round(pinDia)} mm)`, 9);
      break;
    }

    case 'h-frame-press': {
      const width = num(m, 'width', 600);
      const bolsterH = num(m, 'bolsterH', 150);
      const pinDia = num(m, 'pinDia', 25);
      // Bolster Beam Elevation Template
      const bw = s(width + 200);
      const bh = s(bolsterH);
      addRect(0, 0, bw, bh, outlineLayer);
      addCircleAt(s(50), bh * 0.5, s(pinDia * 0.5), boreLayer);
      addCircleAt(bw - s(50), bh * 0.5, s(pinDia * 0.5), boreLayer);
      // Foot Gusset Baseplate
      const gx = bw + s(45);
      addRect(gx, 0, s(180), s(180), outlineLayer);
      addCircleAt(gx + s(25), s(25), s(7), boreLayer);
      addCircleAt(gx + s(155), s(25), s(7), boreLayer);
      addCircleAt(gx + s(25), s(155), s(7), boreLayer);
      addCircleAt(gx + s(155), s(155), s(7), boreLayer);
      addText(0, -s(30), `FORMMET ${m.tons}T H-FRAME PRESS BOLSTER & BASEPLATE (DAYLIGHT ${Math.round(width)} mm)`, 12);
      break;
    }

    case 'weld-positioner': {
      const tableDia = num(m, 'tableDia', 300);
      const spindleDia = num(m, 'spindleDia', 35);
      const R = s(tableDia * 0.5);
      // Slotted Circular Faceplate
      addCircleAt(R, R, R, outlineLayer, 64);
      addCircleAt(R, R, s(spindleDia * 0.5), boreLayer, 32);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const rIn = R * 0.34;
        const rOut = R * 0.86;
        const halfSlot = s(6.5);
        const nx = -Math.sin(a) * halfSlot;
        const ny = Math.cos(a) * halfSlot;
        addPoly(
          [
            [R + Math.cos(a) * rIn + nx, R + Math.sin(a) * rIn + ny],
            [R + Math.cos(a) * rOut + nx, R + Math.sin(a) * rOut + ny],
            [R + Math.cos(a) * rOut - nx, R + Math.sin(a) * rOut - ny],
            [R + Math.cos(a) * rIn - nx, R + Math.sin(a) * rIn - ny],
          ],
          boreLayer
        );
      }
      addText(0, -s(26), `FORMMET WELD POSITIONER FACEPLATE (DIA ${Math.round(tableDia)} mm | 6x RADIAL SLOTS)`, 10);
      break;
    }

    case 'bench-lever-shear': {
      const bladeL = num(m, 'bladeL', 200);
      const pivotDia = num(m, 'pivotDia', 20);
      const bodyW = s(bladeL + 130);
      const bodyH = s(185);
      // Main Shear Frame Side Plate
      addPoly(
        [
          [0, 0],
          [bodyW, 0],
          [bodyW, bodyH * 0.65],
          [bodyW * 0.72, bodyH],
          [0, bodyH],
        ],
        outlineLayer
      );
      addCircleAt(s(42), bodyH * 0.55, s(pivotDia * 0.5), boreLayer);
      // Blade outline adjacent
      const bx = bodyW + s(35);
      addRect(bx, 0, s(bladeL), s(45), outlineLayer);
      addCircleAt(bx + s(25), s(22.5), s(5.5), boreLayer);
      addCircleAt(bx + s(bladeL * 0.5), s(22.5), s(5.5), boreLayer);
      addCircleAt(bx + s(bladeL - 25), s(22.5), s(5.5), boreLayer);
      addText(0, -s(24), `FORMMET BENCH LEVER SHEAR FRAME & BLADE (${Math.round(bladeL)} mm | PIVOT ${Math.round(pivotDia)} mm)`, 9);
      break;
    }

    case 'fixture-welding-table': {
      const length = num(m, 'length', 1200);
      const width = num(m, 'width', 800);
      const ribD = num(m, 'ribD', 100);
      const boreDia = num(m, 'boreDiaMm', 16);
      const cols = Math.min(20, Math.max(4, Math.round(num(m, 'cols', 10))));
      const rows = Math.min(14, Math.max(4, Math.round(num(m, 'rows', 7))));
      const pitch = length / (cols + 1);
      // Top Plate Perimeter
      addRect(0, 0, s(length), s(width), outlineLayer);
      // Grid Fixture Holes
      for (let c = 1; c <= cols; c++) {
        for (let r = 1; r <= rows; r++) {
          const hx = s(c * (length / (cols + 1)));
          const hy = s(r * (width / (rows + 1)));
          addCircleAt(hx, hy, s(boreDia * 0.5), boreLayer, 16);
        }
      }
      // Internal Rib Strip Outline below table
      const ry = -s(ribD + 50);
      addRect(0, ry, s(length - 20), s(ribD), outlineLayer);
      addText(
        0,
        ry - s(36),
        `FORMMET FIXTURE TABLE TOP & RIB (${Math.round(length)}x${Math.round(width)} mm | ${cols}x${rows} Ø${boreDia} mm | PITCH ~${Math.round(pitch)} mm)`,
        16
      );
      break;
    }

    case 'axle-narrowing-jig': {
      const barDia = num(m, 'barDia', 38.1);
      const carrierBore = num(m, 'carrierBore', 77.8);
      const endBearing = num(m, 'endBearing', 80.0);
      // Carrier Centering Puck (2×) & End Bearing Puck (2×) profiles + End Tower Gusset Plate
      const rBar = s(barDia * 0.5);
      const rCar = s(carrierBore * 0.5);
      const rEnd = s(endBearing * 0.5);
      addCircleAt(rCar, rCar, rCar, outlineLayer, 48);
      addCircleAt(rCar, rCar, rBar, boreLayer, 32);
      const x2 = rCar * 2 + s(25) + rEnd;
      addCircleAt(x2, rEnd, rEnd, outlineLayer, 48);
      addCircleAt(x2, rEnd, rBar, boreLayer, 32);
      // Sliding End-Tower Plate
      const tx = x2 + rEnd + s(30);
      addRect(tx, 0, s(120), s(280), outlineLayer);
      addCircleAt(tx + s(60), s(230), s((barDia + 4) * 0.5), boreLayer, 32);
      addText(
        0,
        -s(26),
        `FORMMET AXLE NARROWING JIG PUCKS & TOWER (BAR Ø${barDia} | CARRIER Ø${carrierBore} | END Ø${endBearing} mm)`,
        9
      );
      break;
    }

    case 'louvre-press-frame': {
      const throat = num(m, 'throat', 760);
      const spineD = num(m, 'spineD', 200);
      const totalL = s(throat + spineD + 60);
      const totalH = s(spineD * 2 + 240);
      const jawH = s(spineD);
      const backW = s(spineD + 20);
      // Deep-Throat C-Frame Side Plate Outline
      addPoly(
        [
          [0, 0],
          [totalL, 0],
          [totalL, jawH],
          [backW, jawH],
          [backW, totalH - jawH],
          [totalL, totalH - jawH],
          [totalL, totalH],
          [0, totalH],
        ],
        outlineLayer
      );
      addText(
        0,
        -s(32),
        `FORMMET DEEP-THROAT LOUVRE PRESS C-PLATE (THROAT ${Math.round(throat)} mm | SPINE ${Math.round(spineD)} mm | CUT QTY 2)`,
        14
      );
      break;
    }

    case 'chassis-datum-table': {
      const railW = num(m, 'railW', 100);
      // Cross-Bridge Saddle Clamp Plates (Qty 8) + Jack-Foot Base Plates (Qty 6)
      addRect(0, 0, s(railW + 70), s(120), outlineLayer);
      addCircleAt(s(18), s(60), s(6.5), boreLayer);
      addCircleAt(s(railW + 52), s(60), s(6.5), boreLayer);
      const fx = s(railW + 100);
      addRect(fx, 0, s(120), s(120), outlineLayer);
      addCircleAt(fx + s(60), s(60), s(13), boreLayer);
      addText(0, -s(24), `FORMMET CHASSIS DATUM TABLE SADDLE & JACK-FOOT PLATES (RAIL WIDTH ${Math.round(railW)} mm)`, 9);
      break;
    }

    case 'universal-compact-bender': {
      const pinDia = num(m, 'pinDia', 32);
      const dieR = num(m, 'dieR', 25);
      // Main Base Quadrant Plate (260x260) + Swing Arm Plate (320x95) + Forming Die Blank
      addRect(0, 0, s(260), s(260), outlineLayer);
      addCircleAt(s(130), s(130), s(pinDia * 0.5), boreLayer, 32);
      for (let a = 0; a <= 180; a += 15) {
        const rad = (a * Math.PI) / 180;
        addCircleAt(s(130 + Math.cos(rad) * 95), s(130 + Math.sin(rad) * 95), s(5), boreLayer, 16);
      }
      const ax = s(295);
      addRect(ax, 0, s(320), s(95), outlineLayer);
      addCircleAt(ax + s(48), s(47.5), s(pinDia * 0.5), boreLayer, 32);
      addCircleAt(ax + s(48 + dieR + 28), s(47.5), s(11), boreLayer, 24);
      addText(0, -s(26), `FORMMET COMPACT BENDER BASE & TWIN SWING ARM (PIN Ø${Math.round(pinDia)} mm | DIE R${Math.round(dieR)} mm)`, 10);
      break;
    }

    case 'engine-run-stand': {
      // Castor Mounting Corner Plates (Qty 4) + Instrument Control Dash Panel (360x180)
      addRect(0, 0, s(130), s(130), outlineLayer);
      for (const [hx, hy] of [[20, 20], [110, 20], [20, 110], [110, 110]]) {
        addCircleAt(s(hx), s(hy), s(5.5), boreLayer, 16);
      }
      const dx = s(165);
      addRect(dx, 0, s(360), s(180), outlineLayer);
      for (let g = 0; g < 3; g++) {
        addCircleAt(dx + s(70 + g * 80), s(110), s(26), boreLayer, 32);
      }
      addCircleAt(dx + s(310), s(110), s(12), boreLayer, 24);
      addText(0, -s(24), `FORMMET ENGINE RUN-IN STAND CASTOR PAD & 52MM GAUGE DASH PANEL`, 10);
      break;
    }

    case 'vehicle-rotisserie': {
      const spindleOD = num(m, 'spindleOD', 50.8);
      const discR = s(130);
      // 1) Ø260 mm 12-Hole (30-deg) Index Disc (Qty 2)
      addCircleAt(discR, discR, discR, outlineLayer, 64);
      addCircleAt(discR, discR, s((spindleOD + 1) * 0.5), boreLayer, 36);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        addCircleAt(discR + Math.cos(a) * s(102.5), discR + Math.sin(a) * s(102.5), s(7.25), boreLayer, 20);
      }
      // 2) Universal Slotted Chassis-Rail Mount Plate (180x120 mm, Qty 4)
      const mx = discR * 2 + s(35);
      addRect(mx, 0, s(180), s(120), outlineLayer);
      addRect(mx + s(28), s(24), s(52), s(13), boreLayer);
      addRect(mx + s(100), s(24), s(52), s(13), boreLayer);
      addRect(mx + s(28), s(83), s(52), s(13), boreLayer);
      addRect(mx + s(100), s(83), s(52), s(13), boreLayer);
      // 3) Mast Corner Gusset Tri-Plate (140x140 mm, Qty 8)
      const gx = mx + s(215);
      addPoly([[gx, 0], [gx + s(140), 0], [gx, s(140)]], outlineLayer);
      addText(
        0,
        -s(24),
        `FORMMET VEHICLE ROTISSERIE 12-HOLE INDEX DISC (BORE Ø${(spindleOD + 1).toFixed(1)}), CHASSIS MOUNT & GUSSET PLATES`,
        10
      );
      break;
    }

    case 'power-hacksaw': {
      const nomPinMm = num(m, 'nomPinMm', 350);
      const pinDia = num(m, 'pinDiaMm', 6.5);
      // 1) Trunnion Side Plate (140x190 mm, Qty 2) with Pivot + Twin Guide-Rod Bores
      addRect(0, 0, s(140), s(190), outlineLayer);
      addCircleAt(s(45), s(145), s(12.5), boreLayer, 28);
      addCircleAt(s(102), s(158), s(10), boreLayer, 24);
      addCircleAt(s(102), s(108), s(10), boreLayer, 24);
      // 2) Swivel Mitre Vise Fixed Jaw Plate (180x110 mm, Qty 1)
      const vx = s(175);
      addRect(vx, 0, s(180), s(110), outlineLayer);
      addCircleAt(vx + s(32), s(55), s(8), boreLayer, 24);
      addRect(vx + s(115), s(35), s(36), s(13), boreLayer);
      // 3) Slotted UK/US Universal Blade Tension Clevis Plate (95x45 mm, Qty 2)
      const cx = vx + s(215);
      addRect(cx, 0, s(95), s(45), outlineLayer);
      addRect(cx + s(22), s(16), s(36), s(pinDia + 0.5), boreLayer);
      addText(
        0,
        -s(24),
        `FORMMET POWER HACKSAW TRUNNION, SWIVEL VISE & UK/US BLADE CHUCK (${Math.round(nomPinMm)} mm SPAN | PIN Ø${pinDia})`,
        10
      );
      break;
    }

    case 'mini-lathe': {
      const centerH = num(m, 'centerH', 70);
      const bedW = num(m, 'bedWidthMm', 115);
      const clampDia = num(m, 'clampBoreDia', 43) || 43;
      const shaftDia = num(m, 'spindleShaftDia', 20);
      const clampW = Math.max(90, bedW);
      const clampH = Math.max(95, centerH + clampDia * 0.5 + 22);
      // 1) Split Powerhead Collar Plate (Drill 43mm / Dremel 19mm)
      addRect(0, 0, s(clampW), s(clampH), outlineLayer);
      addCircleAt(s(clampW * 0.5), s(centerH), s(clampDia * 0.5), boreLayer, 40);
      // Split pinch slot at top
      addRect(s(clampW * 0.5 - 1.5), s(centerH + clampDia * 0.5), s(3), s(clampH - (centerH + clampDia * 0.5)), boreLayer);
      // Base mount holes
      addCircleAt(s(16), s(14), s(4.5), boreLayer, 16);
      addCircleAt(s(clampW - 16), s(14), s(4.5), boreLayer, 16);

      // 2) Twin Spindle Bearing Bulkhead Plate (Qty 2)
      const bx = s(clampW + 30);
      const brgBore = shaftDia >= 20 ? 47 : 28; // 6204 OD 47mm or 6001 OD 28mm
      addRect(bx, 0, s(clampW), s(clampH), outlineLayer);
      addCircleAt(bx + s(clampW * 0.5), s(centerH), s(brgBore * 0.5), boreLayer, 40);
      addCircleAt(bx + s(16), s(14), s(4.5), boreLayer, 16);
      addCircleAt(bx + s(clampW - 16), s(14), s(4.5), boreLayer, 16);

      // 3) Carriage Saddle Plate
      const sx = bx + s(clampW + 30);
      const sadW = bedW + 25;
      const sadL = 130;
      addRect(sx, 0, s(sadL), s(sadW), outlineLayer);
      for (const px of [18, sadL - 18]) {
        for (const py of [16, sadW - 16]) {
          addCircleAt(sx + s(px), s(py), s(3.2), boreLayer, 16);
        }
      }
      addText(
        0,
        -s(22),
        `FORMMET DIY MINI LATHE — SPLIT Ø${clampDia.toFixed(1)} CLAMP, BEARING BULKHEAD (Ø${brgBore} BRG) & CARRIAGE SADDLE (CENTER H ${centerH} mm)`,
        8
      );
      break;
    }

    case 'mini-mill': {
      const clampDia = num(m, 'clampDiaMm', 65);
      const throat = num(m, 'throatReachMm', 148);
      const clampW = Math.max(96, clampDia + 38);
      const clampDepth = Math.max(95, throat * 0.72);
      // 1) Split Spindle Clamp Bracket Plate (Ø65 Router / Ø43 Drill / Ø52 ER11 / Ø19.5 Dremel)
      addRect(0, 0, s(clampW), s(clampDepth), outlineLayer);
      addCircleAt(s(clampW * 0.5), s(clampDepth - clampDia * 0.5 - 16), s(clampDia * 0.5), boreLayer, 44);
      // Front pinch split slot
      addRect(s(clampW * 0.5 - 1.5), s(clampDepth - 16), s(3), s(16), boreLayer);
      // Rear Z-carriage bolt holes
      addCircleAt(s(18), s(14), s(4.5), boreLayer, 16);
      addCircleAt(s(clampW - 18), s(14), s(4.5), boreLayer, 16);

      // 2) Z-Carriage Backing Plate (140x120 mm)
      const zx = s(clampW + 30);
      addRect(zx, 0, s(140), s(120), outlineLayer);
      for (const px of [20, 120]) {
        for (const py of [20, 100]) {
          addCircleAt(zx + s(px), s(py), s(3.5), boreLayer, 16);
        }
      }
      addCircleAt(zx + s(70), s(60), s(11), boreLayer, 24); // Z leadscrew nut clearance

      // 3) Column Side Stiffening Gusset Plate (140x180 mm, Qty 2)
      const gx = zx + s(170);
      addPoly([[gx, 0], [gx + s(140), 0], [gx, s(180)]], outlineLayer);
      addText(
        0,
        -s(22),
        `FORMMET DIY MINI MILL — SPLIT Ø${clampDia.toFixed(1)} SPINDLE CLAMP, Z-CARRIAGE PLATE & COLUMN GUSSETS (THROAT ${throat} mm)`,
        8
      );
      break;
    }

    case 'benchtop-vertical-mill': {
      const colSize = num(m, 'colSize', 80);
      const colWall = num(m, 'colWall', 6);
      const clampDia = num(m, 'clampDiaMm', 55);
      const throat = num(m, 'throatReach', 140);
      const carriageW = num(m, 'carriageW', 140);
      const carriageH = num(m, 'carriageH', 150);
      const railSpacing = num(m, 'railCenterSpacingMm', 64);
      const gusBase = num(m, 'gussetBaseMm', 95);
      const gusH = num(m, 'gussetHeightMm', 168);
      const baseW = num(m, 'baseWidth', 300);
      const baseD = num(m, 'baseDepth', 320);

      // 1) Steel Z-Carriage Plate (1:1 Template with 4× SBR20UU bolt patterns + 4-bolt clamp holes + Tr12 nut bore)
      addRect(0, 0, s(carriageW), s(carriageH), outlineLayer);
      const cx0 = carriageW * 0.5;
      const cy0 = carriageH * 0.5;
      // 4× SBR20UU linear bearing blocks (35×35 mm M6 bolt pattern each, spaced at railSpacing horizontally & ±45 mm vertically)
      for (const rxSign of [-1, 1]) {
        for (const rySign of [-1, 1]) {
          const bx = cx0 + rxSign * (railSpacing * 0.5);
          const by = cy0 + rySign * 45;
          for (const dx of [-17.5, 17.5]) {
            for (const dy of [-17.5, 17.5]) {
              addCircleAt(s(bx + dx), s(by + dy), s(3.3), boreLayer, 16);
            }
          }
        }
      }
      // Center flanged bronze Tr12 nut bore + 4-bolt Ø55/Ø65 clamp mounting pattern
      addCircleAt(s(cx0), s(cy0), s(11.5), boreLayer, 24);
      for (const mx of [-26, 26]) {
        for (const my of [-22, 22]) {
          addCircleAt(s(cx0 + mx), s(cy0 + my), s(3.4), boreLayer, 16);
        }
      }

      // 2) Column Side & Rear Triangular Stiffening Gusset (8 mm Plate, Qty 3 — 15 mm corner weld relief)
      const gx = s(carriageW + 30);
      addPoly(
        [
          [gx + s(15), 0],
          [gx + s(gusBase), 0],
          [gx, s(gusH)],
          [gx, s(15)],
        ],
        outlineLayer
      );

      // 3) Top Tr12 Thrust-Bearing Cap Plate
      const tx = gx + s(gusBase + 30);
      const capW = colSize + 24;
      const capD = colSize + 60;
      addRect(tx, 0, s(capW), s(capD), outlineLayer);
      addCircleAt(tx + s(capW * 0.5), s(capD - 24), s(6.5), boreLayer, 20); // Tr12 leadscrew bore
      for (const bx of [14, capW - 14]) {
        for (const by of [14, colSize - 10]) {
          addCircleAt(tx + s(bx), s(by), s(4.5), boreLayer, 16);
        }
      }

      // 4) Heavy Steel Baseplate Footprint Reference (with 4× M10 bench hold-downs & column outline)
      const byOffset = s(Math.max(carriageH, gusH, capD) + 40);
      addRect(0, byOffset, s(baseW), s(baseD), outlineLayer);
      for (const hx of [24, baseW - 24]) {
        for (const hy of [24, baseD - 24]) {
          addCircleAt(s(hx), byOffset + s(hy), s(5.5), boreLayer, 18);
        }
      }
      // SHS column weld zone reference (rear-centered)
      addRect(
        s((baseW - colSize) * 0.5),
        byOffset + s(baseD - colSize - 42),
        s(colSize),
        s(colSize),
        centerLayer ?? boreLayer
      );

      addText(
        0,
        -s(22),
        `FORMMET WELDED BENCHTOP VERTICAL MILL — ${colSize}x${colSize}x${colWall} SHS | Z-CARRIAGE (${carriageW}x${carriageH}), 3x GUSSETS (${gusBase}x${gusH}), TOP CAP & BASE (${baseW}x${baseD}) | CLAMP Ø${clampDia} THROAT ${throat} mm`,
        7.5
      );
      break;
    }

    case 'fixed-bridge-cnc-mill': {
      const xTravel = num(m, 'xTravel', 400);
      const yTravel = num(m, 'yTravel', 300);
      const zTravel = num(m, 'zTravel', 130);
      const colSize = num(m, 'colSize', 100);
      const colWall = num(m, 'colWall', 6);
      const bridgeH = num(m, 'bridgeH', 200);
      const bridgeB = num(m, 'bridgeB', 100);
      const bridgeSpan = num(m, 'bridgeSpanMm', 560);
      const tableW = num(m, 'tableW', 440);
      const tableD = num(m, 'tableD', 320);
      const clampDia = num(m, 'clampDiaMm', 80);
      const spindlePowerW = num(m, 'spindlePowerW', 2200);
      const mountStyle = String(m.mountStyle ?? 'round-clamp');

      // 1) Z-Axis Front Spindle Plate (20 mm 6082-T6 alu) + split clamp bore (or verify-hole note for square flange)
      const zPlateW = Math.max(130, Math.round(clampDia + 50));
      const zPlateH = Math.round(zTravel + 90);
      addRect(0, 0, s(zPlateW), s(zPlateH), outlineLayer);
      for (const hx of [18, zPlateW - 18]) {
        for (const hy of [24, zPlateH * 0.5, zPlateH - 24]) {
          addCircleAt(s(hx), s(hy), s(4.5), boreLayer, 18); // M8 HGR carriage holes
        }
      }
      if (mountStyle === 'round-clamp') {
        // Split-clamp block footprint reference + exact spindle bore
        const clampW = Math.max(110, Math.round(clampDia + 38));
        const clampH = Math.max(100, Math.round(clampDia + 34));
        const cx = s(zPlateW + 36);
        addRect(cx, 0, s(clampW), s(clampH), outlineLayer);
        addCircleAt(cx + s(clampW * 0.5), s(clampH * 0.5 + 4), s(clampDia * 0.5), boreLayer, 48);
        // Pinch slit (3 mm) from top edge to bore
        addPoly(
          [
            [cx + s(clampW * 0.5), s(0)],
            [cx + s(clampW * 0.5), s(clampH * 0.5 + 4 - clampDia * 0.5)],
          ],
          centerLayer ?? boreLayer
        );
        for (const bx of [16, clampW - 16]) {
          for (const by of [18, clampH - 18]) {
            addCircleAt(cx + s(bx), s(by), s(4.5), boreLayer, 16);
          }
        }
      } else {
        addText(
          s(8),
          s(zPlateH * 0.5),
          'SQUARE FLANGE: VERIFY BOLT PATTERN FROM SPINDLE DRAWING BEFORE DRILLING',
          5.0
        );
      }

      // 2) Portal Column Triangular Gusset Plate (10 mm steel, Qty 4)
      const gusBase = 140;
      const gusH = 180;
      const gx = s(zPlateW + (mountStyle === 'round-clamp' ? Math.max(110, Math.round(clampDia + 38)) + 72 : 40));
      addPoly(
        [
          [gx, 0],
          [gx + s(gusBase), 0],
          [gx + s(gusBase), s(16)],
          [gx + s(16), s(gusH)],
          [gx, s(gusH)],
        ],
        outlineLayer
      );
      addCircleAt(gx + s(32), s(36), s(9.0), boreLayer, 20); // lightening / weld access hole

      // 3) 6082-T6 Moving Fixture Plate (tableW x tableD) with 4× M8 corner hold-downs & 50 mm reference grid
      const ty = s(Math.max(zPlateH, gusH) + 46);
      addRect(0, ty, s(tableW), s(tableD), outlineLayer);
      for (const hx of [20, tableW - 20]) {
        for (const hy of [20, tableD - 20]) {
          addCircleAt(s(hx), ty + s(hy), s(4.5), boreLayer, 18); // M8 hold-down clearance
        }
      }
      // Center-mark grid (M6 threaded hole centers @ 50 mm pitch inside 40 mm border)
      for (let gxMm = 45; gxMm <= tableW - 45; gxMm += 50) {
        for (let gyMm = 45; gyMm <= tableD - 45; gyMm += 50) {
          addCircleAt(s(gxMm), ty + s(gyMm), s(2.5), boreLayer, 12); // M6 tap drill Ø5.0 mm
        }
      }

      addText(
        0,
        -s(22),
        `FORMMET FIXED-BRIDGE CNC MILL — ${xTravel}x${yTravel}x${zTravel} mm | ${bridgeH}x${bridgeB} BRIDGE (SPAN ${bridgeSpan}) | ${colSize}x${colSize}x${colWall} COLS | ${spindlePowerW} W ${mountStyle === 'round-clamp' ? `CLAMP Ø${clampDia}` : 'SQUARE FLANGE (VERIFY HOLES)'} | TABLE ${tableW}x${tableD}`,
        7.2
      );
      break;
    }

    case 'tube-beader': {
      const throatH = num(m, 'throatClearH', 94);
      const frameW = num(m, 'frameW', 118);
      const frameH = num(m, 'frameH', 186);
      const crankLen = num(m, 'crankLen', 145);
      const mandrelDia = num(m, 'mandrelDia', 11);
      const gearPitchDia = num(m, 'gearMod', 1.5) * num(m, 'gearTeeth', 16);
      const jawTopY = 44 + throatH;
      // 1) Twin C-Throat Cheek Plate (Qty 2)
      addPoly(
        [
          [0, 0],
          [s(frameW), 0],
          [s(frameW), s(44)],
          [s(44), s(44)],
          [s(44), s(jawTopY)],
          [s(frameW), s(jawTopY)],
          [s(frameW), s(frameH)],
          [0, s(frameH)],
        ],
        outlineLayer
      );
      // Mandrel shaft bore + upper slide pocket
      addCircleAt(s(frameW - 22), s(36), s(Math.max(5, mandrelDia * 0.5)), boreLayer, 28);
      addRect(s(frameW - 34), s(jawTopY + 8), s(24), s(32), boreLayer);
      if (centerLayer) {
        const cl = new Line(new XYZ(s(frameW - 22), s(10), 0), new XYZ(s(frameW - 22), s(frameH - 8), 0));
        cl.layer = centerLayer;
        doc.entities?.add(cl);
      }

      // 2) Hand-Crank Lever Arm
      const cx = s(frameW + 28);
      addRect(cx, 0, s(crankLen + 26), s(28), outlineLayer);
      addCircleAt(cx + s(16), s(14), s(6.5), boreLayer, 20);
      addCircleAt(cx + s(16 + crankLen), s(14), s(5), boreLayer, 20);

      // 3) Vise Tang / Bench Baseplate
      const bx = cx;
      addRect(bx, s(48), s(110), s(55), outlineLayer);
      addCircleAt(bx + s(20), s(27.5 + 48), s(5.2), boreLayer, 16);
      addCircleAt(bx + s(90), s(27.5 + 48), s(5.2), boreLayer, 16);

      addText(
        0,
        -s(22),
        `FORMMET HARDLINE TUBE BEADER — C-CHEEK PLATE ×2 (THROAT ${Math.round(throatH)} mm), CRANK (${Math.round(crankLen)} mm) & MOUNT TANG | GEARS M${m.gearMod ?? 1.5} PCD Ø${gearPitchDia}`,
        8
      );
      break;
    }

    case 'sheet-punch-crimper': {
      const throat = num(m, 'throat', 52);
      const bodyL = num(m, 'bodyL', 136);
      const bodyH = num(m, 'bodyH', 118);
      const leverLen = num(m, 'leverLen', 250);
      const pinDia = num(m, 'pivotPinDia', 10);
      const dieBore = num(m, 'dieBoreMm', 8.66);
      const gapLowY = 38;
      const gapHighY = 66;
      const throatBackX = bodyL - throat;
      // 1) Roper-Whitney Style Twin C-Frame Body Plate (Qty 2)
      addPoly(
        [
          [0, 0],
          [s(bodyL), 0],
          [s(bodyL), s(gapLowY)],
          [s(throatBackX), s(gapLowY)],
          [s(throatBackX), s(gapHighY)],
          [s(bodyL), s(gapHighY)],
          [s(bodyL), s(bodyH)],
          [0, s(bodyH)],
        ],
        outlineLayer
      );
      // Ram bore + cam pivot holes
      addCircleAt(s(bodyL - 18), s(bodyH - 22), s(pinDia * 0.5), boreLayer, 20);
      addCircleAt(s(bodyL - 44), s(bodyH - 36), s(pinDia * 0.5), boreLayer, 20);
      addCircleAt(s(bodyL - 18), s(19), s(dieBore * 0.5), boreLayer, 24);

      // 2) Compound Hand Lever Blank
      const lx = s(bodyL + 28);
      addPoly(
        [
          [lx, 0],
          [lx + s(leverLen), s(6)],
          [lx + s(leverLen), s(28)],
          [lx, s(36)],
        ],
        outlineLayer
      );
      addCircleAt(lx + s(18), s(18), s(pinDia * 0.5), boreLayer, 20);
      addCircleAt(lx + s(44), s(18), s(pinDia * 0.5), boreLayer, 20);

      // 3) Stepped Joggle Jaw Blank (34x24 mm)
      addRect(lx, s(56), s(34), s(24), outlineLayer);

      addText(
        0,
        -s(22),
        `FORMMET ROPER-WHITNEY SHEET PUNCH & FLANGE CRIMPER — C-CHEEK ×2 (REACH ${Math.round(throat)} mm), LEVER (${Math.round(leverLen)} mm) & DIE Ø${dieBore.toFixed(2)}`,
        8
      );
      break;
    }

    case 'matched-bending-seamers': {
      const jawW = num(m, 'jawWidth', 75);
      const narrowW = num(m, 'narrowJawW', 32);
      const jawD = num(m, 'jawDepth', 28);
      const handleL = num(m, 'handleLen', 145);
      const pinDia = num(m, 'pinDia', 6);
      const cheekT = num(m, 'cheekPlateT', 4);
      const toolCount = num(m, 'toolCount', 3);

      // 1) CNC-Plasma Compound Cheek Link Plate (Qty toolCount * 2 pairs)
      addPoly(
        [
          [0, 0],
          [s(54), s(4)],
          [s(62), s(26)],
          [s(54), s(48)],
          [0, s(52)],
        ],
        outlineLayer
      );
      addCircleAt(s(14), s(14), s(pinDia * 0.5), boreLayer, 18);
      addCircleAt(s(14), s(38), s(pinDia * 0.5), boreLayer, 18);
      addCircleAt(s(40), s(16), s(pinDia * 0.5), boreLayer, 18);
      addCircleAt(s(40), s(36), s(pinDia * 0.5), boreLayer, 18);

      // 2) Compact Compound Handle Arm Blank (Qty toolCount * 2)
      const hx = s(86);
      addPoly(
        [
          [hx, 0],
          [hx + s(handleL), s(3)],
          [hx + s(handleL), s(21)],
          [hx, s(26)],
        ],
        outlineLayer
      );
      addCircleAt(hx + s(12), s(13), s(pinDia * 0.5), boreLayer, 18);
      addCircleAt(hx + s(32), s(13), s(pinDia * 0.5), boreLayer, 18);

      // 3) Wide Jaw Carrier + Bolt-On Non-Marring Liner Blank
      const jx = hx;
      const jy = s(44);
      addRect(jx, jy, s(jawW), s(jawD + 24), outlineLayer);
      addCircleAt(jx + s(14), jy + s(12), s(2.2), boreLayer, 14);
      addCircleAt(jx + s(jawW - 14), jy + s(12), s(2.2), boreLayer, 14);

      if (toolCount > 1) {
        const nx = jx + s(jawW + 22);
        addRect(nx, jy, s(narrowW), s(jawD + 24), outlineLayer);
        addCircleAt(nx + s(narrowW * 0.5), jy + s(12), s(2.2), boreLayer, 14);
      }

      addText(
        0,
        -s(22),
        `FORMMET MATCHED COMPOUND HAND SEAMERS (${toolCount}X SET) — ${cheekT} MM PLASMA CHEEK LINKS, ${Math.round(handleL)} MM ARMS & ${Math.round(jawW)}/${Math.round(narrowW)} MM JAWS | PIN Ø${pinDia} H7`,
        8
      );
      break;
    }

    case 'panel-slappers-dollies': {
      const sLen = num(m, 'slapperLen', 285);
      const sW = num(m, 'slapperW', 46);
      const dL = num(m, 'dollyL', 87);
      const dW = num(m, 'dollyW', 68);
      const dH = num(m, 'dollyH', 46);
      const crownR = num(m, 'crownR', 110);

      // 1) Smooth Planishing Slapper Blade Blank (+ 3x Brass Handle Rivet Bores)
      addRect(0, 0, s(sLen), s(sW), outlineLayer);
      for (const rx of [28, 62, 96]) {
        addCircleAt(s(rx), s(sW * 0.5), s(2.5), boreLayer, 16);
      }

      // 2) Cross-Scored Shrinking Slapper Blade Blank
      const y2 = s(sW + 22);
      addRect(0, y2, s(sLen), s(Math.max(26, sW - 4)), outlineLayer);
      for (const rx of [28, 62, 96]) {
        addCircleAt(s(rx), y2 + s(Math.max(26, sW - 4) * 0.5), s(2.5), boreLayer, 16);
      }

      // 3) Contoured Heel, Low Toe & Curved Comma Dolly Silhouettes
      const dx = s(sLen + 30);
      addPoly(
        [
          [dx, 0],
          [dx + s(dL), 0],
          [dx + s(dL * 0.94), s(dH * 0.85)],
          [dx + s(dL * 0.5), s(dH)],
          [dx + s(dL * 0.08), s(dH * 0.82)],
        ],
        outlineLayer
      );
      addPoly(
        [
          [dx, y2],
          [dx + s(dL * 1.05), y2],
          [dx + s(dL * 1.05), y2 + s(dH * 0.36)],
          [dx, y2 + s(dH * 0.92)],
        ],
        outlineLayer
      );
      addPoly(
        [
          [dx + s(dL + 24), 0],
          [dx + s(dL * 2 + 24), s(dH * 0.14)],
          [dx + s(dL * 2 + 28), s(dH * 0.56)],
          [dx + s(dL * 1.6 + 24), s(dH * 0.68)],
          [dx + s(dL + 20), s(dH * 0.45)],
        ],
        outlineLayer
      );

      addText(
        0,
        -s(22),
        `FORMMET COACHBUILDING SLAPPERS & DOLLIES — ${Math.round(sLen)}×${Math.round(sW)} MM LEAF BLANKS + HEEL/TOE/COMMA DOLLIES (${Math.round(dL)}×${Math.round(dW)}×${Math.round(dH)} MM, CROWN R${Math.round(crownR)})`,
        8
      );
      break;
    }

    case 'cleco-edge-pliers': {
      const handleL = num(m, 'handleLen', 125);
      const throat = num(m, 'throatDepth', 28);
      const pinDia = num(m, 'pinDia', 6);
      const cheekT = num(m, 'cheekPlateT', 4);
      const forkSlot = num(m, 'forkSlotMm', 6.2);
      const toolCount = num(m, 'toolCount', 2);

      // 1) Twin CNC-Plasma Cheek Link Plate
      addPoly(
        [
          [0, 0],
          [s(48), s(4)],
          [s(56), s(24)],
          [s(48), s(44)],
          [0, s(48)],
        ],
        outlineLayer
      );
      addCircleAt(s(12), s(12), s(pinDia * 0.5), boreLayer, 18);
      addCircleAt(s(12), s(36), s(pinDia * 0.5), boreLayer, 18);
      addCircleAt(s(38), s(14), s(pinDia * 0.5), boreLayer, 18);
      addCircleAt(s(38), s(34), s(pinDia * 0.5), boreLayer, 18);

      // 2) Compound Handle Arm Blank
      const hx = s(76);
      addPoly(
        [
          [hx, 0],
          [hx + s(handleL), s(3)],
          [hx + s(handleL), s(19)],
          [hx, s(24)],
        ],
        outlineLayer
      );
      addCircleAt(hx + s(12), s(12), s(pinDia * 0.5), boreLayer, 18);
      addCircleAt(hx + s(30), s(12), s(pinDia * 0.5), boreLayer, 18);

      // 3) U-Fork Cleco Cradle Jaw Blank + Collar Slot
      const fx = hx;
      const fy = s(38);
      const forkW = s(28);
      const halfSlot = s(forkSlot * 0.5);
      addPoly(
        [
          [fx, fy],
          [fx + forkW, fy],
          [fx + forkW, fy + s(throat + 12)],
          [fx + forkW * 0.5 + halfSlot, fy + s(throat + 12)],
          [fx + forkW * 0.5 + halfSlot, fy + s(14)],
          [fx + forkW * 0.5 - halfSlot, fy + s(14)],
          [fx + forkW * 0.5 - halfSlot, fy + s(throat + 12)],
          [fx, fy + s(throat + 12)],
        ],
        outlineLayer
      );

      addText(
        0,
        -s(22),
        `FORMMET COMPOUND CLECO & EDGE-GRIP PLIERS (${toolCount}X SET) — ${cheekT} MM PLASMA CHEEKS, ${Math.round(handleL)} MM ARMS & ${forkSlot.toFixed(1)} MM U-FORK | PIN Ø${pinDia} H7`,
        8
      );
      break;
    }

    case 'fluting-shrinking-pliers': {
      const handleL = num(m, 'handleLen', 140);
      const pitch = num(m, 'flutePitch', 16);
      const throat = num(m, 'jawThroatMm', 22);
      const pinDia = num(m, 'pinDia', 6);
      const cheekT = num(m, 'cheekPlateT', 4);
      const toolCount = num(m, 'toolCount', 2);

      // 1) Twin CNC-Plasma Cheek Link Plate
      addPoly(
        [
          [0, 0],
          [s(52), s(4)],
          [s(60), s(25)],
          [s(52), s(46)],
          [0, s(50)],
        ],
        outlineLayer
      );
      addCircleAt(s(14), s(13), s(pinDia * 0.5), boreLayer, 18);
      addCircleAt(s(14), s(37), s(pinDia * 0.5), boreLayer, 18);
      addCircleAt(s(40), s(15), s(pinDia * 0.5), boreLayer, 18);
      addCircleAt(s(40), s(35), s(pinDia * 0.5), boreLayer, 18);

      // 2) Compound Handle Arm Blank
      const hx = s(80);
      addPoly(
        [
          [hx, 0],
          [hx + s(handleL), s(3)],
          [hx + s(handleL), s(20)],
          [hx, s(25)],
        ],
        outlineLayer
      );
      addCircleAt(hx + s(12), s(12.5), s(pinDia * 0.5), boreLayer, 18);
      addCircleAt(hx + s(32), s(12.5), s(pinDia * 0.5), boreLayer, 18);

      // 3) Twin-Post Anvil Carrier + Central Nose Blade Blank
      const jx = hx;
      const jy = s(40);
      addRect(jx, jy, s(pitch + 16), s(throat + 18), outlineLayer);
      addCircleAt(jx + s(8), jy + s(10), s(3.0), boreLayer, 16);
      addCircleAt(jx + s(8 + pitch), jy + s(10), s(3.0), boreLayer, 16);
      addRect(jx + s(pitch + 30), jy, s(12), s(throat + 18), outlineLayer);

      addText(
        0,
        -s(22),
        `FORMMET FLUTING & CURVED-FLANGE SHRINKING PLIERS (${toolCount}X SET) — ${cheekT} MM CHEEKS, PITCH ${Math.round(pitch)} MM & THROAT ${Math.round(throat)} MM | PIN Ø${pinDia} H7`,
        8
      );
      break;
    }

    case 'tube-saddle-protractor': {
      const bodyW = num(m, 'saddleBodyW', 84);
      const bodyH = num(m, 'saddleBodyLen', 82);
      const mouthW = num(m, 'saddleMouthW', 53);
      const vAng = num(m, 'vAngleDeg', 90);
      const halfV = (vAng * Math.PI) / 360;
      const vDepth = (mouthW * 0.5) / Math.tan(halfV);
      const dialDia = num(m, 'dialDia', 96);
      const scribeReach = num(m, 'scribeReach', 85);

      // 1) Self-Centering V-Saddle Cheek Plate (Qty 2)
      const cx = bodyW * 0.5;
      addPoly(
        [
          [0, 0],
          [s(cx - mouthW * 0.5), 0],
          [s(cx - 2), s(vDepth)],
          [s(cx + 2), s(vDepth)],
          [s(cx + mouthW * 0.5), 0],
          [s(bodyW), 0],
          [s(bodyW), s(bodyH)],
          [0, s(bodyH)],
        ],
        outlineLayer
      );
      // Centerline sighting slot + dial pivot bore
      addCircleAt(s(cx), s(bodyH - 20), s(5), boreLayer, 20);
      addRect(s(cx - 2), s(vDepth + 6), s(4), s(18), boreLayer);
      if (centerLayer) {
        const cl = new Line(new XYZ(s(cx), 0, 0), new XYZ(s(cx), s(bodyH), 0));
        cl.layer = centerLayer;
        doc.entities?.add(cl);
      }

      // 2) 360° Protractor Dial Ring Blank
      const dx = s(bodyW + 30 + dialDia * 0.5);
      const dy = s(dialDia * 0.5);
      addCircleAt(dx, dy, s(dialDia * 0.5), outlineLayer, 64);
      addCircleAt(dx, dy, s(5), boreLayer, 20);

      // 3) Sliding Centerline Scriber Arm
      const sx = dx + s(dialDia * 0.5 + 26);
      addRect(sx, 0, s(scribeReach + 35), s(15), outlineLayer);
      addRect(sx + s(12), s(5), s(scribeReach * 0.65), s(5), boreLayer);

      addText(
        0,
        -s(22),
        `FORMMET TUBE CENTERLINE SADDLE PROTRACTOR — ${vAng} DEG V-CHEEK ×2, Ø${Math.round(dialDia)} mm 360° DIAL & SCRIBER ARM`,
        8
      );
      break;
    }

    case 'connector-pin-tool': {
      const cavityCount = Math.max(2, Math.round(Number(m.cavityCount ?? 4)));
      const blockL = Math.max(110, num(m, 'blockL', cavityCount * 34 + 54));
      const blockW = num(m, 'blockW', 58);
      const reach = num(m, 'bladeReach', 22);
      const bladeW = num(m, 'bladeW', 2.0);
      const sleeveOd = num(m, 'sleeveOdMm', 3.47);
      const sleeveId = num(m, 'sleeveIdMm', 2.75);
      const leverLen = num(m, 'crimperLeverLen', 195);
      const indentClosure = num(m, 'indentClosureMm', 1.77);
      const fCrimpCondH = num(m, 'fCrimpCondH', 1.48);
      const fCrimpCondW = num(m, 'fCrimpCondW', 2.25);

      // 1) Delrin Multi-Cavity Connector Bench Block + Go/No-Go Crimp Slots & Pull Loop
      addRect(0, 0, s(blockL), s(blockW), outlineLayer);
      for (let i = 0; i < cavityCount; i++) {
        const px = 18 + i * 34;
        const pw = i % 2 === 0 ? 22 : 24;
        const ph = i % 2 === 0 ? 18 : 15;
        addRect(s(px), s((blockW - ph) * 0.5), s(pw), s(ph), boreLayer);
      }
      // Corner bench mounting bores + Pull-Test Anchor Loop
      addCircleAt(s(10), s(10), s(2.6), boreLayer, 16);
      addCircleAt(s(blockL - 10), s(blockW - 10), s(2.6), boreLayer, 16);
      addCircleAt(s(blockL - 14), s(12), s(4.0), boreLayer, 18); // Pull-test clevis bore

      // 2) 4-Indent Solid Crimper Frame Plate + 8-Pos Turret Disc + 4 Indenter Blanks
      const cy = s(blockW + 28);
      addPoly(
        [
          [0, cy],
          [s(leverLen), cy + s(6)],
          [s(leverLen + 28), cy + s(16)],
          [s(leverLen + 22), cy + s(38)],
          [s(leverLen * 0.72), cy + s(28)],
          [0, cy + s(18)],
        ],
        outlineLayer
      );
      addCircleAt(s(leverLen + 8), cy + s(22), s(9.5), boreLayer, 24); // Turret bore
      addCircleAt(s(leverLen + 48), cy + s(22), s(14), outlineLayer, 28); // 8-Pos Turret Disc
      addCircleAt(s(leverLen + 48), cy + s(22), s(indentClosure * 0.5), boreLayer, 16);

      // 3) Open-Barrel F-Crimp Progressive Jaw Blank + Stepped Wire Stripper Jaw
      const fx = s(leverLen + 78);
      addRect(fx, cy, s(38), s(28), outlineLayer); // D2 F-Crimp Die Blank
      addRect(fx + s(8), cy + s(10), s(fCrimpCondW), s(fCrimpCondH), boreLayer); // Cond B-crimp pocket
      addRect(fx + s(20), cy + s(9), s(3.3), s(2.85), boreLayer); // Seal O-crimp pocket
      // Stepped Wire Stripper Jaw Plate
      addRect(fx + s(50), cy, s(155), s(22), outlineLayer);
      addCircleAt(fx + s(64), cy + s(11), s(3.0), boreLayer, 18); // Pivot bore

      // 4) Spring-Steel Extraction Blades (DT Wedge Hook, DT Finger Probe, SS1.5, JPT Twin-Fork)
      const bx = s(blockL + 28);
      addRect(bx, 0, s(reach + 18), s(Math.max(4, bladeW * 2)), outlineLayer);
      addRect(bx, s(14), s(reach + 18), s(3.85), outlineLayer); // JPT / Superseal 2.8 twin-fork blank
      addRect(bx + s(reach), s(15.1), s(18), s(1.65), boreLayer); // Center fork tine notch

      // 5) Tip Organizer & Go/No-Go Crimp Height / Sleeve Gauge Plate
      const gx = bx;
      addRect(gx, s(30), s(112), s(32), outlineLayer);
      addCircleAt(gx + s(16), s(46), s(1.28), boreLayer, 20); // Sz 20
      addCircleAt(gx + s(38), s(46), s(sleeveOd * 0.5), boreLayer, 24); // Primary Sleeve OD
      addCircleAt(gx + s(60), s(46), s(2.26), boreLayer, 20); // Sz 12
      addCircleAt(gx + s(82), s(46), s(3.22), boreLayer, 20); // Sz 8
      addRect(gx + s(94), s(42), s(10), s(fCrimpCondH), boreLayer); // Go/No-Go Crimp H slot

      addText(
        0,
        -s(20),
        `FORMMET DEUTSCH & SUPERSEAL MASTER KIT — 4-INDENT (Ø${indentClosure}), F-CRIMP (${fCrimpCondH}×${fCrimpCondW}), STRIPPER, BENCH BLOCK & SLEEVE GAUGE (ID ${sleeveId}/OD ${sleeveOd})`,
        7.5
      );
      break;
    }

    case 'cardboard-cad-template': {
      const flat = num(m, 'flatMm', 200);
      const leg = num(m, 'cornerCutLegMm', Number((flat * (1 - (Math.SQRT2 - 1)) * 0.5).toFixed(1)));
      const scLen = num(m, 'scissorLen', 95);

      // 1) Outer Square Cardboard Blank (Reference)
      addRect(0, 0, s(flat), s(flat), centerLayer ?? boreLayer);

      // 2) Exact Regular Octagon Cut Profile
      addPoly(
        [
          [s(leg), 0],
          [s(flat - leg), 0],
          [s(flat), s(leg)],
          [s(flat), s(flat - leg)],
          [s(flat - leg), s(flat)],
          [s(leg), s(flat)],
          [0, s(flat - leg)],
          [0, s(leg)],
        ],
        outlineLayer
      );

      // 3) Center Sharpie Crosshair Bore + "(c) BOM" Stamp
      addCircleAt(s(flat * 0.5), s(flat * 0.5), s(5), boreLayer, 16);
      addText(s(flat * 0.34), s(flat * 0.56), '(c) BOM', 12);

      // 4) Scissor Blade Reference Blank beside the Cardboard
      const sx = s(flat + 35);
      addPoly(
        [
          [sx, 0],
          [sx + s(scLen), s(4)],
          [sx + s(scLen), s(10)],
          [sx, s(18)],
        ],
        outlineLayer
      );
      addCircleAt(sx + s(18), s(9), s(2.5), boreLayer, 16);

      addText(
        0,
        -s(20),
        `FORMMET CARDBOARD CAD TEMPLATE — ${flat} mm OCTAGON (45 DEG CORNER TRIM ${leg} mm) & ${scLen} mm SCISSOR BLANK`,
        8
      );
      break;
    }

    case 'lathe-ball-turner':
    default: {
      const maxBall = num(m, 'maxBall', 50);
      const pivotDia = num(m, 'pivotDia', 25);
      const baseW = s(115);
      const baseH = s(95);
      // Base Mounting Plate
      addRect(0, 0, baseW, baseH, outlineLayer);
      addCircleAt(baseW * 0.5, baseH * 0.5, s((pivotDia + 6) * 0.5), boreLayer);
      // Swing Arm Blank
      const ax = baseW + s(30);
      const armL = s(maxBall * 1.4 + 65);
      const armW = s(38);
      addRect(ax, 0, armL, armW, outlineLayer);
      addCircleAt(ax + s(20), armW * 0.5, s(pivotDia * 0.5), boreLayer);
      addRect(ax + s(42), armW * 0.3, armL - s(56), armW * 0.4, boreLayer);
      addText(0, -s(18), `FORMMET LATHE BALL TURNER BASE & SWING ARM (MAX BALL ${Math.round(maxBall)} mm)`, 6);
      break;
    }
  }
}
