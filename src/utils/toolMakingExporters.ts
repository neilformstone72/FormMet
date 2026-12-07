import {
  ACadVersion,
  CadDocument,
  Color,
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
import {
  ToolMakingInput,
  ToolMakingResult,
  UnitSystem,
} from '../types/engineering';
import { formatMass } from './units';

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

export function exportToolMakingDXF(
  input: ToolMakingInput,
  result: ToolMakingResult,
  unit: UnitSystem
) {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMet Tool Making Suite';
  }

  const outlineLayer = new Layer('DIE_PROFILE');
  outlineLayer.color = new Color(7);
  doc.layers?.add(outlineLayer);

  const boreLayer = new Layer('BORES_CENTERLINES');
  boreLayer.color = new Color(1);
  doc.layers?.add(boreLayer);

  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(3);
  doc.layers?.add(textLayer);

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

  if (input.toolId === 't-slot-clamps' && result.tslotSummary) {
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
    cl.layer = boreLayer;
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
    clH.layer = boreLayer;
    const clV = new Line(new XYZ(0, -hubOd * 0.65, 0), new XYZ(0, hubOd * 0.65, 0));
    clV.layer = boreLayer;
    doc.entities?.add(clH);
    doc.entities?.add(clV);

    const label = new TextEntity(
      `FormMet BROACHING ${bs.broachType.toUpperCase()} | Pilot ${bs.nearestMetricDrill} (${bs.nearestFractionalDrill})`
    );
    label.insertPoint = new XYZ(-hubOd * 0.55, -hubOd * 0.72, 0);
    label.height = Math.max(unit === 'in' ? 0.1 : 2.5, hubOd * 0.055);
    label.layer = textLayer;
    doc.entities?.add(label);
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
    cl.layer = boreLayer;
    doc.entities?.add(cl);

    const label = new TextEntity(
      `FormMet ${getToolSlug(input).toUpperCase()} (${W}x${input.cartridgeDepth} ${unit})`
    );
    label.insertPoint = new XYZ(-W * 0.5, -tangH * 0.9, 0);
    label.height = Math.max(unit === 'in' ? 0.12 : 3.0, W * 0.06);
    label.layer = textLayer;
    doc.entities?.add(label);
  }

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
  triggerDownload(
    `${getToolSlug(input)}-2d.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

export function exportToolMakingCSV(
  input: ToolMakingInput,
  result: ToolMakingResult,
  unit: UnitSystem
) {
  const bs = result.broachSummary;
  const ts = result.tslotSummary;
  const headerMeta =
    input.toolId === 't-slot-clamps' && ts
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
  const subtitle =
    input.toolId === 't-slot-clamps' && ts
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
