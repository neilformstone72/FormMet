import { UnitSystem } from '../types/engineering';
import { VerifiedEquationItem } from './equationsCatalog';

export type TaperInputMode = 'diameters' | 'ratio';
export type TaperPresetId =
  | 'mt1'
  | 'mt2'
  | 'mt3'
  | 'mt4'
  | 'iso-7-24'
  | 'auto-1-10'
  | 'ford-1-8'
  | 'hd-1-6'
  | 'npt-1-16'
  | 'custom';

export interface TaperPresetSpec {
  id: TaperPresetId;
  label: string;
  category: 'Machine Spindle' | 'Automotive / Steering' | 'Pipe Thread' | 'Custom';
  standard: string;
  ratioK: number; // Exact taper ratio 1:K (e.g. 10 means 1:10, 8 means 1.5"/ft = 1:8)
  defaultLargeDiaMm: number;
  defaultTaperLengthMm: number;
  defaultTotalLengthMm: number;
  shopNote: string;
}

/**
 * Published standard taper ratios (ISO 296 / DIN 228 Morse, ISO 7:24, DIN 71783 1:10,
 * SAE/Ford 1.5"/ft = 1:8, Heavy-Duty 2.0"/ft = 1:6, ASME B1.20.1 / BSPT 1:16).
 */
export const TAPER_PRESETS: TaperPresetSpec[] = [
  {
    id: 'mt1',
    label: 'MT1 Morse Taper',
    category: 'Machine Spindle',
    standard: 'ISO 296 / DIN 228 (1:20.047 · 0.59858"/ft)',
    ratioK: 20.047,
    defaultLargeDiaMm: 12.065,
    defaultTaperLengthMm: 53.5,
    defaultTotalLengthMm: 85.0,
    shopNote: 'Small tailstock/mini-lathe spindles & drill chuck arbors. Self-holding friction taper.',
  },
  {
    id: 'mt2',
    label: 'MT2 Morse Taper',
    category: 'Machine Spindle',
    standard: 'ISO 296 / DIN 228 (1:20.020 · 0.59941"/ft)',
    ratioK: 20.02,
    defaultLargeDiaMm: 17.78,
    defaultTaperLengthMm: 64.0,
    defaultTotalLengthMm: 105.0,
    shopNote: 'Most common bench-lathe tailstock & Harrison/Colchester dead-center taper.',
  },
  {
    id: 'mt3',
    label: 'MT3 Morse Taper',
    category: 'Machine Spindle',
    standard: 'ISO 296 / DIN 228 (1:19.922 · 0.60235"/ft)',
    ratioK: 19.922,
    defaultLargeDiaMm: 23.825,
    defaultTaperLengthMm: 81.0,
    defaultTotalLengthMm: 130.0,
    shopNote: 'Mid-size lathe headstock/tailstock (e.g., Harrison M300 tailstock / Myford spindle).',
  },
  {
    id: 'mt4',
    label: 'MT4 Morse Taper',
    category: 'Machine Spindle',
    standard: 'ISO 296 / DIN 228 (1:19.254 · 0.62326"/ft)',
    ratioK: 19.254,
    defaultLargeDiaMm: 31.267,
    defaultTaperLengthMm: 102.5,
    defaultTotalLengthMm: 165.0,
    shopNote: 'Heavy engine-lathe spindle & radial drill arbors.',
  },
  {
    id: 'iso-7-24',
    label: 'ISO 7:24 Steep Milling',
    category: 'Machine Spindle',
    standard: 'ISO 297 / DIN 2080 (7:24 = 1:3.4286 · 3.500"/ft)',
    ratioK: 24 / 7,
    defaultLargeDiaMm: 31.75,
    defaultTaperLengthMm: 47.6,
    defaultTotalLengthMm: 95.0,
    shopNote: 'Non-sticking steep spindle taper (ISO 30/40/50, NMTB). Always turn with compound slide—too steep for tailstock offset.',
  },
  {
    id: 'auto-1-10',
    label: '1:10 Euro / DIN Tie-Rod & Ball Joint',
    category: 'Automotive / Steering',
    standard: 'DIN 71783 / ISO (1:10 · 1.200"/ft · 5.725° incl.)',
    ratioK: 10.0,
    defaultLargeDiaMm: 14.5,
    defaultTaperLengthMm: 20.0,
    defaultTotalLengthMm: 65.0,
    shopNote: 'Standard European steering & upright taper (Ford Escort Mk1/Mk2 metric, BMW, Porsche, VW, rally rod-end conversion sleeves).',
  },
  {
    id: 'ford-1-8',
    label: '1.5"/ft (1:8) Ford / Motorsport Tie-Rod',
    category: 'Automotive / Steering',
    standard: 'SAE / Ford 7° Taper (1:8 · 1.500"/ft · 7.153° incl.)',
    ratioK: 8.0,
    defaultLargeDiaMm: 15.88,
    defaultTaperLengthMm: 22.0,
    defaultTotalLengthMm: 70.0,
    shopNote: 'Classic Ford / Cortina / Escort imperial & US motorsport 7° steering arm / ball-joint pin taper.',
  },
  {
    id: 'hd-1-6',
    label: '2.0"/ft (1:6) Heavy-Duty Ball Joint',
    category: 'Automotive / Steering',
    standard: 'SAE Heavy-Duty (1:6 · 2.000"/ft · 9.527° incl.)',
    ratioK: 6.0,
    defaultLargeDiaMm: 19.05,
    defaultTaperLengthMm: 25.0,
    defaultTotalLengthMm: 75.0,
    shopNote: 'Heavy-duty / competition lower ball-joint pins & upright inserts. Use compound slide rather than tailstock offset.',
  },
  {
    id: 'npt-1-16',
    label: 'NPT / BSPT Pipe Taper (1:16)',
    category: 'Pipe Thread',
    standard: 'ASME B1.20.1 / ISO 7-1 (1:16 · 0.750"/ft · 3.580° incl.)',
    ratioK: 16.0,
    defaultLargeDiaMm: 21.34,
    defaultTaperLengthMm: 18.0,
    defaultTotalLengthMm: 60.0,
    shopNote: 'Standard 1:16 oil/coolant/fuel port pipe-thread taper blank before single-point threading or tapping.',
  },
];

export interface TaperTurningInput {
  presetId: TaperPresetId;
  inputMode: TaperInputMode;
  largeDiaMm: number; // D
  smallDiaMm: number; // d (used in 'diameters' mode)
  taperRatioK: number; // 1:K (used in 'ratio' mode)
  taperLengthMm: number; // L (axial length of tapered section)
  totalWorkpieceLengthMm: number; // L_total between lathe centers (for tailstock setover)
  dialCheckTravelMm: number; // Bed travel for dial-indicator verification (e.g. 25 mm or 25.4 mm)
  sineBarLengthMm: number; // Standard sine bar center distance (100 mm or 127 mm = 5")
}

export interface TaperTurningResult {
  valid: boolean;
  largeDiaMm: number;
  smallDiaMm: number;
  taperLengthMm: number;
  totalWorkpieceLengthMm: number;
  taperPerUnit: number; // T = (D - d) / L
  taperRatioK: number; // K = 1 / T (written 1:K)
  taperPerFootIn: number; // TPF = 12 * T (inches per 12 inches)
  halfAngleDeg: number; // alpha = atan((D - d)/(2*L)) — compound slide angle from spindle axis
  includedAngleDeg: number; // 2 * alpha
  compoundFromCrossSlideDeg: number; // 90 - alpha (for lathes indexed from cross-slide face)
  tailstockSetoverExactMm: number; // L_total * sin(alpha)
  tailstockSetoverApproxMm: number; // L_total * (D - d) / (2 * L)
  dialRunoutOverCheckMm: number; // L_check * tan(alpha) (radial drop over dial check travel)
  sineBarStackHalfMm: number; // L_sine * sin(alpha)
  sineBarStackFullMm: number; // L_sine * sin(2*alpha)
  recommendedMethod: 'tailstock-or-compound' | 'compound-slide-only';
  recommendedMethodTitle: string;
  warnings: string[];
  equations: VerifiedEquationItem[];
}

export function createDefaultTaperTurningInput(): TaperTurningInput {
  const preset = TAPER_PRESETS.find((p) => p.id === 'auto-1-10')!;
  const smallDiaMm = Number(
    (preset.defaultLargeDiaMm - preset.defaultTaperLengthMm / preset.ratioK).toFixed(2)
  );
  return {
    presetId: 'auto-1-10',
    inputMode: 'ratio',
    largeDiaMm: preset.defaultLargeDiaMm,
    smallDiaMm,
    taperRatioK: preset.ratioK,
    taperLengthMm: preset.defaultTaperLengthMm,
    totalWorkpieceLengthMm: preset.defaultTotalLengthMm,
    dialCheckTravelMm: 25.0,
    sineBarLengthMm: 100.0,
  };
}

export function applyTaperPreset(
  prev: TaperTurningInput,
  presetId: TaperPresetId
): TaperTurningInput {
  const p = TAPER_PRESETS.find((x) => x.id === presetId);
  if (!p) return { ...prev, presetId: 'custom' };
  const smallDiaMm = Number(
    Math.max(1, p.defaultLargeDiaMm - p.defaultTaperLengthMm / p.ratioK).toFixed(3)
  );
  return {
    ...prev,
    presetId,
    inputMode: 'ratio',
    largeDiaMm: p.defaultLargeDiaMm,
    smallDiaMm,
    taperRatioK: p.ratioK,
    taperLengthMm: p.defaultTaperLengthMm,
    totalWorkpieceLengthMm: p.defaultTotalLengthMm,
  };
}

export function calculateTaperTurning(
  input: TaperTurningInput,
  unit: UnitSystem = 'mm'
): TaperTurningResult {
  const warnings: string[] = [];
  const L = Math.max(1.0, input.taperLengthMm);
  const Ltotal = Math.max(L, input.totalWorkpieceLengthMm);
  const D = Math.max(2.0, input.largeDiaMm);

  let d: number;
  if (input.inputMode === 'ratio') {
    const K = Math.max(0.5, input.taperRatioK);
    d = D - L / K;
  } else {
    d = input.smallDiaMm;
  }

  let valid = true;
  if (d <= 0) {
    valid = false;
    warnings.push(
      `TAPER CONVERGES TO A SHARP POINT: Small diameter drops to ${d.toFixed(2)} mm over ${L.toFixed(1)} mm length. Increase Large Ø or shorten taper length.`
    );
    d = Math.max(0.1, d);
  }
  if (d >= D) {
    valid = false;
    warnings.push(
      `LARGE Ø MUST EXCEED SMALL Ø: Currently D (${D.toFixed(2)} mm) ≤ d (${d.toFixed(2)} mm).`
    );
  }

  const deltaD = Math.max(0.0001, D - d);
  const taperPerUnit = deltaD / L;
  const taperRatioK = L / deltaD;
  const taperPerFootIn = 12 * taperPerUnit;

  // Exact trigonometry
  const halfAngleRad = Math.atan(deltaD / (2 * L));
  const halfAngleDeg = (halfAngleRad * 180) / Math.PI;
  const includedAngleDeg = 2 * halfAngleDeg;
  const compoundFromCrossSlideDeg = 90 - halfAngleDeg;

  // Exact tailstock setover: S = L_total * sin(alpha)
  const tailstockSetoverExactMm = Ltotal * Math.sin(halfAngleRad);
  const tailstockSetoverApproxMm = (Ltotal * deltaD) / (2 * L);

  const checkTravel = Math.max(1, input.dialCheckTravelMm);
  const dialRunoutOverCheckMm = checkTravel * Math.tan(halfAngleRad);

  const sineLen = Math.max(25, input.sineBarLengthMm);
  const sineBarStackHalfMm = sineLen * Math.sin(halfAngleRad);
  const sineBarStackFullMm =
    includedAngleDeg < 89 ? sineLen * Math.sin(2 * halfAngleRad) : sineLen;

  const isSteep = halfAngleDeg > 3.5 || tailstockSetoverExactMm > Ltotal / 24;
  const recommendedMethod: TaperTurningResult['recommendedMethod'] = isSteep
    ? 'compound-slide-only'
    : 'tailstock-or-compound';
  const recommendedMethodTitle = isSteep
    ? 'Compound Top-Slide (Too Steep for Tailstock Setover)'
    : 'Compound Top-Slide OR Tailstock Setover Between Centers';

  if (isSteep) {
    warnings.push(
      `STEEP TAPER (α = ${halfAngleDeg.toFixed(2)}° > 3.5°): Offsetting a standard 60° dead center distorts the center-drill contact and causes chatter/runout. Turn this taper using the Compound Top-Slide (or a ball-nose center if between centers is unavoidable).`
    );
  }
  if (input.totalWorkpieceLengthMm < L) {
    warnings.push(
      `TOTAL WORKPIECE LENGTH CLAMPED TO TAPER LENGTH (${L.toFixed(1)} mm): Workpiece length between centers cannot be shorter than the tapered section.`
    );
  }

  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;

  const equations: VerifiedEquationItem[] = [
    {
      id: 'taper-half-angle',
      name: 'Compound Top-Slide Half-Angle (Exact)',
      formula: 'α = arctan((D − d) / (2 · L))  ;  2α = Included Angle',
      substitution: `D=${fmtL(D)}, d=${fmtL(d)}, L=${fmtL(L, 1)}`,
      resultDisplay: `Set compound slide to α = ${halfAngleDeg.toFixed(3)}° from spindle axis (or ${compoundFromCrossSlideDeg.toFixed(2)}° from cross-slide face)`,
      standard: 'Exact Right-Triangle Trigonometry',
      classification: 'analytical',
    },
    {
      id: 'taper-ratio-tpf',
      name: 'Taper Ratio (1:K) & Taper Per Foot (TPF)',
      formula: 'T = (D − d) / L  ;  K = 1 / T  ;  TPF = 12 · T',
      substitution: `ΔD=${fmtL(deltaD)}, L=${fmtL(L, 1)}`,
      resultDisplay: `1:${taperRatioK.toFixed(3)}  (${taperPerFootIn.toFixed(4)}"/ft · ${(taperPerUnit * 1000).toFixed(2)} mm/m)`,
      standard: 'ISO 1119 / ASME Taper Notation',
      classification: 'analytical',
    },
    {
      id: 'taper-tailstock-setover',
      name: 'Exact Tailstock Setover Between Centers',
      formula: 'S_exact = L_total · sin(α)  [vs small-angle approx L_total·(D−d)/(2L)]',
      substitution: `L_total=${fmtL(Ltotal, 1)}, α=${halfAngleDeg.toFixed(3)}°`,
      resultDisplay: `Offset tailstock ${fmtL(tailstockSetoverExactMm, 3)} toward operator (approx ${fmtL(tailstockSetoverApproxMm, 3)})`,
      standard: 'Exact Hypotenuse Tailstock Offset',
      classification: 'analytical',
    },
    {
      id: 'taper-dial-verify',
      name: 'Dial-Indicator & Sine-Bar Verification',
      formula: 'Δr = L_check · tan(α)  ;  H_sine = L_sine · sin(α)',
      substitution: `L_check=${fmtL(checkTravel, 1)}, L_sine=${fmtL(sineLen, 0)}`,
      resultDisplay: `Dial drop Δr = ${fmtL(dialRunoutOverCheckMm, 3)} over ${fmtL(checkTravel, 1)} · Sine stack ${fmtL(sineBarStackHalfMm, 3)}`,
      standard: 'Metrology & Inspection Gauge Geometry',
      classification: 'analytical',
    },
  ];

  return {
    valid,
    largeDiaMm: Number(D.toFixed(3)),
    smallDiaMm: Number(d.toFixed(3)),
    taperLengthMm: Number(L.toFixed(2)),
    totalWorkpieceLengthMm: Number(Ltotal.toFixed(2)),
    taperPerUnit,
    taperRatioK: Number(taperRatioK.toFixed(3)),
    taperPerFootIn: Number(taperPerFootIn.toFixed(4)),
    halfAngleDeg: Number(halfAngleDeg.toFixed(3)),
    includedAngleDeg: Number(includedAngleDeg.toFixed(3)),
    compoundFromCrossSlideDeg: Number(compoundFromCrossSlideDeg.toFixed(3)),
    tailstockSetoverExactMm: Number(tailstockSetoverExactMm.toFixed(3)),
    tailstockSetoverApproxMm: Number(tailstockSetoverApproxMm.toFixed(3)),
    dialRunoutOverCheckMm: Number(dialRunoutOverCheckMm.toFixed(3)),
    sineBarStackHalfMm: Number(sineBarStackHalfMm.toFixed(3)),
    sineBarStackFullMm: Number(sineBarStackFullMm.toFixed(3)),
    recommendedMethod,
    recommendedMethodTitle,
    warnings,
    equations,
  };
}

export function buildTaperSetupSheetHtml(
  input: TaperTurningInput,
  res: TaperTurningResult,
  unit: UnitSystem
): string {
  const fmtL = (mm: number, dec = 2) =>
    unit === 'in' ? `${(mm / 25.4).toFixed(dec + 1)} in` : `${mm.toFixed(dec)} mm`;
  const preset = TAPER_PRESETS.find((p) => p.id === input.presetId);
  const title = preset ? preset.label : 'Custom Lathe Taper';

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" />
<title>FormMetal — Lathe Taper Turning & Tailstock Setup Sheet</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 20px; font-size: 12px; }
  h1 { font-size: 16px; margin: 0 0 4px 0; }
  .sub { color: #475569; margin: 0 0 14px 0; font-size: 11px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; }
  .kpi .lbl { font-size: 10px; color: #64748b; text-transform: uppercase; }
  .kpi .val { font-size: 14px; font-weight: 700; font-family: monospace; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; font-size: 11px; }
  th { background: #f8fafc; }
</style></head><body>
  <h1>FormMetal — Lathe Taper Turning &amp; Tailstock Setup Sheet</h1>
  <p class="sub">${title} · Ratio 1:${res.taperRatioK.toFixed(3)} (${res.taperPerFootIn.toFixed(4)}"/ft) · Method: <strong>${res.recommendedMethodTitle}</strong></p>
  <div class="grid">
    <div class="kpi"><div class="lbl">Compound Slide (α)</div><div class="val">${res.halfAngleDeg.toFixed(3)}°</div></div>
    <div class="kpi"><div class="lbl">Included Angle (2α)</div><div class="val">${res.includedAngleDeg.toFixed(3)}°</div></div>
    <div class="kpi"><div class="lbl">Tailstock Setover (S)</div><div class="val">${fmtL(res.tailstockSetoverExactMm, 3)}</div></div>
    <div class="kpi"><div class="lbl">Dial Drop / ${fmtL(input.dialCheckTravelMm, 1)}</div><div class="val">${fmtL(res.dialRunoutOverCheckMm, 3)}</div></div>
  </div>
  <table>
    <thead><tr><th>Parameter</th><th>Value</th><th>Shop Notes</th></tr></thead>
    <tbody>
      <tr><td>Large Diameter (D)</td><td style="font-family:monospace">${fmtL(res.largeDiaMm, 2)}</td><td>Gauge line / major end</td></tr>
      <tr><td>Small Diameter (d)</td><td style="font-family:monospace">${fmtL(res.smallDiaMm, 2)}</td><td>Minor end at length L</td></tr>
      <tr><td>Taper Section Length (L)</td><td style="font-family:monospace">${fmtL(res.taperLengthMm, 1)}</td><td>Axial length along spindle axis</td></tr>
      <tr><td>Total Length Between Centers</td><td style="font-family:monospace">${fmtL(res.totalWorkpieceLengthMm, 1)}</td><td>Used for exact tailstock offset S = L_total · sin(α)</td></tr>
      <tr><td>Compound Angle from Cross-Slide</td><td style="font-family:monospace">${res.compoundFromCrossSlideDeg.toFixed(3)}°</td><td>Use if your lathe compound dial reads 0° parallel to cross-slide</td></tr>
      <tr><td>Sine-Bar Stack (${fmtL(input.sineBarLengthMm, 0)})</td><td style="font-family:monospace">${fmtL(res.sineBarStackHalfMm, 3)} (α) / ${fmtL(res.sineBarStackFullMm, 3)} (2α)</td><td>Verify with Prussian Blue / marking blue on mating female socket</td></tr>
    </tbody>
  </table>
</body></html>`;
}
