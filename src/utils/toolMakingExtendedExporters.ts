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
  const bomLines = result.bom
    .map(
      (b, idx) =>
        `<text x="455" y="${105 + idx * 54}" font-family="monospace" font-size="11" fill="#0f172a" font-weight="bold">${b.itemNo}. ${esc(b.partName)} (Qty ${b.qty})</text>
         <text x="468" y="${120 + idx * 54}" font-family="monospace" font-size="10" fill="#475569">${esc(b.material)} | Stock: ${esc(b.rawStockSize)}</text>
         <text x="468" y="${133 + idx * 54}" font-family="monospace" font-size="10" fill="#2563eb">Finish: ${esc(b.finishedSize)} | ${esc(b.toleranceSpec)}</text>`
    )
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
  addPoly: (pts: Array<[number, number]>, layer: Layer) => void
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
      cl.layer = boreLayer;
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
