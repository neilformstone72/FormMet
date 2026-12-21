import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type CheckGaugeType = 'radius-comb' | 'tube-comb' | 'sheet-comb';
export type CheckGaugePresetId =
  | 'radius-metric-chassis'
  | 'radius-metric-fab'
  | 'radius-imperial'
  | 'tube-chassis-mixed'
  | 'tube-metric-bar'
  | 'sheet-metric-mm'
  | 'sheet-us-msg';

export interface CheckGaugeSlotSpec {
  id: string;
  label: string;
  subLabel: string;
  nominalMm: number; // Radius (for radius-comb), OD (for tube-comb), Thickness (for sheet-comb)
  cutDimMm: number; // Adjusted dimension with clearance & kerf
  centerXMm: number; // Local comb plate X center
  slotWidthMm: number; // Occupied width along plate X
}

export interface ShopCheckGaugeInput {
  gaugeType: CheckGaugeType;
  presetId: CheckGaugePresetId;
  kerfCompMm: number; // Total kerf width in mm (0 for 1:1 paper/inkjet or laser nominal)
  clearanceMm: number; // Intentional slip/go clearance (0.00 mm exact, +0.05 mm slip check)
  plateHeightMm: number; // Spine/body height of comb gauge
  plateThickLabel: string; // Engraved text note
}

export interface ShopCheckGaugeResult {
  gaugeType: CheckGaugeType;
  title: string;
  subtitle: string;
  plateWidthMm: number;
  plateHeightMm: number;
  cornerRadiusMm: number;
  hangHoleXMm: number;
  hangHoleYMm: number;
  hangHoleDiaMm: number;
  slots: CheckGaugeSlotSpec[];
  equations: VerifiedEquationItem[];
}

interface PresetDef {
  id: CheckGaugePresetId;
  gaugeType: CheckGaugeType;
  title: string;
  subtitle: string;
  items: Array<{ label: string; subLabel: string; nominalMm: number }>;
}

export const CHECK_GAUGE_PRESETS: PresetDef[] = [
  {
    id: 'radius-metric-chassis',
    gaugeType: 'radius-comb',
    title: 'Metric Fillet & Corner Radius Comb (R2–R16 mm)',
    subtitle: 'Check external corner radii & internal tube/plate fillets',
    items: [
      { label: 'R2', subLabel: 'Ø4', nominalMm: 2 },
      { label: 'R3', subLabel: 'Ø6', nominalMm: 3 },
      { label: 'R4', subLabel: 'Ø8', nominalMm: 4 },
      { label: 'R5', subLabel: 'Ø10', nominalMm: 5 },
      { label: 'R6', subLabel: 'Ø12', nominalMm: 6 },
      { label: 'R8', subLabel: 'Ø16', nominalMm: 8 },
      { label: 'R10', subLabel: 'Ø20', nominalMm: 10 },
      { label: 'R12', subLabel: 'Ø24', nominalMm: 12 },
      { label: 'R16', subLabel: 'Ø32', nominalMm: 16 },
    ],
  },
  {
    id: 'radius-metric-fab',
    gaugeType: 'radius-comb',
    title: 'Large Fabrication Fillet Comb (R18–R35 mm)',
    subtitle: 'Check tube bender dies, rollcage gussets & press-brake bends',
    items: [
      { label: 'R18', subLabel: 'Ø36', nominalMm: 18 },
      { label: 'R20', subLabel: 'Ø40', nominalMm: 20 },
      { label: 'R22', subLabel: 'Ø44', nominalMm: 22 },
      { label: 'R25', subLabel: 'Ø50', nominalMm: 25 },
      { label: 'R28', subLabel: 'Ø56', nominalMm: 28 },
      { label: 'R30', subLabel: 'Ø60', nominalMm: 30 },
      { label: 'R35', subLabel: 'Ø70', nominalMm: 35 },
    ],
  },
  {
    id: 'radius-imperial',
    gaugeType: 'radius-comb',
    title: 'Imperial Radius Comb (1/8"–1")',
    subtitle: 'Check fractional corner radii & die sets',
    items: [
      { label: '1/8"', subLabel: '3.18', nominalMm: 3.175 },
      { label: '3/16"', subLabel: '4.76', nominalMm: 4.7625 },
      { label: '1/4"', subLabel: '6.35', nominalMm: 6.35 },
      { label: '5/16"', subLabel: '7.94', nominalMm: 7.9375 },
      { label: '3/8"', subLabel: '9.53', nominalMm: 9.525 },
      { label: '1/2"', subLabel: '12.7', nominalMm: 12.7 },
      { label: '5/8"', subLabel: '15.9', nominalMm: 15.875 },
      { label: '3/4"', subLabel: '19.1', nominalMm: 19.05 },
      { label: '1"', subLabel: '25.4', nominalMm: 25.4 },
    ],
  },
  {
    id: 'tube-chassis-mixed',
    gaugeType: 'tube-comb',
    title: 'Chassis & Exhaust Tube OD Comb (19.1–50.8 mm)',
    subtitle: 'Exact U-jaw throat clips straight over installed rollcage & exhaust tubes',
    items: [
      { label: '19.1', subLabel: '3/4"', nominalMm: 19.05 },
      { label: '22.2', subLabel: '7/8"', nominalMm: 22.225 },
      { label: '25.4', subLabel: '1"', nominalMm: 25.4 },
      { label: '31.8', subLabel: '1-1/4"', nominalMm: 31.75 },
      { label: '35.0', subLabel: '1-3/8"', nominalMm: 35.0 },
      { label: '38.1', subLabel: '1-1/2"', nominalMm: 38.1 },
      { label: '44.5', subLabel: '1-3/4"', nominalMm: 44.45 },
      { label: '50.8', subLabel: '2"', nominalMm: 50.8 },
    ],
  },
  {
    id: 'tube-metric-bar',
    gaugeType: 'tube-comb',
    title: 'Metric Round Bar & Pin OD Comb (6–30 mm)',
    subtitle: 'Instant bar/dowel/bolt-shank ID gauge without reaching for calipers',
    items: [
      { label: 'Ø6', subLabel: 'M6', nominalMm: 6.0 },
      { label: 'Ø8', subLabel: 'M8', nominalMm: 8.0 },
      { label: 'Ø10', subLabel: 'M10', nominalMm: 10.0 },
      { label: 'Ø12', subLabel: 'M12', nominalMm: 12.0 },
      { label: 'Ø14', subLabel: 'M14', nominalMm: 14.0 },
      { label: 'Ø16', subLabel: 'M16', nominalMm: 16.0 },
      { label: 'Ø18', subLabel: 'M18', nominalMm: 18.0 },
      { label: 'Ø20', subLabel: 'M20', nominalMm: 20.0 },
      { label: 'Ø22', subLabel: 'M22', nominalMm: 22.0 },
      { label: 'Ø25', subLabel: '1"', nominalMm: 25.0 },
      { label: 'Ø30', subLabel: 'Pin', nominalMm: 30.0 },
    ],
  },
  {
    id: 'sheet-metric-mm',
    gaugeType: 'sheet-comb',
    title: 'Metric Sheet & Plate Thickness Comb (0.8–8.0 mm)',
    subtitle: 'Chamfered go/no-go slots for sorting sheet & plate offcuts',
    items: [
      { label: '0.8', subLabel: '22ga', nominalMm: 0.8 },
      { label: '1.0', subLabel: '20ga', nominalMm: 1.0 },
      { label: '1.2', subLabel: '18ga', nominalMm: 1.2 },
      { label: '1.5', subLabel: '16ga', nominalMm: 1.5 },
      { label: '2.0', subLabel: '14ga', nominalMm: 2.0 },
      { label: '2.5', subLabel: '12ga', nominalMm: 2.5 },
      { label: '3.0', subLabel: '11ga', nominalMm: 3.0 },
      { label: '4.0', subLabel: 'Tab', nominalMm: 4.0 },
      { label: '5.0', subLabel: 'Bracket', nominalMm: 5.0 },
      { label: '6.0', subLabel: 'Plate', nominalMm: 6.0 },
      { label: '8.0', subLabel: 'Heavy', nominalMm: 8.0 },
    ],
  },
  {
    id: 'sheet-us-msg',
    gaugeType: 'sheet-comb',
    title: 'US Sheet Steel Gauge Comb (22ga – 1/4")',
    subtitle: 'Exact US Manufacturers Standard Gauge (MSG) sheet thickness slots',
    items: [
      { label: '22ga', subLabel: '0.76', nominalMm: 0.759 },
      { label: '20ga', subLabel: '0.91', nominalMm: 0.912 },
      { label: '18ga', subLabel: '1.21', nominalMm: 1.214 },
      { label: '16ga', subLabel: '1.52', nominalMm: 1.519 },
      { label: '14ga', subLabel: '1.90', nominalMm: 1.897 },
      { label: '12ga', subLabel: '2.66', nominalMm: 2.657 },
      { label: '11ga', subLabel: '3.04', nominalMm: 3.038 },
      { label: '10ga', subLabel: '3.42', nominalMm: 3.416 },
      { label: '3/16"', subLabel: '4.76', nominalMm: 4.763 },
      { label: '1/4"', subLabel: '6.35', nominalMm: 6.35 },
    ],
  },
];

export function createDefaultCheckGaugeInput(): ShopCheckGaugeInput {
  return {
    gaugeType: 'tube-comb',
    presetId: 'tube-chassis-mixed',
    kerfCompMm: 0,
    clearanceMm: 0.05,
    plateHeightMm: 68,
    plateThickLabel: '2.0 mm Laser Steel / 1:1 Print',
  };
}

export function calculateShopCheckGauge(
  input: ShopCheckGaugeInput,
  unit: UnitSystem = 'mm'
): ShopCheckGaugeResult {
  const preset =
    CHECK_GAUGE_PRESETS.find((p) => p.id === input.presetId) ??
    CHECK_GAUGE_PRESETS.find((p) => p.gaugeType === input.gaugeType) ??
    CHECK_GAUGE_PRESETS[0];

  const marginLeft = 22;
  const marginRight = 14;
  const gapBetween = preset.gaugeType === 'sheet-comb' ? 11 : preset.gaugeType === 'radius-comb' ? 10 : 12;

  let curX = marginLeft;
  const slots: CheckGaugeSlotSpec[] = [];

  for (const item of preset.items) {
    // For female cutouts (tube jaws, sheet slots), kerf widens the hole by +kerf, so CAD cut dimension shrinks by -kerf
    // For male convex/concave radius comb teeth, nominal radius defines the arc
    const nominalWithClr = item.nominalMm + (preset.gaugeType === 'radius-comb' ? 0 : input.clearanceMm);
    const cutDimMm = Math.max(0.3, nominalWithClr - input.kerfCompMm);
    const occupiedWidth =
      preset.gaugeType === 'radius-comb'
        ? Math.max(16, item.nominalMm * 2 + 4)
        : preset.gaugeType === 'tube-comb'
          ? Math.max(18, nominalWithClr)
          : Math.max(8, nominalWithClr);

    const centerXMm = curX + occupiedWidth / 2;
    slots.push({
      id: `${preset.id}-${item.label}`,
      label: item.label,
      subLabel: item.subLabel,
      nominalMm: Number(item.nominalMm.toFixed(3)),
      cutDimMm: Number(cutDimMm.toFixed(3)),
      centerXMm: Number(centerXMm.toFixed(2)),
      slotWidthMm: Number(occupiedWidth.toFixed(2)),
    });
    curX += occupiedWidth + gapBetween;
  }

  const plateWidthMm = Number((curX - gapBetween + marginRight).toFixed(1));
  const minRequiredH =
    preset.gaugeType === 'tube-comb'
      ? Math.max(...slots.map((s) => s.cutDimMm)) * 0.72 + 26
      : preset.gaugeType === 'radius-comb'
        ? Math.max(...slots.map((s) => s.nominalMm)) + 34
        : 52;
  const plateHeightMm = Number(Math.max(input.plateHeightMm, minRequiredH).toFixed(1));

  const fmtL = (mm: number) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(3)} in` : `${mm.toFixed(2)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'cg-kerf-slot',
      name: 'Female Slot / Tube-Jaw Kerf Compensation',
      formula: 'W_CAD = D_nominal + C_slip − W_kerf  ;  R_jaw = W_CAD / 2',
      substitution: `Clearance C_slip=${input.clearanceMm.toFixed(2)} mm, Kerf=${input.kerfCompMm.toFixed(2)} mm`,
      resultDisplay: `${slots.length} calibrated check stations across ${fmtL(plateWidthMm)} × ${fmtL(plateHeightMm)} plate`,
      standard: '1:1 CAD True-Scale Metrology',
      classification: 'analytical',
    },
    {
      id: 'cg-print-cal',
      name: '1:1 Paper Printout Verification Bar',
      formula: 'Scale_true = L_measured / 50.00 mm = 1.000 ± 0.003',
      substitution: `Embedded 50.00 mm calibration rule on printable sheet`,
      resultDisplay: `Print at 100% / Actual Size before gluing to sheet or cutting`,
      standard: 'DIN / ISO Workshop Template Transfer',
      classification: 'standard',
    },
  ];

  return {
    gaugeType: preset.gaugeType,
    title: preset.title,
    subtitle: preset.subtitle,
    plateWidthMm,
    plateHeightMm,
    cornerRadiusMm: 5,
    hangHoleXMm: 11,
    hangHoleYMm: Number((plateHeightMm / 2).toFixed(2)),
    hangHoleDiaMm: 6.5,
    slots,
    equations,
  };
}

export function buildCheckGaugeDxf(res: ShopCheckGaugeResult): string {
  let dxf =
    `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n` +
    `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n3\n` +
    `0\nLAYER\n2\nOUTLINE\n70\n0\n62\n7\n6\nCONTINUOUS\n` +
    `0\nLAYER\n2\nCUTOUTS\n70\n0\n62\n1\n6\nCONTINUOUS\n` +
    `0\nLAYER\n2\nENGRAVE\n70\n0\n62\n3\n6\nCONTINUOUS\n` +
    `0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n`;

  const line = (x1: number, y1: number, x2: number, y2: number, layer: string) => {
    dxf += `0\nLINE\n8\n${layer}\n10\n${x1.toFixed(3)}\n20\n${y1.toFixed(3)}\n30\n0.0\n11\n${x2.toFixed(3)}\n21\n${y2.toFixed(3)}\n31\n0.0\n`;
  };
  const arc = (cx: number, cy: number, r: number, a1: number, a2: number, layer: string) => {
    dxf += `0\nARC\n8\n${layer}\n10\n${cx.toFixed(3)}\n20\n${cy.toFixed(3)}\n30\n0.0\n40\n${r.toFixed(3)}\n50\n${a1.toFixed(3)}\n51\n${a2.toFixed(3)}\n`;
  };
  const circle = (cx: number, cy: number, r: number, layer: string) => {
    dxf += `0\nCIRCLE\n8\n${layer}\n10\n${cx.toFixed(3)}\n20\n${cy.toFixed(3)}\n30\n0.0\n40\n${r.toFixed(3)}\n`;
  };
  const text = (x: number, y: number, h: number, txt: string, layer = 'ENGRAVE') => {
    dxf += `0\nTEXT\n8\n${layer}\n10\n${x.toFixed(3)}\n20\n${y.toFixed(3)}\n30\n0.0\n40\n${h.toFixed(2)}\n1\n${txt}\n`;
  };

  const W = res.plateWidthMm;
  const H = res.plateHeightMm;

  // Hang hole
  circle(res.hangHoleXMm, res.hangHoleYMm, res.hangHoleDiaMm / 2, 'CUTOUTS');

  // Spine outline: Left, Top, Right; Bottom carries the comb features
  line(0, 0, 0, H, 'OUTLINE');
  line(0, H, W, H, 'OUTLINE');
  line(W, H, W, 0, 'OUTLINE');

  if (res.gaugeType === 'sheet-comb') {
    const slotDepth = 22;
    const chamfer = 1.8;
    let prevX = 0;
    for (const s of res.slots) {
      const half = s.cutDimMm / 2;
      const xL = s.centerXMm - half;
      const xR = s.centerXMm + half;
      line(prevX, 0, xL - chamfer, 0, 'OUTLINE');
      line(xL - chamfer, 0, xL, chamfer * 1.4, 'OUTLINE');
      line(xL, chamfer * 1.4, xL, slotDepth - half, 'OUTLINE');
      arc(s.centerXMm, slotDepth - half, half, 0, 180, 'OUTLINE');
      line(xR, slotDepth - half, xR, chamfer * 1.4, 'OUTLINE');
      line(xR, chamfer * 1.4, xR + chamfer, 0, 'OUTLINE');
      text(s.centerXMm - 3.5, slotDepth + 6, 3.2, s.label);
      prevX = xR + chamfer;
    }
    line(prevX, 0, W, 0, 'OUTLINE');
  } else if (res.gaugeType === 'tube-comb') {
    let prevX = 0;
    for (const s of res.slots) {
      const r = s.cutDimMm / 2;
      const throatY = r * 1.1 + 3; // straight lead-in past center so jaw holds concentricity
      const xL = s.centerXMm - r;
      const xR = s.centerXMm + r;
      line(prevX, 0, xL, 0, 'OUTLINE');
      line(xL, 0, xL, throatY - r, 'OUTLINE');
      arc(s.centerXMm, throatY - r, r, 0, 180, 'OUTLINE');
      line(xR, throatY - r, xR, 0, 'OUTLINE');
      text(s.centerXMm - 5, throatY + 4.5, 3.4, s.label);
      prevX = xR;
    }
    line(prevX, 0, W, 0, 'OUTLINE');
  } else {
    // Radius comb: stepped convex teeth along bottom + concave pockets along top-shifted shelf?
    // Cleanest comb: alternating convex external gauge tabs projecting below y=0 with exact arc radius R
    let prevX = 0;
    for (const s of res.slots) {
      const r = s.nominalMm;
      const xL = s.centerXMm - r;
      const xR = s.centerXMm + r;
      line(prevX, 0, xL, 0, 'OUTLINE');
      arc(s.centerXMm, 0, r, 180, 360, 'OUTLINE');
      text(s.centerXMm - 3.5, 8, 3.4, s.label);
      prevX = xR;
    }
    line(prevX, 0, W, 0, 'OUTLINE');
  }

  text(20, H - 9, 4.0, `FormMetal 1:1 - ${res.title}`);
  dxf += `0\nENDSEC\n0\nEOF\n`;
  return dxf;
}

export function buildCheckGaugeSvgMarkup(res: ShopCheckGaugeResult, forPrint = false): string {
  const W = res.plateWidthMm;
  const H = res.plateHeightMm;
  // Build clean bottom edge path (SVG Y+ is down, so plate spine is top y=0..H, comb along y=H)
  let d = `M 0 5 A 5 5 0 0 1 5 0 L ${W - 5} 0 A 5 5 0 0 1 ${W} 5 L ${W} ${H} `;

  const reversedSlots = [...res.slots].reverse();
  if (res.gaugeType === 'sheet-comb') {
    const slotDepth = 22;
    const ch = 1.8;
    for (const s of reversedSlots) {
      const half = s.cutDimMm / 2;
      const xR = s.centerXMm + half;
      const xL = s.centerXMm - half;
      const yArcCenter = H - (slotDepth - half);
      d += `L ${(xR + ch).toFixed(2)} ${H} L ${xR.toFixed(2)} ${(H - ch * 1.4).toFixed(2)} L ${xR.toFixed(2)} ${yArcCenter.toFixed(2)} `;
      d += `A ${half.toFixed(2)} ${half.toFixed(2)} 0 0 0 ${xL.toFixed(2)} ${yArcCenter.toFixed(2)} `;
      d += `L ${xL.toFixed(2)} ${(H - ch * 1.4).toFixed(2)} L ${(xL - ch).toFixed(2)} ${H} `;
    }
  } else if (res.gaugeType === 'tube-comb') {
    for (const s of reversedSlots) {
      const r = s.cutDimMm / 2;
      const throatY = H - (r * 0.25 + 2);
      const centerArcY = throatY - r;
      const xR = s.centerXMm + r;
      const xL = s.centerXMm - r;
      d += `L ${xR.toFixed(2)} ${H} L ${xR.toFixed(2)} ${centerArcY.toFixed(2)} `;
      d += `A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 0 ${xL.toFixed(2)} ${centerArcY.toFixed(2)} `;
      d += `L ${xL.toFixed(2)} ${H} `;
    }
  } else {
    // Radius comb: downward convex arc tabs below H, wait — keep viewBox padded!
    for (const s of reversedSlots) {
      const r = s.nominalMm;
      const xR = s.centerXMm + r;
      const xL = s.centerXMm - r;
      d += `L ${xR.toFixed(2)} ${H} A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${xL.toFixed(2)} ${H} `;
    }
  }
  d += `L 0 ${H} Z`;

  const extraBottom =
    res.gaugeType === 'radius-comb'
      ? Math.max(...res.slots.map((s) => s.nominalMm)) + 6
      : 6;

  const labelsSvg = res.slots
    .map((s) => {
      const labelY =
        res.gaugeType === 'sheet-comb'
          ? H - 28
          : res.gaugeType === 'tube-comb'
            ? H - s.cutDimMm * 0.68 - 6
            : H - 6;
      return `
        <text x="${s.centerXMm.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" font-size="3.8" font-family="monospace" font-weight="700" fill="#0f172a">${s.label}</text>
        <text x="${s.centerXMm.toFixed(1)}" y="${(labelY + 4.2).toFixed(1)}" text-anchor="middle" font-size="2.7" font-family="monospace" fill="#475569">${s.subLabel}</text>
      `;
    })
    .join('');

  const vbH = H + extraBottom + 8;
  const widthAttr = forPrint ? `${(W + 10).toFixed(2)}mm` : '100%';
  const heightAttr = forPrint ? `${vbH.toFixed(2)}mm` : 'auto';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-5 -4 ${W + 10} ${vbH}" width="${widthAttr}" height="${heightAttr}" style="display:block;max-width:100%;">
    <path d="${d}" fill="${forPrint ? '#f8fafc' : '#e2e8f0'}" stroke="#0f172a" stroke-width="0.6" />
    <circle cx="${res.hangHoleXMm}" cy="${res.hangHoleYMm}" r="${res.hangHoleDiaMm / 2}" fill="#ffffff" stroke="#0f172a" stroke-width="0.55" />
    <text x="20" y="9.5" font-size="4.4" font-family="sans-serif" font-weight="700" fill="#0f172a">${res.title}</text>
    <text x="20" y="14.5" font-size="3.0" font-family="monospace" fill="#475569">KERF COMP: ${res.slots[0] ? (res.slots[0].nominalMm - res.slots[0].cutDimMm).toFixed(2) : '0.00'} mm net · VERIFY 50.0 mm BAR BEFORE CUTTING</text>
    ${labelsSvg}
  </svg>`;
}

export function buildCheckGaugePrintHtml(res: ShopCheckGaugeResult): string {
  const svgMarkup = buildCheckGaugeSvgMarkup(res, true);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>1:1 Printable Check Gauge — ${res.title}</title>
  <style>
    @page { size: landscape; margin: 10mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 0; padding: 8mm; }
    h1 { font-size: 14pt; margin: 0 0 2mm 0; }
    p { font-size: 9pt; color: #475569; margin: 0 0 5mm 0; }
    .cal-bar { width: 50mm; height: 5mm; border: 0.4mm solid #0f172a; background: repeating-linear-gradient(90deg, #0f172a 0 10mm, #fff 10mm 20mm); margin-bottom: 2mm; }
    .cal-label { font-family: monospace; font-size: 8.5pt; font-weight: 700; margin-bottom: 6mm; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom:4mm;padding:3mm;background:#eff6ff;border:1px solid #bfdbfe;font-size:9pt;">
    <strong>Print Tip:</strong> Set browser Print Scale to <strong>100% / Actual Size</strong> (never "Fit to Page"), then measure the 50.00 mm calibration bar below with calipers before gluing onto sheet steel or acrylic.
    <button onclick="window.print()" style="margin-left:10px;padding:3px 10px;cursor:pointer;">Print 1:1</button>
  </div>
  <h1>${res.title}</h1>
  <p>${res.subtitle} · Plate size: ${res.plateWidthMm.toFixed(1)} mm × ${res.plateHeightMm.toFixed(1)} mm</p>
  <div class="cal-bar"></div>
  <div class="cal-label">▲ 50.00 mm EXACT SCALE VERIFICATION BAR (MEASURE WITH CALIPERS)</div>
  ${svgMarkup}
</body>
</html>`;
}
