import { MATERIAL_DATABASE } from '../data/materials';
import {
  PanelBeadLine,
  PanelDimpleHole,
  PanelFormingInput,
  PanelFormingResult,
  PanelPlugHole,
  UnitSystem,
} from '../types/engineering';

function roundVal(val: number, dec: number): number {
  const f = Math.pow(10, dec);
  return Math.round(val * f) / f;
}

export function createDefaultPanelFormingInput(unit: UnitSystem): PanelFormingInput {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const r = (mm: number, dec = unit === 'in' ? 3 : 1) => Number((mm * s).toFixed(dec));
  return {
    materialId: 'mild-steel-a36',
    customUtsMPa: 400,
    customYieldMPa: 250,
    customModulusGPa: 200,
    mode: 'bead-roll',
    panelWidth: r(380, unit === 'in' ? 2 : 0),
    panelLength: r(540, unit === 'in' ? 2 : 0),
    thickness: r(1.0, unit === 'in' ? 3 : 2),
    beadProfile: 'half-round',
    beadCount: 4,
    beadWidth: r(12.7),
    beadDepth: r(4.5),
    beadPitch: r(80, unit === 'in' ? 2 : 0),
    beadEdgeMargin: r(45, unit === 'in' ? 2 : 0),
    beadEndSetback: r(35, unit === 'in' ? 2 : 0),
    beadDrawInRatio: 0.72,
    dimpleLayout: 'staggered-grid',
    dimpleRows: 2,
    dimpleCols: 3,
    dimpleHoleDia: r(38.1),
    dimpleFlareAngleDeg: 37,
    dimpleDepth: r(7.5),
    dimplePitchX: r(105, unit === 'in' ? 2 : 0),
    dimplePitchY: r(95, unit === 'in' ? 2 : 0),
    joggleDepth: r(1.0, unit === 'in' ? 3 : 2),
    joggleRampLength: r(6.0),
    joggleLapWidth: r(22),
    joggleInsideRadius: r(2.0, unit === 'in' ? 3 : 2),
    plugHolePitch: r(45, unit === 'in' ? 2 : 0),
    includePlugHoles: true,
  };
}

function getSafeElongationLimitPct(category: string, grade: string): number {
  const g = grade.toUpperCase();
  if (category === 'Aluminum') {
    if (g.includes('6061')) return 11;
    if (g.includes('5052')) return 18;
    if (g.includes('3003')) return 22;
    return 15;
  }
  if (category === 'Stainless Steel') return 32;
  if (category === 'Alloy Steel') return 16;
  if (category === 'Copper & Brass') return 28;
  return 24;
}

function computeBeadArcLength(
  profile: PanelFormingInput['beadProfile'],
  w: number,
  d: number
): number {
  const safeW = Math.max(0.5, w);
  const safeD = Math.max(0, d);
  if (safeD < 1e-5) return safeW;

  if (profile === 'step-flange') {
    return Math.hypot(safeW, safeD);
  }

  if (profile === 'flat-rib') {
    // Trapezoidal rib with ~55 deg sloped walls and flat crown
    const bevel = Math.min(safeW * 0.28, safeD * 0.7);
    const flatTop = Math.max(0.2, safeW - 2 * bevel);
    const wall = Math.hypot(bevel, safeD);
    return flatTop + 2 * wall;
  }

  // half-round parabolic/circular bead arch
  if (safeD <= safeW * 0.5) {
    const radius = (safeW * safeW) / (8 * safeD) + safeD * 0.5;
    const halfAngle = Math.asin(Math.min(1, safeW / (2 * radius)));
    return 2 * radius * halfAngle;
  }
  // Deeper than semicircle: straight vertical walls + semicircle top
  return Math.PI * (safeW * 0.5) + 2 * (safeD - safeW * 0.5);
}

export function calculatePanelForming(
  input: PanelFormingInput,
  unit: UnitSystem
): PanelFormingResult {
  const toMm = unit === 'in' ? 25.4 : 1;
  const fromMm = 1 / toMm;
  const dec = unit === 'in' ? 3 : 2;
  const warnings: string[] = [];

  const mat = MATERIAL_DATABASE.find((m) => m.id === input.materialId);
  const utsMPa = mat ? mat.utsMPa : Math.max(50, input.customUtsMPa || 400);
  const yieldMPa = mat ? mat.yieldMPa : Math.max(40, input.customYieldMPa || 250);
  const densityKgM3 = mat ? mat.densityKgM3 : 7850;
  const category = mat ? mat.category : 'Carbon Steel';
  const grade = mat ? mat.grade : 'Custom';

  const panelWmm = Math.max(20, input.panelWidth * toMm);
  const panelLmm = Math.max(20, input.panelLength * toMm);
  const tMm = Math.max(0.3, input.thickness * toMm);

  const finishedWidth = panelWmm * fromMm;
  const finishedLength = panelLmm * fromMm;

  // =========================================================================
  // 1. BEAD ROLLING CALCULATIONS
  // =========================================================================
  const beadCount = Math.max(1, Math.min(12, Math.round(input.beadCount || 1)));
  const beadWmm = Math.max(3, input.beadWidth * toMm);
  const beadDmm = Math.max(0.5, input.beadDepth * toMm);
  const beadPitchMm = Math.max(beadWmm * 1.2, input.beadPitch * toMm);
  const beadEdgeMm = Math.max(4, input.beadEdgeMargin * toMm);
  const beadEndMm = Math.max(4, input.beadEndSetback * toMm);
  const drawRatio = Math.min(0.95, Math.max(0.35, input.beadDrawInRatio || 0.72));

  const beadArcMm = computeBeadArcLength(input.beadProfile, beadWmm, beadDmm);
  const rawArcDeltaMm = Math.max(0, beadArcMm - beadWmm);
  const pullPerBeadMm = rawArcDeltaMm * drawRatio;
  const totalBeadPullMm = pullPerBeadMm * beadCount;

  // Section stiffness gain (Second Moment of Area I_rib vs I_flat over pitch span)
  const pitchSpan = Math.max(beadWmm * 1.5, beadPitchMm);
  const iFlat = (pitchSpan * Math.pow(tMm, 3)) / 12;
  const ribEffectiveDepth =
    input.beadProfile === 'step-flange' ? beadDmm * 0.8 : beadDmm;
  const ribWallContrib =
    input.beadProfile === 'step-flange'
      ? (beadWmm * tMm * Math.pow(ribEffectiveDepth * 0.5, 2)) / 2
      : (beadWmm * 0.7 * tMm * Math.pow(ribEffectiveDepth * 0.65, 2));
  const iRibbed = iFlat + ribWallContrib;
  const stiffnessMultiplier = Math.max(1, iRibbed / Math.max(1e-6, iFlat));
  const equivThickMm = tMm * Math.cbrt(stiffnessMultiplier);
  const weightSavedPct = Math.max(0, (1 - tMm / equivThickMm) * 100);
  const recommendedBeadPasses = Math.max(
    1,
    Math.min(5, Math.ceil(beadDmm / Math.max(1.2, tMm * 1.6)))
  );

  // Center bead cluster horizontally within panelWidth
  const clusterSpanMm = (beadCount - 1) * beadPitchMm;
  const firstBeadXmm = panelWmm * 0.5 - clusterSpanMm * 0.5;
  const beads: PanelBeadLine[] = [];
  for (let i = 0; i < beadCount; i++) {
    const cxMm = firstBeadXmm + i * beadPitchMm;
    beads.push({
      index: i + 1,
      centerX: roundVal(cxMm * fromMm, dec),
      startY: roundVal(beadEndMm * fromMm, dec),
      endY: roundVal(Math.max(beadEndMm, panelLmm - beadEndMm) * fromMm, dec),
      arcLength: roundVal(beadArcMm * fromMm, dec),
      pullInPerBead: roundVal(pullPerBeadMm * fromMm, dec),
    });
  }

  // =========================================================================
  // 2. DIMPLE DIE CALCULATIONS
  // =========================================================================
  const holeDiaMm = Math.max(8, input.dimpleHoleDia * toMm);
  const flareDeg = Math.min(60, Math.max(20, input.dimpleFlareAngleDeg || 37));
  const flareRad = (flareDeg * Math.PI) / 180;
  const dimpleDepthMm = Math.max(1.5, input.dimpleDepth * toMm);
  const flangeRunMm = dimpleDepthMm / Math.tan(flareRad);
  const bellDiaMm = holeDiaMm + 2 * flangeRunMm + 2 * tMm;
  const clearDiaMm = Math.max(4, holeDiaMm - 2 * tMm * Math.cos(flareRad));

  // Exact geometric hole-flanging circumferential hoop strain:
  // Slant length L = h / sin(alpha) vs horizontal run h / tan(alpha) => radial expansion delta_r = h * tan(alpha / 2)
  // Hoop strain epsilon_theta = (delta_r / r0) = (2 * h * tan(alpha / 2)) / D0
  const dimpleHoopStrainPct =
    ((2 * dimpleDepthMm * Math.tan(flareRad / 2)) / Math.max(4, holeDiaMm)) * 100;
  const safeStrainLimitPct = getSafeElongationLimitPct(category, grade);

  // Hydraulic press tonnage per dimple (circumferential bend + draw force)
  const pressForceKN =
    (Math.PI * bellDiaMm * tMm * utsMPa * 0.55) / 1000;
  const pressTons = pressForceKN / 8.89644;

  const rows =
    input.dimpleLayout === 'single' ? 1 : Math.max(1, Math.min(8, Math.round(input.dimpleRows || 1)));
  const cols =
    input.dimpleLayout === 'single' ? 1 : Math.max(1, Math.min(10, Math.round(input.dimpleCols || 1)));
  const pitchXmm = Math.max(bellDiaMm * 0.8, input.dimplePitchX * toMm);
  const pitchYmm = Math.max(bellDiaMm * 0.8, input.dimplePitchY * toMm);

  const dimples: PanelDimpleHole[] = [];
  const totalGridW = (cols - 1) * pitchXmm;
  const totalGridH = (rows - 1) * pitchYmm;
  const startGridX = panelWmm * 0.5 - totalGridW * 0.5;
  const startGridY = panelLmm * 0.5 - totalGridH * 0.5;

  for (let r = 0; r < rows; r++) {
    const staggerX =
      input.dimpleLayout === 'staggered-grid' && r % 2 === 1 ? pitchXmm * 0.5 : 0;
    const colLimit =
      input.dimpleLayout === 'staggered-grid' && r % 2 === 1 && cols > 1
        ? cols - 1
        : cols;
    for (let c = 0; c < colLimit; c++) {
      const hxMm = startGridX + c * pitchXmm + staggerX;
      const hyMm = startGridY + r * pitchYmm;
      dimples.push({
        id: `d-${r}-${c}`,
        x: roundVal(hxMm * fromMm, dec),
        y: roundVal(hyMm * fromMm, dec),
        pilotDia: roundVal(holeDiaMm * fromMm, dec),
        bellDia: roundVal(bellDiaMm * fromMm, dec),
        clearDia: roundVal(clearDiaMm * fromMm, dec),
      });
    }
  }

  let minEdgeClearMm = Infinity;
  for (const d of dimples) {
    const dxMm = d.x * toMm;
    const dyMm = d.y * toMm;
    const edgeDist = Math.min(
      dxMm - bellDiaMm * 0.5,
      panelWmm - (dxMm + bellDiaMm * 0.5),
      dyMm - bellDiaMm * 0.5,
      panelLmm - (dyMm + bellDiaMm * 0.5)
    );
    if (edgeDist < minEdgeClearMm) minEdgeClearMm = edgeDist;
  }
  if (!Number.isFinite(minEdgeClearMm)) minEdgeClearMm = 0;

  let minWebClearMm = Infinity;
  for (let i = 0; i < dimples.length; i++) {
    for (let j = i + 1; j < dimples.length; j++) {
      const dist = Math.hypot(
        (dimples[i].x - dimples[j].x) * toMm,
        (dimples[i].y - dimples[j].y) * toMm
      );
      const web = dist - bellDiaMm;
      if (web < minWebClearMm) minWebClearMm = web;
    }
  }
  if (!Number.isFinite(minWebClearMm)) minWebClearMm = Math.min(panelWmm, panelLmm);

  // =========================================================================
  // 3. JOGGLE / STEP-FLANGE & PLUG-WELD CALCULATIONS
  // =========================================================================
  const joggleDepthMm = Math.max(0.3, input.joggleDepth * toMm);
  const joggleRampMm = Math.max(joggleDepthMm * 1.5, input.joggleRampLength * toMm);
  const joggleLapMm = Math.max(8, input.joggleLapWidth * toMm);
  const joggleExtraMm = Math.max(
    0,
    Math.hypot(joggleRampMm, joggleDepthMm) - joggleRampMm
  );
  const joggleStepAngleDeg =
    (Math.atan2(joggleDepthMm, joggleRampMm) * 180) / Math.PI;
  // Joggler/brake step-die force across panel length
  const joggleForceKN =
    (1.33 * utsMPa * panelLmm * tMm * tMm) / (Math.max(4, joggleRampMm) * 1000);

  // Recommended plug weld hole size by sheet thickness
  const plugDiaMm =
    tMm <= 1.0 ? 6.5 : tMm <= 1.5 ? 8.0 : tMm <= 2.2 ? 9.5 : 11.0;
  const plugPitchMm = Math.max(plugDiaMm * 2.5, input.plugHolePitch * toMm);
  const plugHoles: PanelPlugHole[] = [];
  if (input.includePlugHoles) {
    const endLeadMm = Math.max(plugDiaMm * 1.6, 15);
    const usableSpan = Math.max(0, panelLmm - 2 * endLeadMm);
    const count = Math.max(2, Math.floor(usableSpan / plugPitchMm) + 1);
    const actualStep = count > 1 ? usableSpan / (count - 1) : 0;
    const plugXmm = joggleLapMm * 0.5;
    for (let i = 0; i < count; i++) {
      plugHoles.push({
        id: `p-${i}`,
        x: roundVal(plugXmm * fromMm, dec),
        y: roundVal((endLeadMm + i * actualStep) * fromMm, dec),
        dia: roundVal(plugDiaMm * fromMm, dec),
      });
    }
  }

  // =========================================================================
  // 4. CUT BLANK SIZE & CROSS-SECTION PROFILE
  // =========================================================================
  let widthAllowanceMm = 0;
  if (input.mode === 'bead-roll') {
    widthAllowanceMm = totalBeadPullMm;
  } else if (input.mode === 'joggle-lap') {
    widthAllowanceMm = joggleExtraMm;
  }

  const cutWidthMm = panelWmm + widthAllowanceMm;
  const cutLengthMm = panelLmm;

  const crossBottom: Array<{ x: number; y: number }> = [];
  const crossTop: Array<{ x: number; y: number }> = [];

  if (input.mode === 'bead-roll') {
    const samples = 140;
    for (let i = 0; i <= samples; i++) {
      const xMm = (i / samples) * panelWmm;
      let yMm = 0;
      for (let b = 0; b < beadCount; b++) {
        const cx = firstBeadXmm + b * beadPitchMm;
        const dx = xMm - cx;
        if (input.beadProfile === 'step-flange') {
          if (xMm >= cx + beadWmm * 0.5) {
            yMm += beadDmm;
          } else if (xMm > cx - beadWmm * 0.5) {
            const u = (xMm - (cx - beadWmm * 0.5)) / beadWmm;
            yMm += beadDmm * (0.5 - 0.5 * Math.cos(Math.PI * u));
          }
        } else if (Math.abs(dx) <= beadWmm * 0.5) {
          const u = Math.abs(dx) / (beadWmm * 0.5); // 0 center .. 1 edge
          if (input.beadProfile === 'flat-rib') {
            yMm += u < 0.55 ? beadDmm : beadDmm * ((1 - u) / 0.45);
          } else {
            yMm += beadDmm * Math.cos(u * Math.PI * 0.5);
          }
        }
      }
      crossBottom.push({ x: roundVal(xMm * fromMm, dec), y: roundVal(yMm * fromMm, dec) });
      crossTop.push({
        x: roundVal(xMm * fromMm, dec),
        y: roundVal((yMm + tMm) * fromMm, dec),
      });
    }
  } else if (input.mode === 'dimple-die') {
    // Representative single dimple cross-section centered on width = bellDia * 2.2
    const spanMm = Math.max(bellDiaMm * 2.2, holeDiaMm * 3.0);
    const halfSpan = spanMm * 0.5;
    const rOuter = bellDiaMm * 0.5;
    const rInner = holeDiaMm * 0.5;
    const ptsBot: Array<{ x: number; y: number }> = [
      { x: -halfSpan, y: 0 },
      { x: -rOuter, y: 0 },
      { x: -rInner, y: -dimpleDepthMm },
    ];
    const ptsTop: Array<{ x: number; y: number }> = [
      { x: -halfSpan, y: tMm },
      { x: -rOuter, y: tMm },
      { x: -rInner, y: -dimpleDepthMm + tMm },
    ];
    for (const p of ptsBot) {
      crossBottom.push({ x: roundVal((p.x + halfSpan) * fromMm, dec), y: roundVal(p.y * fromMm, dec) });
    }
    for (const p of ptsTop) {
      crossTop.push({ x: roundVal((p.x + halfSpan) * fromMm, dec), y: roundVal(p.y * fromMm, dec) });
    }
    // Right side after open hole
    crossBottom.push({ x: roundVal((rInner + halfSpan) * fromMm, dec), y: roundVal(-dimpleDepthMm * fromMm, dec) });
    crossBottom.push({ x: roundVal((rOuter + halfSpan) * fromMm, dec), y: 0 });
    crossBottom.push({ x: roundVal(spanMm * fromMm, dec), y: 0 });
    crossTop.push({ x: roundVal((rInner + halfSpan) * fromMm, dec), y: roundVal((-dimpleDepthMm + tMm) * fromMm, dec) });
    crossTop.push({ x: roundVal((rOuter + halfSpan) * fromMm, dec), y: roundVal(tMm * fromMm, dec) });
    crossTop.push({ x: roundVal(spanMm * fromMm, dec), y: roundVal(tMm * fromMm, dec) });
  } else {
    // Joggle cross-section showing overlapped mating skin
    const showW = Math.min(panelWmm, Math.max(joggleLapMm * 3.2, 70));
    const pts = [
      { x: 0, y: -joggleDepthMm },
      { x: joggleLapMm, y: -joggleDepthMm },
      { x: joggleLapMm + joggleRampMm, y: 0 },
      { x: showW, y: 0 },
    ];
    for (const p of pts) {
      crossBottom.push({ x: roundVal(p.x * fromMm, dec), y: roundVal(p.y * fromMm, dec) });
      crossTop.push({ x: roundVal(p.x * fromMm, dec), y: roundVal((p.y + tMm) * fromMm, dec) });
    }
  }

  // =========================================================================
  // 5. SHOP WARNINGS & PART MASS
  // =========================================================================
  let edgeMarginWarning = false;
  let strainCrackWarning = false;
  let distortionWarning = false;

  if (input.mode === 'bead-roll') {
    const outerLeftEdge = firstBeadXmm - beadWmm * 0.5;
    const outerRightEdge = panelWmm - (firstBeadXmm + clusterSpanMm + beadWmm * 0.5);
    const minObservedEdge = Math.min(outerLeftEdge, outerRightEdge, beadEdgeMm);
    if (minObservedEdge < beadWmm * 1.4 || outerLeftEdge < 8 || outerRightEdge < 8) {
      edgeMarginWarning = true;
      warnings.push(
        `Bead edge margin (${(minObservedEdge * fromMm).toFixed(1)} ${unit}) is tight — edges may wave/curl unless stepped gently or kept ≥ 1.5× bead width.`
      );
    }
    if (beadCount > 1 && beadPitchMm < beadWmm * 2.2) {
      distortionWarning = true;
      warnings.push(
        `Bead pitch is tighter than 2.2× bead width — roll beads in ${recommendedBeadPasses} shallow passes from center outward to minimize oil-canning.`
      );
    }
    if (beadDmm > tMm * 6.5) {
      strainCrackWarning = true;
      warnings.push(
        `Bead depth (${input.beadDepth.toFixed(1)} ${unit}) exceeds 6.5×T — use soft tipping passes or anneal rigid aluminum to prevent edge tearing.`
      );
    }
  } else if (input.mode === 'dimple-die') {
    if (dimpleHoopStrainPct > safeStrainLimitPct) {
      strainCrackWarning = true;
      warnings.push(
        `Estimated flare hoop strain (${dimpleHoopStrainPct.toFixed(1)}%) exceeds typical elongation limit (~${safeStrainLimitPct}%) for ${grade}. Anneal edge, step down flare angle, or switch to 5052-H32 / mild steel.`
      );
    }
    if (minEdgeClearMm < Math.max(10, holeDiaMm * 0.35)) {
      edgeMarginWarning = true;
      warnings.push(
        `Dimple bell outer edge comes within ${(minEdgeClearMm * fromMm).toFixed(1)} ${unit} of panel edge — keep edge clearance ≥ 0.35× hole diameter to prevent panel edge bow.`
      );
    }
    if (dimples.length > 1 && minWebClearMm < Math.max(8, holeDiaMm * 0.28)) {
      distortionWarning = true;
      warnings.push(
        `Web ligament between adjacent dimple bells is ${(minWebClearMm * fromMm).toFixed(1)} ${unit} — increase pitch to preserve panel stiffness and avoid buckling.`
      );
    }
  } else {
    if (joggleStepAngleDeg > 32) {
      strainCrackWarning = true;
      warnings.push(
        `Joggle ramp angle (${joggleStepAngleDeg.toFixed(1)}°) is steep — increase ramp length to 4–6×T (${(tMm * 5 * fromMm).toFixed(1)} ${unit}) so flush skins sit without cracking.`
      );
    }
    if (joggleLapMm < plugDiaMm * 2.4) {
      edgeMarginWarning = true;
      warnings.push(
        `Overlap width (${input.joggleLapWidth.toFixed(1)} ${unit}) is narrow for ${roundVal(plugDiaMm * fromMm, dec)} ${unit} plug welds — allow ≥ 2.5× plug diameter to avoid edge blow-through.`
      );
    }
  }

  let cutAreaMm2 = cutWidthMm * cutLengthMm;
  if (input.mode === 'dimple-die') {
    cutAreaMm2 = Math.max(100, cutAreaMm2 - dimples.length * Math.PI * Math.pow(holeDiaMm * 0.5, 2));
  }
  const partMassKg = (cutAreaMm2 * tMm * 1e-9) * densityKgM3;

  return {
    cutWidth: roundVal(cutWidthMm * fromMm, dec),
    cutLength: roundVal(cutLengthMm * fromMm, dec),
    finishedWidth: roundVal(finishedWidth, dec),
    finishedLength: roundVal(finishedLength, dec),
    widthAllowance: roundVal(widthAllowanceMm * fromMm, dec),
    beadPullPerBead: roundVal(pullPerBeadMm * fromMm, dec),
    totalBeadPull: roundVal(totalBeadPullMm * fromMm, dec),
    stiffnessMultiplier: roundVal(stiffnessMultiplier, 2),
    equivalentFlatThickness: roundVal(equivThickMm * fromMm, dec),
    recommendedBeadPasses,
    beads,
    dimpleBellDia: roundVal(bellDiaMm * fromMm, dec),
    dimpleClearDia: roundVal(clearDiaMm * fromMm, dec),
    dimpleHoopStrainPct: roundVal(dimpleHoopStrainPct, 1),
    dimpleMaxSafeStrainPct: safeStrainLimitPct,
    dimplePressForceKN: roundVal(pressForceKN, 1),
    dimplePressTons: roundVal(pressTons, 2),
    dimples,
    minEdgeClearance: roundVal(minEdgeClearMm * fromMm, dec),
    minWebClearance: roundVal(minWebClearMm * fromMm, dec),
    joggleExtraStrip: roundVal(joggleExtraMm * fromMm, dec),
    joggleFormForceKN: roundVal(joggleForceKN, 1),
    joggleStepAngleDeg: roundVal(joggleStepAngleDeg, 1),
    plugHoleDia: roundVal(plugDiaMm * fromMm, dec),
    plugHoles,
    crossSectionBottomPts: crossBottom,
    crossSectionTopPts: crossTop,
    edgeMarginWarning,
    strainCrackWarning,
    distortionWarning,
    partMassKg: roundVal(partMassKg, 3),
    weightSavedPct: roundVal(weightSavedPct, 1),
    warnings,
  };
}
