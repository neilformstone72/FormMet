import {
  ACadVersion,
  CadDocument,
  DxfWriter,
  Layer,
  Line,
  LwPolyline,
  LwPolylineVertex,
  TextEntity,
  UnitsType,
  XY,
  XYZ,
} from '@node-projects/acad-ts';
import { createStandardCamDxfLayers } from './dxfLayers';
import { buildAiBytesFromCadDocument, triggerAiDownload } from './vectorAiExporter';
import {
  ToolMakingInput,
  ToolMakingResult,
  UnitSystem,
} from '../types/engineering';
import { formatMass } from './units';
import { isExtendedToolId } from './toolMakingExtendedMath';
import {
  appendExtendedDXFEntities,
  buildExtendedBlueprintSVGString,
} from './toolMakingExtendedExporters';
import {
  DEFAULT_PARAMETRIC_TOLERANCES,
  generateToolMakingCadQueryScript,
  generateToolMakingOpenScadScript,
  ParametricToolingTolerances,
} from './parametricCadScriptExporter';

function triggerDownload(filename: string, content: string | Blob, mimeType: string) {
  const blob =
    content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getToolSlug(input: ToolMakingInput): string {
  if (isExtendedToolId(input.toolId)) {
    return input.toolId;
  }
  if (input.toolId === 'sheet-metal-folder') {
    return `sheet-folder-${input.folderStyle ?? 'box-and-pan'}`;
  }
  if (input.toolId === 'ring-roller') {
    return `ring-roller-${input.rollerProfileMode ?? 'flat-bar-rod'}`;
  }
  if (input.toolId === 'english-wheel') {
    return `english-wheel-${input.wheelFrameType ?? 'benchtop-rhs'}`;
  }
  if (input.toolId === 'tube-notcher') {
    return `tube-notcher-${input.notcherAngleDeg ?? 45}deg${
      input.notcherCompoundEnabled ? `-tilt${input.notcherCompoundAngleDeg ?? 30}deg` : ''
    }`;
  }
  if (input.toolId === 't-slot-clamps') {
    return `tslot-clamp-${input.tslotClampStyle ?? 'swivel-toe-dog'}`;
  }
  if (input.toolId === 'broaching-guide') {
    return `broaching-${input.broachType ?? 'square-hole'}`;
  }
  if (input.toolId === 'joggling-dies') return `joggling-dies-${input.joggleStyle}`;
  if (input.toolId === 'bead-forming-dies')
    return `bead-forming-dies-${input.beadProfileType}`;
  return `shrinker-stretcher-jaws-${input.jawAction}`;
}

export function buildToolMakingBlueprintSVGString(
  input: ToolMakingInput,
  result: ToolMakingResult,
  unit: UnitSystem
): string {
  const toMm = unit === 'in' ? 25.4 : 1;

  if (result.extendedSummary) {
    return buildExtendedBlueprintSVGString(result, unit);
  }

  if (input.toolId === 't-slot-clamps' && result.tslotSummary) {
    const ts = result.tslotSummary;
    const slotAMm = ts.slotThroatA * toMm;
    const slotBMm = ts.slotUndercutWidthB * toMm;
    const slotCMm = ts.slotLandHeightC * toMm;
    const slotHMm = ts.slotTotalDepthH * toMm;
    const nutNeckMm = ts.tnutNeckWidth * toMm;
    const nutWingMm = ts.tnutWingWidth * toMm;
    const nutWingHMm = ts.tnutWingHeight * toMm;
    const nutTotHMm = ts.tnutTotalHeight * toMm;

    const sc = Math.min(200 / Math.max(24, slotBMm * 1.9), 140 / Math.max(20, slotHMm * 1.4));
    const cx = 215;
    const deckY = 175;
    const aPx = slotAMm * sc;
    const bPx = slotBMm * sc;
    const cPx = slotCMm * sc;
    const hPx = slotHMm * sc;
    const padPx = Math.max(40, bPx * 0.65);

    const tblPath = [
      `M ${cx - bPx / 2 - padPx} ${deckY + hPx + 28}`,
      `L ${cx + bPx / 2 + padPx} ${deckY + hPx + 28}`,
      `L ${cx + bPx / 2 + padPx} ${deckY}`,
      `L ${cx + aPx / 2} ${deckY}`,
      `L ${cx + aPx / 2} ${deckY + cPx}`,
      `L ${cx + bPx / 2} ${deckY + cPx}`,
      `L ${cx + bPx / 2} ${deckY + hPx}`,
      `L ${cx - bPx / 2} ${deckY + hPx}`,
      `L ${cx - bPx / 2} ${deckY + cPx}`,
      `L ${cx - aPx / 2} ${deckY + cPx}`,
      `L ${cx - aPx / 2} ${deckY}`,
      `L ${cx - bPx / 2 - padPx} ${deckY}`,
      'Z',
    ].join(' ');

    const naPx = nutNeckMm * sc;
    const nbPx = nutWingMm * sc;
    const nBotY = deckY + hPx - 3;
    const nWingTopY = nBotY - nutWingHMm * sc;
    const nTopY = nBotY - nutTotHMm * sc;
    const nutPath = [
      `M ${cx - nbPx / 2} ${nBotY}`,
      `L ${cx + nbPx / 2} ${nBotY}`,
      `L ${cx + nbPx / 2} ${nWingTopY}`,
      `L ${cx + naPx / 2} ${nWingTopY}`,
      `L ${cx + naPx / 2} ${nTopY}`,
      `L ${cx - naPx / 2} ${nTopY}`,
      `L ${cx - naPx / 2} ${nWingTopY}`,
      `L ${cx - nbPx / 2} ${nWingTopY}`,
      'Z',
    ].join(' ');

    const bomLines = result.bom
      .slice(0, 5)
      .map(
        (b, idx) =>
          `<text x="455" y="${122 + idx * 44}" font-family="monospace" font-size="11" fill="#0f172a">${b.itemNo}. ${b.partName} (×${b.qty})</text>
           <text x="468" y="${138 + idx * 44}" font-family="monospace" font-size="10" fill="#475569">${b.material} | ${b.finishedSize} | ${b.toleranceSpec}</text>`
      )
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="880" height="450" viewBox="0 0 880 450">
  <rect x="0" y="0" width="880" height="450" fill="#ffffff"/>
  <rect x="14" y="14" width="852" height="422" fill="none" stroke="#0f172a" stroke-width="1.5"/>
  <line x1="435" y1="14" x2="435" y2="436" stroke="#cbd5e1" stroke-width="1"/>
  <text x="30" y="38" font-family="sans-serif" font-size="14" font-weight="bold" fill="#0f172a">FORMMET SHOP BLUEPRINT — T-SLOT CLAMP &amp; T-NUT</text>
  <text x="30" y="55" font-family="monospace" font-size="11" fill="#475569">${ts.tableStandardLabel} | Stud: ${ts.studThreadLabel} @ ${ts.recommendedTighteningTorqueNm} Nm</text>
  <path d="${tblPath}" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.6"/>
  <path d="${nutPath}" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.6"/>
  <line x1="${cx}" y1="${deckY - 26}" x2="${cx}" y2="${deckY + hPx + 36}" stroke="#2563eb" stroke-width="1" stroke-dasharray="5,3"/>
  <text x="30" y="378" font-family="monospace" font-size="11" fill="#1e293b">T-Nut Machined: Neck ${ts.tnutNeckWidth} × Wing ${ts.tnutWingWidth} × H ${ts.tnutTotalHeight} × L ${ts.tnutLength} ${unit}</text>
  <text x="30" y="396" font-family="monospace" font-size="11" fill="#1e293b">Horizontal Bite: ${ts.horizontalEdgeBiteKN} kN | Downward Pull-Down: ${ts.verticalPulldownForceKN} kN (${ts.downwardToeAngleDeg}°)</text>
  <text x="30" y="414" font-family="monospace" font-size="11" fill="#1e293b">Safe Cut Resistance: ${ts.safeCuttingResistanceKN} kN (FOS ${ts.safetyFactorVsCut}×)</text>
  <text x="455" y="42" font-family="sans-serif" font-size="13" font-weight="bold" fill="#0f172a">WORKHOLDING BOM &amp; HEAT-TREAT SPEC</text>
  <text x="455" y="62" font-family="monospace" font-size="11" fill="#475569">Style: ${ts.clampStyle.toUpperCase()} | Mass: ${formatMass(result.totalFinishedMassKg, unit, 2)}</text>
  <line x1="455" y1="80" x2="845" y2="80" stroke="#cbd5e1" stroke-width="1"/>
  ${bomLines}
  <text x="455" y="402" font-family="monospace" font-size="10" fill="#475569">T-Nut 4140 (42-46 HRC, bottom thread stop) | Jaw ${result.heatTreatJaw.targetHrc}</text>
  <text x="455" y="419" font-family="monospace" font-size="10" fill="#2563eb">FormMet Fabrication Engineering Suite</text>
</svg>`;
  }

  if (input.toolId === 'broaching-guide' && result.broachSummary) {
    const bs = result.broachSummary;
    const bType = bs.broachType;
    const hubOdMm = Math.max(12, (input.broachHubOD ?? 42) * toMm);
    const bossLenMm = Math.max(6, (input.broachBossLength ?? 25) * toMm);
    const flatMm = bs.flatSize * toMm;
    const pilotMm = bs.recommendedPilotDia * toMm;
    const boreMm = Math.max(5, (input.broachBoreDia ?? 25.4) * toMm);
    const keyWmm = Math.max(2, (input.broachKeyWidth ?? 6) * toMm);
    const keyDmm = Math.max(0.8, (input.broachKeyDepth ?? 2.8) * toMm);

    const cx1 = 215;
    const cy1 = 215;
    const scaleB = 195 / Math.max(20, hubOdMm);
    const hubR = hubOdMm * 0.5 * scaleB;
    const pilotR = pilotMm * 0.5 * scaleB;
    const flatPx = flatMm * scaleB;
    const boreR = boreMm * 0.5 * scaleB;
    const keyWpx = keyWmm * scaleB;
    const keyDpx = keyDmm * scaleB;

    let profileSvg = '';
    if (bType === 'square-hole') {
      profileSvg = `
        <rect x="${(cx1 - flatPx * 0.5).toFixed(1)}" y="${(cy1 - flatPx * 0.5).toFixed(1)}" width="${flatPx.toFixed(1)}" height="${flatPx.toFixed(1)}" fill="#ffffff" stroke="#0f172a" stroke-width="1.8"/>
        <circle cx="${cx1}" cy="${cy1}" r="${pilotR.toFixed(1)}" fill="none" stroke="#2563eb" stroke-width="1.6" stroke-dasharray="5,3"/>
      `;
    } else if (bType === 'hex-hole') {
      const hexPts = Array.from({ length: 6 })
        .map((_, idx) => {
          const a = (idx * Math.PI) / 3;
          const rHex = (flatMm / Math.sqrt(3)) * scaleB;
          return `${(cx1 + Math.cos(a) * rHex).toFixed(1)},${(cy1 + Math.sin(a) * rHex).toFixed(1)}`;
        })
        .join(' ');
      profileSvg = `
        <polygon points="${hexPts}" fill="#ffffff" stroke="#0f172a" stroke-width="1.8"/>
        <circle cx="${cx1}" cy="${cy1}" r="${pilotR.toFixed(1)}" fill="none" stroke="#2563eb" stroke-width="1.6" stroke-dasharray="5,3"/>
      `;
    } else {
      profileSvg = `
        <circle cx="${cx1}" cy="${cy1}" r="${boreR.toFixed(1)}" fill="#ffffff" stroke="#0f172a" stroke-width="1.7"/>
        <rect x="${(cx1 - keyWpx * 0.5).toFixed(1)}" y="${(cy1 - boreR - keyDpx).toFixed(1)}" width="${keyWpx.toFixed(1)}" height="${(keyDpx + 3).toFixed(1)}" fill="#ffffff" stroke="#0f172a" stroke-width="1.6"/>
        <line x1="${cx1}" y1="${(cy1 - boreR - keyDpx).toFixed(1)}" x2="${cx1}" y2="${(cy1 + boreR).toFixed(1)}" stroke="#2563eb" stroke-width="1.4"/>
      `;
    }

    const passLines = bs.passes
      .slice(0, 7)
      .map(
        (p, idx) =>
          `<text x="455" y="${122 + idx * 34}" font-family="monospace" font-size="11" fill="#0f172a">#${p.passNumber} ${p.label}</text>
           <text x="468" y="${136 + idx * 34}" font-family="monospace" font-size="10" fill="#475569">Shim Stack: ${p.shimStackLabel} | Caliper: ${p.caliperCheckDim} ${unit} | ${p.passForceKN} kN</text>`
      )
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="880" height="450" viewBox="0 0 880 450">
  <rect x="0" y="0" width="880" height="450" fill="#ffffff"/>
  <rect x="14" y="14" width="852" height="422" fill="none" stroke="#0f172a" stroke-width="1.5"/>
  <line x1="435" y1="14" x2="435" y2="436" stroke="#cbd5e1" stroke-width="1"/>
  <text x="30" y="38" font-family="sans-serif" font-size="14" font-weight="bold" fill="#0f172a">FORMMET SHOP BLUEPRINT — BROACHING (${bType.toUpperCase()})</text>
  <text x="30" y="55" font-family="monospace" font-size="11" fill="#475569">Pilot: ${bs.nearestMetricDrill} (${bs.nearestFractionalDrill}) | Boss L: ${(bossLenMm / toMm).toFixed(2)} ${unit} | Chamfer: Ø${bs.leadChamferDia} ${unit}</text>
  <line x1="${cx1 - hubR - 18}" y1="${cy1}" x2="${cx1 + hubR + 18}" y2="${cy1}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="4,3"/>
  <line x1="${cx1}" y1="${cy1 - hubR - 18}" x2="${cx1}" y2="${cy1 + hubR + 18}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="4,3"/>
  <circle cx="${cx1}" cy="${cy1}" r="${hubR.toFixed(1)}" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.6"/>
  ${profileSvg}
  <text x="30" y="400" font-family="monospace" font-size="11" fill="#1e293b">${bType === 'keyway' ? `Caliper Bore-to-Roof M: ${bs.caliperBoreToKeyRoof} ${unit} | Sagitta: ${bs.chordSagittaDrop} ${unit}` : `Flat A/F: ${bs.flatSize} ${unit} | Diagonal: ${bs.diagonalSize} ${unit}`}</text>
  <text x="30" y="418" font-family="monospace" font-size="11" fill="#1e293b">Peak Arbor Force: ${bs.peakArborForceKN} kN (${bs.peakArborForceTons} US Tons) | Teeth Engaged: ${bs.activeTeethEngaged}</text>
  <text x="455" y="42" font-family="sans-serif" font-size="13" font-weight="bold" fill="#0f172a">SHIM PASS SCHEDULE &amp; CALIPER CHECKS</text>
  <text x="455" y="62" font-family="monospace" font-size="11" fill="#475569">Total Passes: ${bs.totalPasses} | Shim Step: ${input.broachShimThickness ?? 1} ${unit} | ${bs.bushingSizeLabel}</text>
  <line x1="455" y1="80" x2="845" y2="80" stroke="#cbd5e1" stroke-width="1"/>
  ${passLines}
  <text x="455" y="402" font-family="monospace" font-size="10" fill="#475569">Min Hub Wall: ${bs.minHubWallAtCorner} ${unit} | Tool: M2/T15 HSS (63-65 HRC)</text>
  <text x="455" y="419" font-family="monospace" font-size="10" fill="#2563eb">FormMet Fabrication Engineering Suite</text>
</svg>`;
  }

  if (input.toolId === 'sheet-metal-folder' && result.sheetFolderSummary) {
    const sf = result.sheetFolderSummary;
    const clipText = (s: string, max = 64) => (s.length > max ? s.slice(0, max - 1) + '…' : s);
    const bomLines = result.bom
      .slice(0, 6)
      .map(
        (b, idx) =>
          `<text x="455" y="${114 + idx * 44}" font-family="monospace" font-size="10.5" fill="#0f172a">${clipText(`${b.itemNo}. ${b.partName} (×${b.qty})`, 58)}</text>
           <text x="466" y="${129 + idx * 44}" font-family="monospace" font-size="9.5" fill="#475569">${clipText(`${b.material} | ${b.finishedSize}`, 62)}</text>`
      )
      .join('\n');

    const fingerRects = (() => {
      if (sf.folderStyle === 'box-and-pan' && sf.fingerWidths.length > 0) {
        const totalSpan = 330;
        const gap = sf.fingerWidths.length > 1 ? 2 : 0;
        const avail = totalSpan - (sf.fingerWidths.length - 1) * gap;
        const sum = sf.fingerWidths.reduce((a, b) => a + b, 0) || 1;
        let x = 52;
        return sf.fingerWidths
          .map((w) => {
            const fw = (w / sum) * avail;
            const wMm = unit === 'in' ? w * 25.4 : w;
            const cx = x + fw * 0.5;
            const bolts =
              wMm < 55
                ? `<circle cx="${cx.toFixed(1)}" cy="117" r="2.2" fill="#334155"/>`
                : `<circle cx="${(cx - Math.min(fw * 0.26, fw * 0.5 - 4)).toFixed(1)}" cy="117" r="2" fill="#334155"/>
                   <circle cx="${(cx + Math.min(fw * 0.26, fw * 0.5 - 4)).toFixed(1)}" cy="117" r="2" fill="#334155"/>`;
            const label =
              fw >= 19
                ? `<text x="${cx.toFixed(1)}" y="131" text-anchor="middle" font-family="monospace" font-size="8.5" fill="#1e3a8a">${w}</text>`
                : '';
            const out = `<rect x="${x.toFixed(1)}" y="110" width="${fw.toFixed(1)}" height="28" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.3"/>${bolts}${label}`;
            x += fw + gap;
            return out;
          })
          .join('\n  ');
      }
      return `<rect x="52" y="110" width="330" height="28" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.5"/>`;
    })();

    const upperTrussSvg =
      sf.braceType === 'angle-iron-truss'
        ? `<line x1="56" y1="94" x2="217" y2="62" stroke="#0f172a" stroke-width="4.5"/>
  <line x1="378" y1="94" x2="217" y2="62" stroke="#0f172a" stroke-width="4.5"/>
  <line x1="56" y1="94" x2="217" y2="62" stroke="#64748b" stroke-width="2"/>
  <line x1="378" y1="94" x2="217" y2="62" stroke="#64748b" stroke-width="2"/>
  <rect x="212" y="62" width="10" height="32" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
  <rect x="207" y="59" width="20" height="8" fill="#f59e0b" stroke="#0f172a" stroke-width="1.2"/>`
        : '';

    const lowerTrussSvg =
      sf.braceType === 'angle-iron-truss'
        ? `<line x1="56" y1="198" x2="217" y2="244" stroke="#0f172a" stroke-width="4.5"/>
  <line x1="378" y1="198" x2="217" y2="244" stroke="#0f172a" stroke-width="4.5"/>
  <line x1="56" y1="198" x2="217" y2="244" stroke="#64748b" stroke-width="2"/>
  <line x1="378" y1="198" x2="217" y2="244" stroke="#64748b" stroke-width="2"/>
  <rect x="212" y="198" width="10" height="46" fill="#f59e0b" stroke="#0f172a" stroke-width="1.3"/>
  <rect x="207" y="238" width="20" height="8" fill="#f59e0b" stroke="#0f172a" stroke-width="1.2"/>`
        : `<rect x="210" y="198" width="14" height="46" fill="#94a3b8" stroke="#0f172a" stroke-width="1.4"/>
  <line x1="56" y1="198" x2="217" y2="244" stroke="#dc2626" stroke-width="2.5"/>
  <line x1="378" y1="198" x2="217" y2="244" stroke="#dc2626" stroke-width="2.5"/>`;

    const hasNarrowFinger =
      sf.folderStyle === 'box-and-pan' &&
      sf.fingerWidths.some((w) => (unit === 'in' ? w * 25.4 : w) < 55);
    const compactClampText =
      sf.folderStyle === 'box-and-pan'
        ? hasNarrowFinger
          ? '1× M12 (<55mm) + rear lip · 2× M10 (≥55mm)'
          : `2× M10 cap screws on all ${sf.fingerCount} fingers`
        : 'Continuous clamp bar bolted along carrier';

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="880" height="450" viewBox="0 0 880 450">
  <defs>
    <clipPath id="expLeftClip"><rect x="18" y="16" width="412" height="416"/></clipPath>
    <clipPath id="expRightClip"><rect x="442" y="16" width="420" height="416"/></clipPath>
  </defs>
  <rect x="0" y="0" width="880" height="450" fill="#ffffff"/>
  <rect x="14" y="14" width="852" height="422" fill="none" stroke="#0f172a" stroke-width="1.5"/>
  <line x1="435" y1="14" x2="435" y2="436" stroke="#cbd5e1" stroke-width="1"/>
  <g clip-path="url(#expLeftClip)">
    <text x="30" y="36" font-family="sans-serif" font-size="14" font-weight="bold" fill="#0f172a">FORMMET SHOP BLUEPRINT — SHEET METAL FOLDER</text>
    <text x="30" y="52" font-family="monospace" font-size="10.5" fill="#475569">Span ${sf.bendWidth} × ${sf.maxSheetThickness} ${unit} (${sf.materialLabel}) | Setback ${sf.setbackOffset} ${unit}</text>
    ${upperTrussSvg}
    <rect x="44" y="94" width="346" height="14" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.4"/>
    ${fingerRects}
    <rect x="44" y="148" width="346" height="24" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
    <rect x="52" y="176" width="330" height="22" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5"/>
    ${lowerTrussSvg}
    <text x="30" y="294" font-family="monospace" font-size="9.5" fill="#1e293b">${clipText(`Fingers (${sf.fingerCount}): ${sf.fingerWidths.join(' + ')} ${unit}`, 62)}</text>
    <text x="30" y="311" font-family="monospace" font-size="9.5" fill="#475569">Bolts: ${compactClampText}</text>
    <text x="30" y="328" font-family="monospace" font-size="10" fill="#1d4ed8">Leaf Bow: ${sf.leafCenterDeflection} ${unit} (vs ${sf.untrussedDeflection} unbraced)</text>
    <text x="30" y="345" font-family="monospace" font-size="10" fill="#1d4ed8">Clamp Bow: ${sf.clampCenterDeflection} ${unit} (vs ${sf.unbracedClampDeflection} unbraced)</text>
    <text x="30" y="362" font-family="monospace" font-size="10" fill="#0f172a">${clipText(`Brace: ${sf.braceSpec}`, 60)}</text>
    <text x="30" y="379" font-family="monospace" font-size="10" fill="#1e293b">Force: ${sf.estimatedBendForceKN} kN | Pull: ${sf.handlePullForceN} N/arm | Pin FOS: ${sf.hingePinShearSafety}×</text>
    <text x="30" y="396" font-family="monospace" font-size="9.5" fill="#475569">${clipText(`Bed: ${sf.bedBeamSpec}`, 62)}</text>
  </g>
  <g clip-path="url(#expRightClip)">
    <text x="455" y="42" font-family="sans-serif" font-size="13" font-weight="bold" fill="#0f172a">FABRICATION CUT LIST &amp; HARDWARE BOM</text>
    <text x="455" y="62" font-family="monospace" font-size="11" fill="#475569">Pins: ${result.pinFitSpec} | Mass: ${formatMass(result.totalFinishedMassKg, unit, 1)}</text>
    <line x1="455" y1="80" x2="845" y2="80" stroke="#cbd5e1" stroke-width="1"/>
    ${bomLines}
    <text x="455" y="419" font-family="monospace" font-size="10" fill="#2563eb">FormMet Fabrication Engineering Suite</text>
  </g>
</svg>`;
  }

  if (input.toolId === 'ring-roller' && result.ringRollerSummary) {
    const rr = result.ringRollerSummary;
    const bomLines = result.bom
      .slice(0, 5)
      .map(
        (b, idx) =>
          `<text x="455" y="${122 + idx * 44}" font-family="monospace" font-size="11" fill="#0f172a">${b.itemNo}. ${b.partName} (×${b.qty})</text>
           <text x="468" y="${138 + idx * 44}" font-family="monospace" font-size="10" fill="#475569">${b.material} | ${b.finishedSize}</text>`
      )
      .join('\n');

    const isChainDrive = (input.rollerDriveType ?? 'chain-coupled') === 'chain-coupled';
    const driveSvg = isChainDrive
      ? `  <path d="M 135 213 L 300 213 A 22 22 0 0 1 300 257 L 135 257 A 22 22 0 0 1 135 213 Z" fill="none" stroke="#b45309" stroke-width="3.4" stroke-dasharray="6,3"/>
  <circle cx="135" cy="235" r="22" fill="#f59e0b" fill-opacity="0.22" stroke="#d97706" stroke-width="1.5" stroke-dasharray="4,2"/>
  <circle cx="300" cy="235" r="22" fill="#f59e0b" fill-opacity="0.22" stroke="#d97706" stroke-width="1.5" stroke-dasharray="4,2"/>
  <circle cx="217" cy="267" r="10" fill="#fef3c7" stroke="#b45309" stroke-width="1.5"/>
  <text x="217" y="294" text-anchor="middle" font-family="monospace" font-size="9" font-weight="bold" fill="#b45309">#40 ROLLER CHAIN · 2x 15T SPROCKETS + TENSION IDLER</text>`
      : `  <circle cx="135" cy="235" r="43.6" fill="#f59e0b" fill-opacity="0.18" stroke="#d97706" stroke-width="1.6" stroke-dasharray="5,2.5"/>
  <circle cx="300" cy="235" r="43.6" fill="#f59e0b" fill-opacity="0.18" stroke="#d97706" stroke-width="1.6" stroke-dasharray="5,2.5"/>
  <circle cx="217.5" cy="235" r="38.8" fill="#fef3c7" fill-opacity="0.55" stroke="#b45309" stroke-width="1.6" stroke-dasharray="5,2.5"/>
  <circle cx="217.5" cy="235" r="6" fill="#ffffff" stroke="#b45309" stroke-width="1.2"/>
  <text x="217" y="294" text-anchor="middle" font-family="monospace" font-size="9" font-weight="bold" fill="#b45309">MOD-3 SPUR GEARS · 18T DRIVE - 16T IDLER - 18T DRIVE</text>`;

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="880" height="450" viewBox="0 0 880 450">
  <rect x="0" y="0" width="880" height="450" fill="#ffffff"/>
  <rect x="14" y="14" width="852" height="422" fill="none" stroke="#0f172a" stroke-width="1.5"/>
  <line x1="435" y1="14" x2="435" y2="436" stroke="#cbd5e1" stroke-width="1"/>
  <text x="30" y="38" font-family="sans-serif" font-size="14" font-weight="bold" fill="#0f172a">FORMMET SHOP BLUEPRINT — 3-ROLL RING ROLLER</text>
  <text x="30" y="55" font-family="monospace" font-size="11" fill="#475569">Span ${rr.lowerRollSpan} ${unit} | Roll OD Ø${rr.rollOD} ${unit} | Shaft Ø${rr.shaftDia} ${unit}</text>
  <path d="M 75 280 L 360 280 L 360 206 L 266 206 L 250 182 L 250 106 L 184 106 L 184 182 L 168 206 L 75 206 Z" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.6"/>
  <rect x="180" y="98" width="74" height="8" rx="1.5" fill="#94a3b8" stroke="#0f172a" stroke-width="1.3"/>
  <path d="M 94 94 A 126 126 0 0 0 340 94" fill="none" stroke="#dc2626" stroke-width="4.5" stroke-opacity="0.78"/>
  <circle cx="135" cy="235" r="28" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
  <circle cx="300" cy="235" r="28" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
${driveSvg}
  <circle cx="217" cy="164" r="28" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.7"/>
  <line x1="217" y1="68" x2="217" y2="164" stroke="#1d4ed8" stroke-width="5"/>
  <text x="30" y="340" font-family="monospace" font-size="11" fill="#1e293b">Min Achievable Ring OD: Ø${rr.minAchievableRingDia} ${unit} (${rr.recommendedPasses} incremental passes)</text>
  <text x="30" y="358" font-family="monospace" font-size="11" fill="#1d4ed8">Pinch Load: ${rr.pinchForceKN} kN | Shaft Safety: FOS ${rr.shaftBendingSafety}× | Crank: ${rr.crankTorqueNm} Nm</text>
  <text x="30" y="376" font-family="monospace" font-size="11" fill="#1e293b">Drive: ${rr.sprocketSpec}</text>
  <text x="30" y="396" font-family="monospace" font-size="10" fill="#475569">Bearings: ${rr.bearingSpec} | Cheek Plates: 2× ${rr.cheekPlateThickness} ${unit}</text>
  <text x="455" y="42" font-family="sans-serif" font-size="13" font-weight="bold" fill="#0f172a">MACHINE BOM &amp; HARDWARE SCHEDULE</text>
  <text x="455" y="62" font-family="monospace" font-size="11" fill="#475569">Mode: ${rr.profileMode.toUpperCase()} | Mass: ${formatMass(result.totalFinishedMassKg, unit, 1)}</text>
  <line x1="455" y1="80" x2="845" y2="80" stroke="#cbd5e1" stroke-width="1"/>
  ${bomLines}
  <text x="455" y="419" font-family="monospace" font-size="10" fill="#2563eb">FormMet Fabrication Engineering Suite</text>
</svg>`;
  }

  if (input.toolId === 'english-wheel' && result.englishWheelSummary) {
    const ew = result.englishWheelSummary;
    const escXml = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const rowStep = result.bom.length > 8 ? 30 : 38;
    const svgH = Math.max(450, 128 + result.bom.length * rowStep + 34);
    const hasRot = ew.enabledOptions.includes('rotatable-yokes-90');
    const hasCrank = ew.enabledOptions.includes('removable-crank-fence');
    const optionsLine =
      ew.enabledOptionLabels.length > 0
        ? `Options (${ew.enabledOptionLabels.length}): ${ew.enabledOptionLabels.slice(0, 3).join(', ')}${ew.enabledOptionLabels.length > 3 ? ` +${ew.enabledOptionLabels.length - 3} more` : ''}`
        : 'Build Tier: Basic Planishing Wheel (7 standard rollers)';

    const bomLines = result.bom
      .map(
        (b, idx) =>
          `<text x="455" y="${116 + idx * rowStep}" font-family="monospace" font-size="${result.bom.length > 8 ? 9.5 : 10.5}" fill="#0f172a">${b.itemNo}. ${escXml(b.partName)} (×${b.qty})</text>
           <text x="466" y="${129 + idx * rowStep}" font-family="monospace" font-size="${result.bom.length > 8 ? 8.5 : 9.5}" fill="#475569">${escXml(b.material)} | ${escXml(b.finishedSize)}</text>`
      )
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="880" height="${svgH}" viewBox="0 0 880 ${svgH}">
  <rect x="0" y="0" width="880" height="${svgH}" fill="#ffffff"/>
  <rect x="14" y="14" width="852" height="${svgH - 28}" fill="none" stroke="#0f172a" stroke-width="1.5"/>
  <line x1="435" y1="14" x2="435" y2="${svgH - 14}" stroke="#cbd5e1" stroke-width="1"/>
  <text x="30" y="38" font-family="sans-serif" font-size="14" font-weight="bold" fill="#0f172a">FORMMET SHOP BLUEPRINT — MODULAR ENGLISH WHEEL</text>
  <text x="30" y="55" font-family="monospace" font-size="11" fill="#475569">Throat ${ew.throatDepth} × ${ew.throatHeight} ${unit} | Spine: ${escXml(ew.spineSectionSpec)}</text>
  <rect x="75" y="90" width="44" height="200" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.6"/>
  <rect x="75" y="90" width="245" height="36" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.6"/>
  <rect x="75" y="254" width="245" height="36" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.6"/>
  <polygon points="119,126 175,126 119,178" fill="#f59e0b" fill-opacity="0.7" stroke="#b45309" stroke-width="1.4"/>
  <polygon points="119,254 175,254 119,202" fill="#f59e0b" fill-opacity="0.7" stroke="#b45309" stroke-width="1.4"/>
  ${hasRot ? `<rect x="286" y="126" width="28" height="10" fill="#fef3c7" stroke="#d97706" stroke-width="1.2"/><rect x="286" y="242" width="28" height="10" fill="#fef3c7" stroke="#d97706" stroke-width="1.2"/>` : ''}
  <circle cx="300" cy="164" r="30" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.7"/>
  ${hasCrank ? `<line x1="300" y1="164" x2="344" y2="146" stroke="#b45309" stroke-width="3.2" stroke-linecap="round"/><circle cx="344" cy="146" r="4.5" fill="#f59e0b" stroke="#78350f" stroke-width="1.2"/>` : ''}
  <circle cx="300" cy="210" r="14" fill="${ew.activeStation === 'urethane-soft' || ew.activeStation === 'tipping-flange' ? '#fde68a' : '#93c5fd'}" stroke="${ew.activeStation === 'urethane-soft' || ew.activeStation === 'tipping-flange' ? '#d97706' : '#1d4ed8'}" stroke-width="1.6"/>
  <text x="30" y="324" font-family="monospace" font-size="10.5" font-weight="bold" fill="#0f172a">Active Station: ${escXml(ew.activeStationLabel)}${ew.yokeIndexed90 ? ' [90° SIDEWAYS]' : ' [0° INLINE]'}</text>
  <text x="30" y="342" font-family="monospace" font-size="10.5" fill="#1e293b">Upper Wheel: Ø${ew.upperWheelDia} × ${ew.upperWheelWidth} ${unit} (${escXml(ew.upperBearingSpec)})</text>
  <text x="30" y="359" font-family="monospace" font-size="10.5" fill="#1d4ed8">Rollers: ${ew.totalWheelCount} total | Base Anvils: ${escXml(ew.anvilRadiiSetLabel)}</text>
  <text x="30" y="376" font-family="monospace" font-size="10.5" fill="#1e293b">Tip Spread: ${ew.frameTipDeflection} ${unit} (${escXml(ew.deflectionRating)})</text>
  <text x="30" y="393" font-family="monospace" font-size="10" fill="#475569">Jack: ${escXml(ew.jackScrewSpec)} | Max Gauge: ${escXml(ew.recommendedSheetMax)}</text>
  <text x="30" y="410" font-family="monospace" font-size="9.5" fill="#0f766e">${escXml(optionsLine)}</text>
  <text x="455" y="42" font-family="sans-serif" font-size="13" font-weight="bold" fill="#0f172a">RHS FRAME &amp; MODULAR TOOLING BOM (${result.bom.length} ITEMS)</text>
  <text x="455" y="62" font-family="monospace" font-size="10.5" fill="#475569">Type: ${ew.frameType.toUpperCase()} | Mass: ${formatMass(result.totalFinishedMassKg, unit, 1)} | Kits: +${ew.enabledOptions.length}</text>
  <line x1="455" y1="80" x2="845" y2="80" stroke="#cbd5e1" stroke-width="1"/>
  ${bomLines}
  <text x="455" y="${svgH - 22}" font-family="monospace" font-size="10" fill="#2563eb">FormMet Fabrication Engineering Suite</text>
</svg>`;
  }

  if (input.toolId === 'tube-notcher' && result.tubeNotcherSummary) {
    const tn = result.tubeNotcherSummary;
    const angRad = (tn.cutAngleDeg * Math.PI) / 180;
    const dx = Math.cos(angRad);
    const dy = -Math.sin(angRad);
    const sx = 235;
    const sy = 215;
    const bomLines = result.bom
      .slice(0, 5)
      .map(
        (b, idx) =>
          `<text x="455" y="${122 + idx * 44}" font-family="monospace" font-size="11" fill="#0f172a">${b.itemNo}. ${b.partName} (×${b.qty})</text>
           <text x="468" y="${138 + idx * 44}" font-family="monospace" font-size="10" fill="#475569">${b.material} | ${b.finishedSize}</text>`
      )
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="880" height="450" viewBox="0 0 880 450">
  <defs>
    <clipPath id="tnExportLeft"><rect x="20" y="75" width="405" height="235"/></clipPath>
  </defs>
  <rect x="0" y="0" width="880" height="450" fill="#ffffff"/>
  <rect x="14" y="14" width="852" height="422" fill="none" stroke="#0f172a" stroke-width="1.5"/>
  <line x1="435" y1="14" x2="435" y2="436" stroke="#cbd5e1" stroke-width="1"/>
  <text x="30" y="38" font-family="sans-serif" font-size="14" font-weight="bold" fill="#0f172a">FORMMET SHOP BLUEPRINT — 0°–90° COMPOUND TUBE NOTCHER</text>
  <text x="30" y="56" font-family="monospace" font-size="10.5" fill="#475569">Swivel ${tn.cutAngleDeg}° | ${tn.compoundEnabled ? `Pitch ${tn.compoundAngleDeg}° (True ${tn.effectiveCompoundAngleDeg}°)` : `Level 0° (True ${tn.effectiveCompoundAngleDeg}°)`} | Max Ø${tn.maxTubeOD} ${unit}</text>
  <g clip-path="url(#tnExportLeft)">
    <rect x="45" y="168" width="320" height="90" rx="8" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5"/>
    <path d="M ${sx} ${sy} L ${sx + 78} ${sy} A 78 78 0 0 0 ${sx} ${sy - 78} Z" fill="#f8fafc" stroke="#64748b" stroke-width="1.1" stroke-dasharray="3,2"/>
    <rect x="65" y="208" width="145" height="14" fill="#94a3b8" stroke="#0f172a" stroke-width="1.4"/>
    <rect x="202" y="190" width="40" height="50" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.6"/>
    <line x1="${sx - dx * 32}" y1="${sy - dy * 32}" x2="${sx + dx * 115}" y2="${sy + dy * 115}" stroke="#dc2626" stroke-width="20" stroke-opacity="0.4"/>
    <line x1="${sx - dx * 32}" y1="${sy - dy * 32}" x2="${sx + dx * 115}" y2="${sy + dy * 115}" stroke="#dc2626" stroke-width="1.4" stroke-dasharray="5,3"/>
    <rect x="${sx + dx * 48 - 12}" y="${sy + dy * 48 - 16}" width="24" height="32" rx="3" transform="rotate(${-tn.cutAngleDeg} ${sx + dx * 48} ${sy + dy * 48})" fill="#fef3c7" fill-opacity="0.85" stroke="#b45309" stroke-width="1.4"/>
  </g>
  <text x="30" y="330" font-family="monospace" font-size="10.5" fill="#1e293b">Clamp: ${tn.clampStyleLabel} | SF ${tn.clampSafetyFactor}x (${tn.clampForceKN} kN)</text>
  <text x="30" y="348" font-family="monospace" font-size="10.5" fill="#1d4ed8">Hole-Saw Speed: ${tn.recommendedHoleSawRpmSteel} RPM (Steel) / ${tn.recommendedHoleSawRpmAlu} RPM (Alu)</text>
  <text x="30" y="366" font-family="monospace" font-size="10.5" fill="#1e293b">Clearance to Saw Rim: +${tn.clampClearanceToSaw} ${unit} | Notch: ${tn.notchLengthAlongAxis} ${unit}</text>
  <text x="30" y="384" font-family="monospace" font-size="10" fill="#475569">Mount: ${tn.clampMountSpec}</text>
  <text x="30" y="402" font-family="monospace" font-size="10" fill="#475569">Base: ${tn.basePlateSpec}</text>
  <text x="455" y="42" font-family="sans-serif" font-size="13" font-weight="bold" fill="#0f172a">TUBE NOTCHER MACHINING BOM</text>
  <text x="455" y="62" font-family="monospace" font-size="11" fill="#475569">Reach: ${tn.spindleOverhang} ${unit} | Mass: ${formatMass(result.totalFinishedMassKg, unit, 1)}</text>
  <line x1="455" y1="80" x2="845" y2="80" stroke="#cbd5e1" stroke-width="1"/>
  ${bomLines}
  <text x="455" y="419" font-family="monospace" font-size="10" fill="#2563eb">FormMet Fabrication Engineering Suite</text>
</svg>`;
  }

  const W = input.cartridgeWidth * toMm;
  const D = input.cartridgeDepth * toMm;
  const H_house = result.housingBlockHeight * toMm;
  const pinDia = input.drivePinDia * toMm;
  const jawW = result.jawHalfWidth * toMm;
  const jawH = result.jawHalfHeight * toMm;
  const gap = input.partingGap * toMm;
  const sheetT = input.targetSheetThickness * toMm;

  const title =
    input.toolId === 'joggling-dies'
      ? `JOGGLING DIES (${input.joggleStyle.toUpperCase()})`
      : input.toolId === 'bead-forming-dies'
        ? `BEAD FORMING DIES (${input.beadProfileType.toUpperCase()})`
        : `SHRINKER / STRETCHER JAWS (${input.jawAction.toUpperCase()})`;

  // Coordinate frame: 840 x 440 schematic CAD drawing with true aspect scaling
  const scale = Math.min(220 / Math.max(24, W), 150 / Math.max(28, H_house * 2 + 12));
  const cx1 = 215;
  const cy1 = 215;

  const halfWpx = (W * scale) / 2;
  const hHousePx = H_house * scale;
  const tangWpx = Math.max(pinDia * 1.9, W * 0.44) * scale;
  const tangHpx = Math.max(6, H_house * 0.38) * scale;
  const pinRpx = (pinDia * 0.5) * scale;
  const throatPx = Math.max(4, sheetT * scale * 1.6);

  let geometryMarkup = '';

  if (input.toolId === 'joggling-dies') {
    const stepDpx = input.joggleOffsetDepth * toMm * scale;
    const rampWpx = input.joggleRampLength * toMm * scale;
    const lapWpx = Math.min(W - 6, input.joggleLapWidth * toMm) * scale;
    const clearXpx = result.joggleHorizontalClearance * toMm * scale;
    const stepX = cx1 + halfWpx - lapWpx;

    const upperTopY = cy1 - throatPx * 0.6 - hHousePx;
    const upperBotY = cy1 - throatPx * 0.6;
    const upperPath = [
      `M ${cx1 - halfWpx} ${upperBotY + stepDpx}`,
      `L ${stepX - clearXpx - rampWpx} ${upperBotY + stepDpx}`,
      `L ${stepX - clearXpx} ${upperBotY}`,
      `L ${cx1 + halfWpx} ${upperBotY}`,
      `L ${cx1 + halfWpx} ${upperTopY + tangHpx}`,
      `L ${cx1 + tangWpx / 2} ${upperTopY + tangHpx}`,
      `L ${cx1 + tangWpx / 2} ${upperTopY}`,
      `L ${cx1 - tangWpx / 2} ${upperTopY}`,
      `L ${cx1 - tangWpx / 2} ${upperTopY + tangHpx}`,
      `L ${cx1 - halfWpx} ${upperTopY + tangHpx}`,
      'Z',
    ].join(' ');

    const lowerTopY = cy1 + throatPx * 0.6;
    const lowerBotY = lowerTopY + hHousePx;
    const lowerPath = [
      `M ${cx1 - halfWpx} ${lowerTopY + stepDpx}`,
      `L ${stepX - rampWpx} ${lowerTopY + stepDpx}`,
      `L ${stepX} ${lowerTopY}`,
      `L ${cx1 + halfWpx} ${lowerTopY}`,
      `L ${cx1 + halfWpx} ${lowerBotY - tangHpx}`,
      `L ${cx1 + tangWpx / 2} ${lowerBotY - tangHpx}`,
      `L ${cx1 + tangWpx / 2} ${lowerBotY}`,
      `L ${cx1 - tangWpx / 2} ${lowerBotY}`,
      `L ${cx1 - tangWpx / 2} ${lowerBotY - tangHpx}`,
      `L ${cx1 - halfWpx} ${lowerBotY - tangHpx}`,
      'Z',
    ].join(' ');

    geometryMarkup = `
      <path d="${upperPath}" fill="#f1f5f9" stroke="#0f172a" stroke-width="1.6"/>
      <path d="${lowerPath}" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.6"/>
      <circle cx="${cx1}" cy="${upperTopY + tangHpx * 0.5}" r="${pinRpx.toFixed(1)}" fill="#ffffff" stroke="#2563eb" stroke-width="1.4"/>
      <circle cx="${cx1}" cy="${lowerBotY - tangHpx * 0.5}" r="${pinRpx.toFixed(1)}" fill="#ffffff" stroke="#2563eb" stroke-width="1.4"/>
    `;
  } else if (input.toolId === 'bead-forming-dies') {
    const bwPx = input.beadWidth * toMm * scale;
    const bdPx = input.beadDepth * toMm * scale;
    const femWpx = result.beadFemaleWidth * toMm * scale;
    const femDpx = result.beadFemaleDepth * toMm * scale;

    const upperTopY = cy1 - throatPx * 0.8 - hHousePx;
    const upperBotY = cy1 - throatPx * 0.8;
    const upperPath = [
      `M ${cx1 - halfWpx} ${upperBotY}`,
      `L ${cx1 - bwPx / 2} ${upperBotY}`,
      `Q ${cx1} ${upperBotY + bdPx * 1.9} ${cx1 + bwPx / 2} ${upperBotY}`,
      `L ${cx1 + halfWpx} ${upperBotY}`,
      `L ${cx1 + halfWpx} ${upperTopY + tangHpx}`,
      `L ${cx1 + tangWpx / 2} ${upperTopY + tangHpx}`,
      `L ${cx1 + tangWpx / 2} ${upperTopY}`,
      `L ${cx1 - tangWpx / 2} ${upperTopY}`,
      `L ${cx1 - tangWpx / 2} ${upperTopY + tangHpx}`,
      `L ${cx1 - halfWpx} ${upperTopY + tangHpx}`,
      'Z',
    ].join(' ');

    const lowerTopY = cy1 + throatPx * 0.8;
    const lowerBotY = lowerTopY + hHousePx;
    const lowerPath = [
      `M ${cx1 - halfWpx} ${lowerTopY}`,
      `L ${cx1 - femWpx / 2} ${lowerTopY}`,
      `Q ${cx1} ${lowerTopY + femDpx * 1.9} ${cx1 + femWpx / 2} ${lowerTopY}`,
      `L ${cx1 + halfWpx} ${lowerTopY}`,
      `L ${cx1 + halfWpx} ${lowerBotY - tangHpx}`,
      `L ${cx1 + tangWpx / 2} ${lowerBotY - tangHpx}`,
      `L ${cx1 + tangWpx / 2} ${lowerBotY}`,
      `L ${cx1 - tangWpx / 2} ${lowerBotY}`,
      `L ${cx1 - tangWpx / 2} ${lowerBotY - tangHpx}`,
      `L ${cx1 - halfWpx} ${lowerBotY - tangHpx}`,
      'Z',
    ].join(' ');

    geometryMarkup = `
      <path d="${upperPath}" fill="#f1f5f9" stroke="#0f172a" stroke-width="1.6"/>
      <path d="${lowerPath}" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.6"/>
      <circle cx="${cx1}" cy="${upperTopY + tangHpx * 0.5}" r="${pinRpx.toFixed(1)}" fill="#ffffff" stroke="#2563eb" stroke-width="1.4"/>
      <circle cx="${cx1}" cy="${lowerBotY - tangHpx * 0.5}" r="${pinRpx.toFixed(1)}" fill="#ffffff" stroke="#2563eb" stroke-width="1.4"/>
    `;
  } else {
    const jawWpx = jawW * scale;
    const jawHpx = jawH * scale;
    const gapPx = Math.max(2.5, gap * scale);
    const thetaRad = (input.wedgeRampAngleDeg * Math.PI) / 180;
    const rampDropPx = Math.min(jawHpx * 0.62, jawWpx * Math.tan(thetaRad) * 0.55);
    const isStretch = input.jawAction === 'stretch';

    const upperTopY = cy1 - throatPx - hHousePx;
    const upperBotY = cy1 - throatPx;
    const lowerTopY = cy1 + throatPx;
    const lowerBotY = lowerTopY + hHousePx;

    const pocketMid = isStretch ? jawHpx * 0.35 : jawHpx * 0.45 + rampDropPx;
    const pocketSide = isStretch ? jawHpx * 0.35 + rampDropPx : jawHpx * 0.45;

    const upperHousePath = [
      `M ${cx1 - halfWpx} ${upperBotY}`,
      `L ${cx1 - halfWpx} ${upperTopY + tangHpx}`,
      `L ${cx1 - tangWpx / 2} ${upperTopY + tangHpx}`,
      `L ${cx1 - tangWpx / 2} ${upperTopY}`,
      `L ${cx1 + tangWpx / 2} ${upperTopY}`,
      `L ${cx1 + tangWpx / 2} ${upperTopY + tangHpx}`,
      `L ${cx1 + halfWpx} ${upperTopY + tangHpx}`,
      `L ${cx1 + halfWpx} ${upperBotY}`,
      `L ${cx1 + gapPx / 2 + jawWpx + 2} ${upperBotY}`,
      `L ${cx1 + gapPx / 2 + jawWpx + 2} ${upperBotY - pocketSide}`,
      `L ${cx1} ${upperBotY - pocketMid}`,
      `L ${cx1 - gapPx / 2 - jawWpx - 2} ${upperBotY - pocketSide}`,
      `L ${cx1 - gapPx / 2 - jawWpx - 2} ${upperBotY}`,
      'Z',
    ].join(' ');

    const lowerHousePath = [
      `M ${cx1 - halfWpx} ${lowerTopY}`,
      `L ${cx1 - halfWpx} ${lowerBotY - tangHpx}`,
      `L ${cx1 - tangWpx / 2} ${lowerBotY - tangHpx}`,
      `L ${cx1 - tangWpx / 2} ${lowerBotY}`,
      `L ${cx1 + tangWpx / 2} ${lowerBotY}`,
      `L ${cx1 + tangWpx / 2} ${lowerBotY - tangHpx}`,
      `L ${cx1 + halfWpx} ${lowerBotY - tangHpx}`,
      `L ${cx1 + halfWpx} ${lowerTopY}`,
      `L ${cx1 + gapPx / 2 + jawWpx + 2} ${lowerTopY}`,
      `L ${cx1 + gapPx / 2 + jawWpx + 2} ${lowerTopY + pocketSide}`,
      `L ${cx1} ${lowerTopY + pocketMid}`,
      `L ${cx1 - gapPx / 2 - jawWpx - 2} ${lowerTopY + pocketSide}`,
      `L ${cx1 - gapPx / 2 - jawWpx - 2} ${lowerTopY}`,
      'Z',
    ].join(' ');

    const jawInnerY = isStretch ? jawHpx * 0.52 : jawHpx * 0.52 + rampDropPx;
    const jawOuterY = isStretch ? jawHpx * 0.52 + rampDropPx : jawHpx * 0.52;

    const urJaw = `M ${cx1 + gapPx / 2} ${upperBotY + 2} L ${cx1 + gapPx / 2 + jawWpx} ${upperBotY + 2} L ${cx1 + gapPx / 2 + jawWpx} ${upperBotY + 2 - jawOuterY} L ${cx1 + gapPx / 2} ${upperBotY + 2 - jawInnerY} Z`;
    const ulJaw = `M ${cx1 - gapPx / 2} ${upperBotY + 2} L ${cx1 - gapPx / 2 - jawWpx} ${upperBotY + 2} L ${cx1 - gapPx / 2 - jawWpx} ${upperBotY + 2 - jawOuterY} L ${cx1 - gapPx / 2} ${upperBotY + 2 - jawInnerY} Z`;
    const lrJaw = `M ${cx1 + gapPx / 2} ${lowerTopY - 2} L ${cx1 + gapPx / 2 + jawWpx} ${lowerTopY - 2} L ${cx1 + gapPx / 2 + jawWpx} ${lowerTopY - 2 + jawOuterY} L ${cx1 + gapPx / 2} ${lowerTopY - 2 + jawInnerY} Z`;
    const llJaw = `M ${cx1 - gapPx / 2} ${lowerTopY - 2} L ${cx1 - gapPx / 2 - jawWpx} ${lowerTopY - 2} L ${cx1 - gapPx / 2 - jawWpx} ${lowerTopY - 2 + jawOuterY} L ${cx1 - gapPx / 2} ${lowerTopY - 2 + jawInnerY} Z`;

    geometryMarkup = `
      <path d="${upperHousePath}" fill="#f1f5f9" stroke="#0f172a" stroke-width="1.5"/>
      <path d="${lowerHousePath}" fill="#f1f5f9" stroke="#0f172a" stroke-width="1.5"/>
      <path d="${urJaw}" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.4"/>
      <path d="${ulJaw}" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.4"/>
      <path d="${lrJaw}" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.4"/>
      <path d="${llJaw}" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.4"/>
      <circle cx="${cx1}" cy="${upperTopY + tangHpx * 0.5}" r="${pinRpx.toFixed(1)}" fill="#ffffff" stroke="#2563eb" stroke-width="1.4"/>
      <circle cx="${cx1}" cy="${lowerBotY - tangHpx * 0.5}" r="${pinRpx.toFixed(1)}" fill="#ffffff" stroke="#2563eb" stroke-width="1.4"/>
    `;
  }

  const bomLines = result.bom
    .slice(0, 6)
    .map(
      (b, idx) =>
        `<text x="455" y="${125 + idx * 38}" font-family="monospace" font-size="11" fill="#0f172a">${b.itemNo}. ${b.partName} (×${b.qty})</text>
         <text x="468" y="${140 + idx * 38}" font-family="monospace" font-size="10" fill="#475569">${b.material} | Stock: ${b.rawStockSize} | ${b.toleranceSpec}</text>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="880" height="450" viewBox="0 0 880 450">
  <rect x="0" y="0" width="880" height="450" fill="#ffffff"/>
  <rect x="14" y="14" width="852" height="422" fill="none" stroke="#0f172a" stroke-width="1.5"/>
  <line x1="435" y1="14" x2="435" y2="436" stroke="#cbd5e1" stroke-width="1"/>
  <text x="30" y="38" font-family="sans-serif" font-size="14" font-weight="bold" fill="#0f172a">FORMMET SHOP BLUEPRINT — ${title}</text>
  <text x="30" y="55" font-family="monospace" font-size="11" fill="#475569">Cartridge: ${input.cartridgeWidth}×${input.cartridgeDepth}×${input.cartridgeHeight} ${unit} | Pin: Ø${input.drivePinDia} ${unit} | Target Sheet: ${input.targetSheetThickness} ${unit}</text>
  <line x1="${cx1 - halfWpx - 18}" y1="${cy1}" x2="${cx1 + halfWpx + 18}" y2="${cy1}" stroke="#94a3b8" stroke-width="1" stroke-dasharray="4,3"/>
  ${geometryMarkup}
  <text x="30" y="400" font-family="monospace" font-size="11" fill="#1e293b">Ram Force: ${result.recommendedRamForceKN} kN (${result.recommendedRamForceTons} US Tons) | Fit: ${result.slidingFitClearance}</text>
  <text x="30" y="418" font-family="monospace" font-size="11" fill="#1e293b">Heat Treat: ${result.heatTreatJaw.alloyName} -> ${result.heatTreatJaw.targetHrc} (${result.heatTreatJaw.quenchMedium})</text>
  <text x="455" y="42" font-family="sans-serif" font-size="13" font-weight="bold" fill="#0f172a">MACHINING STOCK &amp; HARDWARE BOM</text>
  <text x="455" y="62" font-family="monospace" font-size="11" fill="#475569">Depth (Z): ${(D / toMm).toFixed(2)} ${unit} | Total Mass: ${formatMass(result.totalFinishedMassKg, unit, 2)}</text>
  <line x1="455" y1="80" x2="845" y2="80" stroke="#cbd5e1" stroke-width="1"/>
  ${bomLines}
  <text x="455" y="385" font-family="monospace" font-size="10" fill="#475569">Austenitize: ${result.heatTreatJaw.austenitizeC}</text>
  <text x="455" y="402" font-family="monospace" font-size="10" fill="#475569">Temper: ${result.heatTreatJaw.temperSchedule}</text>
  <text x="455" y="419" font-family="monospace" font-size="10" fill="#2563eb">FormMet Fabrication Engineering Suite</text>
</svg>`;
}

export function exportToolMakingBlueprintSVG(
  input: ToolMakingInput,
  result: ToolMakingResult,
  unit: UnitSystem
) {
  const svg = buildToolMakingBlueprintSVGString(input, result, unit);
  triggerDownload(
    `${getToolSlug(input)}-blueprint.svg`,
    svg,
    'image/svg+xml;charset=utf-8'
  );
}

export function buildToolMakingCadDocument(
  input: ToolMakingInput,
  result: ToolMakingResult,
  unit: UnitSystem
): CadDocument {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMet Tool Making Suite';
  }

  const cam = createStandardCamDxfLayers(doc);
  const outlineLayer = cam.geometry;
  const boreLayer = cam.geometry;
  const centerLayer = cam.centerlines;
  const textLayer = cam.text;

  const W = input.cartridgeWidth;
  const H = result.housingBlockHeight;
  const tangW = Math.max(input.drivePinDia * 1.9, W * 0.44);
  const tangH = H * 0.38;

  const addPoly = (pts: Array<[number, number]>, layer: Layer) => {
    const poly = new LwPolyline();
    poly.layer = layer;
    poly.isClosed = true;
    for (const [x, y] of pts) {
      poly.vertices.push(new LwPolylineVertex(new XY(x, y)));
    }
    doc.entities?.add(poly);
  };

  const addCirclePoly = (radius: number, segs: number, layer: Layer) => {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push([Math.cos(a) * radius, Math.sin(a) * radius]);
    }
    addPoly(pts, layer);
  };

  if (result.extendedSummary) {
    appendExtendedDXFEntities(
      doc,
      result.extendedSummary,
      unit,
      outlineLayer,
      boreLayer,
      textLayer,
      addPoly,
      centerLayer
    );
  } else if (input.toolId === 't-slot-clamps' && result.tslotSummary) {
    const ts = result.tslotSummary;
    const ha = ts.slotThroatA * 0.5;
    const hb = ts.slotUndercutWidthB * 0.5;
    const pad = hb * 1.4;
    // Table T-slot pocket profile
    addPoly(
      [
        [-hb - pad, -ts.slotTotalDepthH - 12],
        [hb + pad, -ts.slotTotalDepthH - 12],
        [hb + pad, 0],
        [ha, 0],
        [ha, -ts.slotLandHeightC],
        [hb, -ts.slotLandHeightC],
        [hb, -ts.slotTotalDepthH],
        [-hb, -ts.slotTotalDepthH],
        [-hb, -ts.slotLandHeightC],
        [-ha, -ts.slotLandHeightC],
        [-ha, 0],
        [-hb - pad, 0],
      ],
      boreLayer
    );

    // Machined T-Nut profile positioned inside slot (offset +3x height upward so machinist can cut directly)
    const nha = ts.tnutNeckWidth * 0.5;
    const nhb = ts.tnutWingWidth * 0.5;
    const nutY0 = ts.slotTotalDepthH * 0.5;
    addPoly(
      [
        [-nhb, nutY0],
        [nhb, nutY0],
        [nhb, nutY0 + ts.tnutWingHeight],
        [nha, nutY0 + ts.tnutWingHeight],
        [nha, nutY0 + ts.tnutTotalHeight],
        [-nha, nutY0 + ts.tnutTotalHeight],
        [-nha, nutY0 + ts.tnutWingHeight],
        [-nhb, nutY0 + ts.tnutWingHeight],
      ],
      outlineLayer
    );

    const cl = new Line(
      new XYZ(0, -ts.slotTotalDepthH - 16, 0),
      new XYZ(0, nutY0 + ts.tnutTotalHeight + 10, 0)
    );
    cl.layer = centerLayer;
    doc.entities?.add(cl);

    const label = new TextEntity(
      `FormMet T-NUT & SLOT (${ts.studThreadLabel} | Neck ${ts.tnutNeckWidth} x Wing ${ts.tnutWingWidth} ${unit})`
    );
    label.insertPoint = new XYZ(-hb - pad, -ts.slotTotalDepthH - 22, 0);
    label.height = Math.max(unit === 'in' ? 0.1 : 2.5, ts.slotUndercutWidthB * 0.12);
    label.layer = textLayer;
    doc.entities?.add(label);
  } else if (input.toolId === 'broaching-guide' && result.broachSummary) {
    const bs = result.broachSummary;
    const hubOd = Math.max(
      bs.broachType === 'keyway'
        ? (input.broachBoreDia ?? (unit === 'in' ? 1 : 25.4)) * 1.4
        : bs.flatSize * 1.6,
      input.broachHubOD ?? (unit === 'in' ? 1.75 : 42)
    );
    addCirclePoly(hubOd * 0.5, 72, outlineLayer);
    addCirclePoly(bs.recommendedPilotDia * 0.5, 64, boreLayer);

    if (bs.broachType === 'square-hole') {
      const hs = bs.flatSize * 0.5;
      addPoly(
        [
          [-hs, -hs],
          [hs, -hs],
          [hs, hs],
          [-hs, hs],
        ],
        outlineLayer
      );
    } else if (bs.broachType === 'hex-hole') {
      const rHex = bs.flatSize / Math.sqrt(3);
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        pts.push([Math.cos(a) * rHex, Math.sin(a) * rHex]);
      }
      addPoly(pts, outlineLayer);
    } else {
      const r = (input.broachBoreDia ?? (unit === 'in' ? 1 : 25.4)) * 0.5;
      const hw = Math.min(r * 0.9, (input.broachKeyWidth ?? (unit === 'in' ? 0.25 : 6)) * 0.5);
      const kd = input.broachKeyDepth ?? (unit === 'in' ? 0.125 : 2.8);
      const yChord = Math.sqrt(Math.max(0, r * r - hw * hw));
      const startA = Math.atan2(yChord, hw);
      const endA = Math.PI - startA;
      const pts: Array<[number, number]> = [
        [hw, yChord],
        [hw, r + kd],
        [-hw, r + kd],
        [-hw, yChord],
      ];
      const arcSegs = 56;
      for (let i = 1; i < arcSegs; i++) {
        const a = endA + (i / arcSegs) * (Math.PI * 2 - (endA - startA));
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      addPoly(pts, outlineLayer);
    }

    const clH = new Line(new XYZ(-hubOd * 0.65, 0, 0), new XYZ(hubOd * 0.65, 0, 0));
    clH.layer = centerLayer;
    const clV = new Line(new XYZ(0, -hubOd * 0.65, 0), new XYZ(0, hubOd * 0.65, 0));
    clV.layer = centerLayer;
    doc.entities?.add(clH);
    doc.entities?.add(clV);

    const label = new TextEntity(
      `FormMet BROACHING ${bs.broachType.toUpperCase()} | Pilot ${bs.nearestMetricDrill} (${bs.nearestFractionalDrill})`
    );
    label.insertPoint = new XYZ(-hubOd * 0.55, -hubOd * 0.72, 0);
    label.height = Math.max(unit === 'in' ? 0.1 : 2.5, hubOd * 0.055);
    label.layer = textLayer;
    doc.entities?.add(label);
  } else if (input.toolId === 'sheet-metal-folder' && result.sheetFolderSummary) {
    const sf = result.sheetFolderSummary;
    const fingerW = unit === 'in' ? 4.0 : 100.0;
    const fingerH = unit === 'in' ? 2.2 : 55.0;
    const bevelInset = unit === 'in' ? 0.9 : 22.0;
    // 45 deg Beveled Clamping Finger side/nose profile
    addPoly(
      [
        [0, 0],
        [fingerW, 0],
        [fingerW, fingerH * 0.35],
        [fingerW - bevelInset, fingerH],
        [0, fingerH],
      ],
      outlineLayer
    );
    // Hinge Ear Lug offset right
    const earX = fingerW * 1.35;
    const earW = unit === 'in' ? 2.5 : 65.0;
    const earH = unit === 'in' ? 2.5 : 65.0;
    const pinR = (input.folderHingePinDia ?? (unit === 'in' ? 0.625 : 16)) * 0.5;
    addPoly(
      [
        [earX, 0],
        [earX + earW, 0],
        [earX + earW, earH],
        [earX, earH],
      ],
      outlineLayer
    );
    const pinPts: Array<[number, number]> = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      pinPts.push([earX + earW * 0.65 + Math.cos(a) * pinR, earH * 0.75 + Math.sin(a) * pinR]);
    }
    addPoly(pinPts, boreLayer);

    const label = new TextEntity(
      `FormMet FOLDER FINGER & HINGE EAR (${sf.bendWidth} ${unit} | Setback ${sf.setbackOffset} ${unit})`
    );
    label.insertPoint = new XYZ(0, -fingerH * 0.35, 0);
    label.height = Math.max(unit === 'in' ? 0.12 : 3.2, fingerW * 0.04);
    label.layer = textLayer;
    doc.entities?.add(label);
  } else if (input.toolId === 'ring-roller' && result.ringRollerSummary) {
    const rr = result.ringRollerSummary;
    const span = rr.lowerRollSpan;
    const plateW = span + (unit === 'in' ? 4.8 : 120);
    const plateH = unit === 'in' ? 8.2 : 210;
    // Open-Top Stepped Laser/Plasma Cheek Plate Outline (low shoulders clear rolled rings; center tower holds pinch slide)
    const shoulderH = plateH * 0.5;
    const towerHalfW = Math.max(rr.shaftDia * 1.45, rr.rollOD * 0.42);
    const flareHalfW = Math.min(span * 0.36, towerHalfW + rr.rollOD * 0.28);
    addPoly(
      [
        [-plateW * 0.5, 0],
        [plateW * 0.5, 0],
        [plateW * 0.5, shoulderH],
        [flareHalfW, shoulderH],
        [towerHalfW, shoulderH + plateH * 0.14],
        [towerHalfW, plateH],
        [-towerHalfW, plateH],
        [-towerHalfW, shoulderH + plateH * 0.14],
        [-flareHalfW, shoulderH],
        [-plateW * 0.5, shoulderH],
      ],
      outlineLayer
    );
    // Lower shaft bores at +/- span/2
    const shaftR = rr.shaftDia * 0.5;
    const lowY = plateH * 0.28;
    for (const sx of [-span * 0.5, span * 0.5]) {
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        pts.push([sx + Math.cos(a) * shaftR, lowY + Math.sin(a) * shaftR]);
      }
      addPoly(pts, boreLayer);
    }
    // Vertical pinch guide slot in center tower
    const slotHalfW = shaftR * 1.12;
    addPoly(
      [
        [-slotHalfW, shoulderH + plateH * 0.04],
        [slotHalfW, shoulderH + plateH * 0.04],
        [slotHalfW, plateH * 0.9],
        [-slotHalfW, plateH * 0.9],
      ],
      boreLayer
    );

    const label = new TextEntity(
      `FormMet OPEN-TOP 3-ROLL CHEEK PLATE (Span ${span} ${unit} | Shaft Dia ${rr.shaftDia} ${unit})`
    );
    label.insertPoint = new XYZ(-plateW * 0.5, -plateH * 0.12, 0);
    label.height = Math.max(unit === 'in' ? 0.15 : 4.0, plateW * 0.03);
    label.layer = textLayer;
    doc.entities?.add(label);
  } else if (input.toolId === 'english-wheel' && result.englishWheelSummary) {
    const ew = result.englishWheelSummary;
    const gussetLeg = (input.wheelSpineSize ?? (unit === 'in' ? 4.0 : 100)) * 1.4;
    // Inner Throat Corner Triangular Reinforcement Gusset (×4 cut)
    addPoly(
      [
        [0, 0],
        [gussetLeg, 0],
        [0, gussetLeg],
      ],
      outlineLayer
    );
    // Clevis Fork Plate Profile shifted right
    const fx = gussetLeg * 1.35;
    const fw = ew.upperWheelDia * 0.42;
    const fh = ew.upperWheelDia * 0.72;
    const axleR = (unit === 'in' ? 0.394 : 10.0);
    addPoly(
      [
        [fx, 0],
        [fx + fw, 0],
        [fx + fw, fh],
        [fx, fh],
      ],
      outlineLayer
    );
    const axlePts: Array<[number, number]> = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      axlePts.push([fx + fw * 0.5 + Math.cos(a) * axleR, fh * 0.3 + Math.sin(a) * axleR]);
    }
    addPoly(axlePts, boreLayer);

    const label = new TextEntity(
      `FormMet ENGLISH WHEEL GUSSET & FORK (Throat ${ew.throatDepth}x${ew.throatHeight} ${unit})`
    );
    label.insertPoint = new XYZ(0, -gussetLeg * 0.18, 0);
    label.height = Math.max(unit === 'in' ? 0.14 : 3.5, gussetLeg * 0.05);
    label.layer = textLayer;
    doc.entities?.add(label);
  } else if (input.toolId === 'tube-notcher' && result.tubeNotcherSummary) {
    const tn = result.tubeNotcherSummary;
    const qR = unit === 'in' ? 5.0 : 128.0;
    const pivotR = unit === 'in' ? 0.25 : 6.5;
    const drawQuadrant = (ox: number, titleText: string) => {
      // Laser-cut outer sector (-10° to 100°) so bolt lands remain solid across full 0°–90° arc slot
      const quadPts: Array<[number, number]> = [[ox, 0]];
      for (let i = 0; i <= 28; i++) {
        const a = ((-10 + (i / 28) * 110) * Math.PI) / 180;
        quadPts.push([ox + Math.cos(a) * qR, Math.sin(a) * qR]);
      }
      addPoly(quadPts, outlineLayer);

      // Pivot Pin Bore
      const pivPts: Array<[number, number]> = [];
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        pivPts.push([
          ox + qR * 0.22 + Math.cos(a) * pivotR,
          qR * 0.22 + Math.sin(a) * pivotR,
        ]);
      }
      addPoly(pivPts, boreLayer);

      // Full 0° to 90° Curved Locking Arc Slot
      const rSlotIn = qR * 0.68;
      const rSlotOut = qR * 0.78;
      const slotPts: Array<[number, number]> = [];
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * (Math.PI / 2);
        slotPts.push([ox + Math.cos(a) * rSlotOut, Math.sin(a) * rSlotOut]);
      }
      for (let i = 24; i >= 0; i--) {
        const a = (i / 24) * (Math.PI / 2);
        slotPts.push([ox + Math.cos(a) * rSlotIn, Math.sin(a) * rSlotIn]);
      }
      addPoly(slotPts, boreLayer);

      const label = new TextEntity(titleText);
      label.insertPoint = new XYZ(ox, -qR * 0.22, 0);
      label.height = Math.max(unit === 'in' ? 0.12 : 3.2, qR * 0.042);
      label.layer = textLayer;
      doc.entities?.add(label);
    };

    drawQuadrant(
      0,
      `FormMet 0-90 DEG SWIVEL QUADRANT (${tn.cutAngleDeg} deg | Spindle Dia ${tn.spindleDia} ${unit})`
    );
    if (tn.compoundEnabled) {
      drawQuadrant(
        qR * 1.45,
        `FormMet 0-90 DEG COMPOUND PITCH QUADRANT (${tn.compoundAngleDeg} deg Tilt | Eff ${tn.effectiveCompoundAngleDeg} deg)`
      );
    }

    // Clamp Hardware Template Plate (Upright + Crossbar or U-Bolt Base Flange)
    const cx = tn.compoundEnabled ? qR * 2.9 : qR * 1.45;
    const plateW = (tn.maxTubeOD * 1.65) || (unit === 'in' ? 3.5 : 90);
    const plateH = unit === 'in' ? 3.75 : 95;
    addPoly(
      [
        [cx, 0],
        [cx + plateW, 0],
        [cx + plateW, plateH],
        [cx, plateH],
      ],
      outlineLayer
    );
    const holeR = unit === 'in' ? 0.21 : 5.5;
    const holeOffsets: Array<[number, number]> =
      tn.clampStyle === 'twin-ubolt-cradle'
        ? [
            [cx + plateW * 0.22, plateH * 0.25],
            [cx + plateW * 0.78, plateH * 0.25],
            [cx + plateW * 0.22, plateH * 0.75],
            [cx + plateW * 0.78, plateH * 0.75],
          ]
        : [
            [cx + plateW * 0.16, plateH * 0.5],
            [cx + plateW * 0.5, plateH * 0.5],
            [cx + plateW * 0.84, plateH * 0.5],
          ];
    holeOffsets.forEach(([hx, hy]) => {
      const hPts: Array<[number, number]> = [];
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        hPts.push([hx + Math.cos(a) * holeR, hy + Math.sin(a) * holeR]);
      }
      addPoly(hPts, boreLayer);
    });
    const clampLabel = new TextEntity(
      `CLAMP PLATE (${tn.clampStyleLabel} | Clear +${tn.clampClearanceToSaw} ${unit})`
    );
    clampLabel.insertPoint = new XYZ(cx, -qR * 0.22, 0);
    clampLabel.height = Math.max(unit === 'in' ? 0.12 : 3.2, qR * 0.04);
    clampLabel.layer = textLayer;
    doc.entities?.add(clampLabel);
  } else {
    // Lower block outline
    addPoly(
      [
        [-W * 0.5, 0],
        [W * 0.5, 0],
        [W * 0.5, H - tangH],
        [tangW * 0.5, H - tangH],
        [tangW * 0.5, H],
        [-tangW * 0.5, H],
        [-tangW * 0.5, H - tangH],
        [-W * 0.5, H - tangH],
      ],
      outlineLayer
    );

    // Upper block outline shifted up
    const offset = H + input.targetSheetThickness * 3;
    addPoly(
      [
        [-W * 0.5, offset],
        [W * 0.5, offset],
        [W * 0.5, offset + H - tangH],
        [tangW * 0.5, offset + H - tangH],
        [tangW * 0.5, offset + H],
        [-tangW * 0.5, offset + H],
        [-tangW * 0.5, offset + H - tangH],
        [-W * 0.5, offset + H - tangH],
      ],
      outlineLayer
    );

    // Centerlines
    const cl = new Line(
      new XYZ(0, -tangH * 0.5, 0),
      new XYZ(0, offset + H + tangH * 0.5, 0)
    );
    cl.layer = centerLayer;
    doc.entities?.add(cl);

    const label = new TextEntity(
      `FormMet ${getToolSlug(input).toUpperCase()} (${W}x${input.cartridgeDepth} ${unit})`
    );
    label.insertPoint = new XYZ(-W * 0.5, -tangH * 0.9, 0);
    label.height = Math.max(unit === 'in' ? 0.12 : 3.0, W * 0.06);
    label.layer = textLayer;
    doc.entities?.add(label);
  }

  return doc;
}

export function buildToolMakingDXFString(
  input: ToolMakingInput,
  result: ToolMakingResult,
  unit: UnitSystem
): string {
  const doc = buildToolMakingCadDocument(input, result, unit);
  const chunks: string[] = [];
  DxfWriter.writeToStream(
    {
      write(chunk: string) {
        chunks.push(chunk);
      },
    },
    doc,
    false
  );
  return chunks.join('');
}

export function buildToolMakingAIBytes(
  input: ToolMakingInput,
  result: ToolMakingResult,
  unit: UnitSystem
): Uint8Array {
  const doc = buildToolMakingCadDocument(input, result, unit);
  return buildAiBytesFromCadDocument(doc, unit, `FormMet ${getToolSlug(input).toUpperCase()}`);
}

export function exportToolMakingDXF(
  input: ToolMakingInput,
  result: ToolMakingResult,
  unit: UnitSystem
) {
  triggerDownload(
    `${getToolSlug(input)}-2d.dxf`,
    buildToolMakingDXFString(input, result, unit),
    'application/dxf;charset=utf-8'
  );
}

export function exportToolMakingAI(
  input: ToolMakingInput,
  result: ToolMakingResult,
  unit: UnitSystem
) {
  triggerAiDownload(
    `${getToolSlug(input)}-2d.ai`,
    buildToolMakingAIBytes(input, result, unit)
  );
}

export function exportToolMakingCSV(
  input: ToolMakingInput,
  result: ToolMakingResult,
  unit: UnitSystem
) {
  const bs = result.broachSummary;
  const ts = result.tslotSummary;
  const sf = result.sheetFolderSummary;
  const rr = result.ringRollerSummary;
  const ew = result.englishWheelSummary;
  const tn = result.tubeNotcherSummary;
  const ext = result.extendedSummary;
  const headerMeta =
    ext
      ? [
          `# FormMet ${ext.title} Fabrication Schedule (${unit})`,
          `# Subtitle,${ext.subtitle}`,
          `# Summary,${ext.exportSummary}`,
          ...ext.specs.map((s) => `# ${s.label},${s.value}`),
          `# Shop Note,${ext.shopNote}`,
        ]
      : input.toolId === 'sheet-metal-folder' && sf
      ? [
          `# FormMet Sheet Metal Folder Fabrication Schedule (${unit})`,
          `# Style,${sf.folderStyle}`,
          `# Capacity,${sf.bendWidth} x ${sf.maxSheetThickness} ${unit} (${sf.materialLabel})`,
          `# Beams,Bed: ${sf.bedBeamSpec} | Leaf: ${sf.leafBeamSpec}`,
          `# Rigidity Brace,${sf.braceSpec}`,
          `# Deflection,Leaf ${sf.leafCenterDeflection} ${unit} (vs ${sf.untrussedDeflection} unbraced) | Clamp ${sf.clampCenterDeflection} ${unit} (vs ${sf.unbracedClampDeflection} unbraced)`,
          `# Clamping Fingers,${sf.fingerLayoutLabel} | Min ${sf.minFingerWidth} ${unit}`,
          `# Finger Clamping,${sf.fingerClampingNote}`,
        ]
      : input.toolId === 'ring-roller' && rr
        ? [
            `# FormMet 3-Roll Pyramid Ring Roller Schedule (${unit})`,
            `# Profile Mode,${rr.profileMode}`,
            `# Geometry,Span ${rr.lowerRollSpan} ${unit} | Roll OD ${rr.rollOD} ${unit} | Shaft ${rr.shaftDia} ${unit}`,
            `# Min Ring OD,${rr.minAchievableRingDia} ${unit} (${rr.recommendedPasses} passes)`,
            `# Mechanical Check,Pinch ${rr.pinchForceKN} kN | Shaft FOS ${rr.shaftBendingSafety}x | Crank ${rr.crankTorqueNm} Nm`,
            `# Drive & Bearings,${rr.sprocketSpec} | ${rr.bearingSpec}`,
          ]
        : input.toolId === 'english-wheel' && ew
          ? [
              `# FormMet Modular English Wheel C-Frame Schedule (${unit})`,
              `# Frame Type,${ew.frameType}`,
              `# Throat & Spine,${ew.throatDepth} x ${ew.throatHeight} ${unit} | ${ew.spineSectionSpec}`,
              `# Rigidity Check,Tip Deflection ${ew.frameTipDeflection} ${unit} (${ew.deflectionRating})`,
              `# Rollers,${ew.totalWheelCount} total | Upper ${ew.upperWheelDia}x${ew.upperWheelWidth} ${unit} | Anvils ${ew.anvilRadiiSetLabel}`,
              `# Active Station & Options,${ew.activeStationLabel}${ew.yokeIndexed90 ? ' (90 deg Sideways)' : ''} | Enabled: ${ew.enabledOptionLabels.length > 0 ? ew.enabledOptionLabels.join('; ') : 'Basic Planishing Only'}`,
            ]
          : input.toolId === 'tube-notcher' && tn
            ? [
                `# FormMet 0-90 Deg Compound Hole-Saw Tube Notcher Schedule (${unit})`,
                `# Capacity & Angles,${tn.vClampCapacityLabel} | Swivel ${tn.cutAngleDeg} deg | ${tn.compoundEnabled ? `Compound Pitch ${tn.compoundAngleDeg} deg` : 'Level 0 deg'} | True 3D Cut ${tn.effectiveCompoundAngleDeg} deg (Notch ${tn.notchLengthAlongAxis} ${unit})`,
                `# V-Clamp & Anti-Roll,${tn.clampStyleLabel} | Load ${tn.clampForceKN} kN | SF ${tn.clampSafetyFactor}x | Clearance +${tn.clampClearanceToSaw} ${unit}`,
                `# Spindle & Bearings,Dia ${tn.spindleDia} ${unit} 4140 | ${tn.bearingSpec}`,
                `# Hole-Saw Speeds,Steel ${tn.recommendedHoleSawRpmSteel} RPM | Aluminum ${tn.recommendedHoleSawRpmAlu} RPM`,
              ]
            : input.toolId === 't-slot-clamps' && ts
      ? [
          `# FormMet T-Slot Workholding Clamp & T-Nut Schedule (${unit})`,
          `# Clamp Style,${ts.clampStyle}`,
          `# Table Standard,${ts.tableStandardLabel}`,
          `# T-Nut Machined Dimensions (${unit}),Neck ${ts.tnutNeckWidth} x Wing ${ts.tnutWingWidth} x H ${ts.tnutTotalHeight} x L ${ts.tnutLength}`,
          `# Clamping Forces,Stud ${ts.studAxialTensionKN} kN | Horizontal Bite ${ts.horizontalEdgeBiteKN} kN | Pull-Down ${ts.verticalPulldownForceKN} kN`,
          `# Safety Factor vs Cut,${ts.safetyFactorVsCut}x (${ts.safeCuttingResistanceKN} kN safe resistance)`,
        ]
      : input.toolId === 'broaching-guide' && bs
        ? [
            `# FormMet Broaching & Shim Pass Schedule (${unit})`,
            `# Broach Type,${bs.broachType}`,
            `# Recommended Pilot Drill,${bs.nearestMetricDrill} / ${bs.nearestFractionalDrill} (Target Dia ${bs.recommendedPilotDia} ${unit})`,
            `# Target Check Dimension,${bs.broachType === 'keyway' ? `Caliper Bore-to-Roof M = ${bs.caliperBoreToKeyRoof} ${unit}` : `Corner Diagonal = ${bs.diagonalSize} ${unit}`}`,
            `# Peak Arbor Press Force,${bs.peakArborForceKN} kN (${bs.peakArborForceTons} US Tons)`,
          ]
        : [
            `# FormMet Tool Making Fabrication Schedule (${unit})`,
            `# Tool,${getToolSlug(input)}`,
            `# Cartridge Envelope (${unit}),${input.cartridgeWidth} x ${input.cartridgeDepth} x ${input.cartridgeHeight}`,
            `# Drive Pin (${unit}),Dia ${input.drivePinDia} (${result.pinFitSpec})`,
            `# Target Sheet Thickness (${unit}),${input.targetSheetThickness}`,
            `# Recommended Ram Force,${result.recommendedRamForceKN} kN (${result.recommendedRamForceTons} US Tons)`,
            `# Heat Treat (Working Faces),${result.heatTreatJaw.alloyName} | ${result.heatTreatJaw.targetHrc} | ${result.heatTreatJaw.austenitizeC} -> ${result.heatTreatJaw.quenchMedium}`,
          ];

  const shimRows =
    bs?.passes.map((p) =>
      [
        'SHIM_PASS',
        `Pass #${p.passNumber}`,
        `"${p.label.replace(/"/g, '""')}"`,
        1,
        `"${p.shimStackLabel}"`,
        `"Shim +${p.shimAdded} ${unit} / Cut ${p.cutDepthThisPass} ${unit}"`,
        `"Caliper ${p.caliperCheckDim} ${unit}"`,
        `"Est. Force ${p.passForceKN} kN (${p.passForceTons} US Tons)"`,
      ].join(',')
    ) ?? [];

  const lines: string[] = [
    ...headerMeta,
    '',
    'SECTION,Item/Op,Name,Qty/Machine,Material/Workholding,Raw_Stock/Datum,Finished_Spec,Notes',
    ...shimRows,
    ...result.bom.map((b) =>
      [
        'BOM',
        b.itemNo,
        `"${b.partName.replace(/"/g, '""')}"`,
        b.qty,
        `"${b.material.replace(/"/g, '""')}"`,
        `"${b.rawStockSize.replace(/"/g, '""')}"`,
        `"${b.finishedSize.replace(/"/g, '""')}"`,
        `"${b.toleranceSpec} | ${b.notes.replace(/"/g, '""')}"`,
      ].join(',')
    ),
    ...result.machiningOps.map((op) =>
      [
        'MACHINING_OP',
        op.opNumber,
        `"${op.operation.replace(/"/g, '""')}"`,
        `"${op.machine.replace(/"/g, '""')}"`,
        `"${op.workholding.replace(/"/g, '""')}"`,
        `"${op.datumAndTolerance.replace(/"/g, '""')}"`,
        '',
        `"${op.instruction.replace(/"/g, '""')}"`,
      ].join(',')
    ),
  ];

  triggerDownload(
    `${getToolSlug(input)}-bom-ops.csv`,
    lines.join('\n'),
    'text/csv;charset=utf-8'
  );
}

export function exportToolMakingSheetHTML(
  input: ToolMakingInput,
  result: ToolMakingResult,
  unit: UnitSystem
) {
  const svg = buildToolMakingBlueprintSVGString(input, result, unit);
  const bs = result.broachSummary;
  const bomRows = result.bom
    .map(
      (b) =>
        `<tr><td>${b.itemNo}</td><td><strong>${b.partName}</strong></td><td>${b.qty}</td><td>${b.material}</td><td>${b.rawStockSize}</td><td>${b.finishedSize}</td><td>${b.toleranceSpec}</td></tr>`
    )
    .join('');
  const opRows = result.machiningOps
    .map(
      (op) =>
        `<tr><td><strong>${op.opNumber}</strong></td><td>${op.operation}</td><td>${op.machine}</td><td>${op.datumAndTolerance}</td><td>${op.instruction}</td></tr>`
    )
    .join('');

  const shimSection =
    bs && bs.passes.length > 0
      ? `<h2>Pass-by-Pass Shim Thickness &amp; Caliper Check Schedule</h2>
         <table><thead><tr><th>Pass</th><th>Stage</th><th>Shim Added</th><th>Total Shim Stack</th><th>Cut / Pass</th><th>Caliper Check (${unit})</th><th>Est. Force</th></tr></thead><tbody>${bs.passes
           .map(
             (p) =>
               `<tr><td><strong>#${p.passNumber}</strong></td><td>${p.label}</td><td>${p.shimAdded === 0 ? '—' : `+${p.shimAdded} ${unit}`}</td><td><strong>${p.shimStackLabel}</strong></td><td>${p.cutDepthThisPass} ${unit}</td><td><strong>${p.caliperCheckDim} ${unit}</strong></td><td>${p.passForceKN} kN (${p.passForceTons}T)</td></tr>`
           )
           .join('')}</tbody></table>`
      : '';

  const ts = result.tslotSummary;
  const sf = result.sheetFolderSummary;
  const rr = result.ringRollerSummary;
  const ew = result.englishWheelSummary;
  const tn = result.tubeNotcherSummary;
  const ext = result.extendedSummary;
  const subtitle =
    ext
      ? `Tool: ${ext.title} · ${ext.exportSummary} · ${ext.subtitle}`
      : input.toolId === 'sheet-metal-folder' && sf
      ? `Tool: ${getToolSlug(input).toUpperCase()} · Span ${sf.bendWidth}×${sf.maxSheetThickness} ${unit} · ${sf.braceSpec} · Leaf Bow ${sf.leafCenterDeflection} ${unit} · Clamp Bow ${sf.clampCenterDeflection} ${unit}`
      : input.toolId === 'ring-roller' && rr
        ? `Tool: ${getToolSlug(input).toUpperCase()} · Min Ring Ø${rr.minAchievableRingDia} ${unit} · Pinch ${rr.pinchForceKN} kN · Shaft FOS ${rr.shaftBendingSafety}×`
        : input.toolId === 'english-wheel' && ew
          ? `Tool: ${getToolSlug(input).toUpperCase()} · Throat ${ew.throatDepth}×${ew.throatHeight} ${unit} · ${ew.totalWheelCount} Rollers · Station: ${ew.activeStationLabel}${ew.enabledOptions.length > 0 ? ` · +${ew.enabledOptions.length} Modular Kits` : ' · Basic'}`
          : input.toolId === 'tube-notcher' && tn
            ? `Tool: ${getToolSlug(input).toUpperCase()} · ${tn.cutAngleDeg}° Swivel${tn.compoundEnabled ? ` + ${tn.compoundAngleDeg}° Pitch` : ''} · True ${tn.effectiveCompoundAngleDeg}° · ${tn.clampStyleLabel} (SF ${tn.clampSafetyFactor}×) · Steel ${tn.recommendedHoleSawRpmSteel} RPM`
            : input.toolId === 't-slot-clamps' && ts
      ? `Tool: ${getToolSlug(input).toUpperCase()} · ${ts.tableStandardLabel} · Horizontal Bite: ${ts.horizontalEdgeBiteKN} kN · Pull-Down: ${ts.verticalPulldownForceKN} kN`
      : input.toolId === 'broaching-guide' && bs
        ? `Tool: ${getToolSlug(input).toUpperCase()} · Pilot: ${bs.nearestMetricDrill} (${bs.nearestFractionalDrill}) · Peak Force: ${bs.peakArborForceKN} kN (${bs.peakArborForceTons} Tons)`
        : `Tool: ${getToolSlug(input).toUpperCase()} · Cartridge: ${input.cartridgeWidth}×${input.cartridgeDepth}×${input.cartridgeHeight} ${unit} · Ram Force: ${result.recommendedRamForceKN} kN (${result.recommendedRamForceTons} Tons)`;

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>FormMet Tool Making Shop Sheet</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 24px; line-height: 1.4; }
  h1 { font-size: 18px; margin: 0 0 4px; }
  h2 { font-size: 14px; margin: 18px 0 8px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 14px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
  th { background: #f8fafc; font-weight: 600; }
  .svg-wrap { margin: 12px 0; max-width: 100%; }
  @media print { body { margin: 10mm; } }
</style>
</head>
<body>
  <h1>FormMet Tool Making — Shop Fabrication &amp; Setup Sheet</h1>
  <div style="font-size:12px;color:#475569;margin-bottom:10px;">${subtitle}</div>
  <div class="svg-wrap">${svg}</div>
  ${shimSection}
  <h2>Machining Stock &amp; Hardware BOM</h2>
  <table><thead><tr><th>#</th><th>Component</th><th>Qty</th><th>Material</th><th>Raw Stock</th><th>Finished</th><th>Tolerance</th></tr></thead><tbody>${bomRows}</tbody></table>
  <h2>Machining Operations Sequence</h2>
  <table><thead><tr><th>Op</th><th>Operation</th><th>Machine</th><th>Datum / Tolerance</th><th>Shop Instructions</th></tr></thead><tbody>${opRows}</tbody></table>
  <script>window.onload = () => window.print();</script>
</body>
</html>`;

  triggerDownload(
    `${getToolSlug(input)}-shop-sheet.html`,
    html,
    'text/html;charset=utf-8'
  );
}

export function exportToolMakingCadQuery(
  input: ToolMakingInput,
  result: ToolMakingResult,
  tol: ParametricToolingTolerances = DEFAULT_PARAMETRIC_TOLERANCES
) {
  const { filename, content } = generateToolMakingCadQueryScript(input, result, tol);
  triggerDownload(filename, content, 'text/x-python;charset=utf-8');
}

export function exportToolMakingOpenScad(
  input: ToolMakingInput,
  result: ToolMakingResult,
  tol: ParametricToolingTolerances = DEFAULT_PARAMETRIC_TOLERANCES
) {
  const { filename, content } = generateToolMakingOpenScadScript(input, result, tol);
  triggerDownload(filename, content, 'text/plain;charset=utf-8');
}
