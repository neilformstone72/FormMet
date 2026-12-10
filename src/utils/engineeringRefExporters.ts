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
import { UnitSystem } from '../types/engineering';
import {
  calculateLimitsFits,
  calculateMillingTurning,
  calculatePcdAndTapers,
  calculateThreadData,
  EngineeringRefState,
  fmtLen,
  fmtTolUm,
  MACHINABILITY_MATERIALS,
  PcdInput,
  PcdResult,
  PREFERRED_ISO_FITS,
  STANDARD_MACHINE_TAPERS,
  STANDARD_THREADS,
} from './engineeringRefMath';
import {
  AN_FITTING_TABLE,
  calculateBrakeBias,
  calculateCgHeight,
  calculateFiaHarness,
  calculateFuelAndExhaust,
  calculateGearbox,
  calculateRideArbCorners,
  calculateSteeringAckermann,
  calculateTubeSection,
  CHASSIS_TUBE_LIBRARY,
  FIA_CAGE_TUBE_RULES,
  fmtMass,
  fmtSpeed,
  fmtSpringRate,
  MOTORSPORT_BOLT_SHEAR_TABLE,
  RaceRallyRefState,
  RaceRallyRefToolId,
  ROSE_JOINT_TABLE,
} from './raceRallyRefMath';
import {
  calculateAeroBalance,
  calculateConeTransition,
  calculateShaftsAndSplines,
  calculateWheelOffsetAndScrub,
  ConeInput,
  ConeResult,
  ExtendedRaceRallyState,
  ExtendedRaceRallyToolId,
  MOTORSPORT_SPLINES,
} from './raceRallyExtendedMath';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportConeWrapperDXF(
  input: ConeInput,
  result: ConeResult,
  unit: UnitSystem
) {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMet Flat Pattern Cone Wrapper';
  }

  const cutLayer = new Layer('CONE_CUT_CONTOUR');
  cutLayer.color = new Color(3); // Green / Cyan
  doc.layers?.add(cutLayer);

  const constrLayer = new Layer('CONSTRUCTION_APEX');
  constrLayer.color = new Color(1); // Red
  doc.layers?.add(constrLayer);

  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(7); // White
  doc.layers?.add(textLayer);

  const scale = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * scale).toFixed(4));

  // Outer cut arc
  const outerPoly = new LwPolyline();
  outerPoly.layer = cutLayer;
  for (const pt of result.cutArcOuterPoints) {
    outerPoly.vertices.push(new LwPolylineVertex(new XY(s(pt[0]), s(pt[1]))));
  }
  doc.entities?.add(outerPoly);

  // Inner cut arc
  const innerPoly = new LwPolyline();
  innerPoly.layer = cutLayer;
  for (const pt of result.cutArcInnerPoints) {
    innerPoly.vertices.push(new LwPolylineVertex(new XY(s(pt[0]), s(pt[1]))));
  }
  doc.entities?.add(innerPoly);

  // Radial side edges (welding seam)
  if (result.cutArcInnerPoints.length > 0 && result.cutArcOuterPoints.length > 0) {
    const leftSeam = new Line(
      new XYZ(s(result.cutArcInnerPoints[0][0]), s(result.cutArcInnerPoints[0][1]), 0),
      new XYZ(s(result.cutArcOuterPoints[0][0]), s(result.cutArcOuterPoints[0][1]), 0)
    );
    leftSeam.layer = cutLayer;
    doc.entities?.add(leftSeam);

    const rightIdx = result.cutArcOuterPoints.length - 1;
    const rightSeam = new Line(
      new XYZ(s(result.cutArcInnerPoints[rightIdx][0]), s(result.cutArcInnerPoints[rightIdx][1]), 0),
      new XYZ(s(result.cutArcOuterPoints[rightIdx][0]), s(result.cutArcOuterPoints[rightIdx][1]), 0)
    );
    rightSeam.layer = cutLayer;
    doc.entities?.add(rightSeam);

    // Construction lines to virtual apex at (0, 0)
    const leftRay = new Line(
      new XYZ(0, 0, 0),
      new XYZ(s(result.cutArcInnerPoints[0][0]), s(result.cutArcInnerPoints[0][1]), 0)
    );
    leftRay.layer = constrLayer;
    doc.entities?.add(leftRay);

    const rightRay = new Line(
      new XYZ(0, 0, 0),
      new XYZ(s(result.cutArcInnerPoints[rightIdx][0]), s(result.cutArcInnerPoints[rightIdx][1]), 0)
    );
    rightRay.layer = constrLayer;
    doc.entities?.add(rightRay);
  }

  // Centerline
  const centerRay = new Line(
    new XYZ(0, 0, 0),
    new XYZ(0, s(result.apexLargeRadiusMm), 0)
  );
  centerRay.layer = constrLayer;
  doc.entities?.add(centerRay);

  // Annotations
  const textH = Math.max(s(3.5), s(result.slantHeightMm * 0.04));
  const desc = new TextEntity(
    `CONE WRAPPER: D1=${fmtLen(result.bigDiaMm, unit, 1, 2)} -> D2=${fmtLen(result.smallDiaMm, unit, 1, 2)} x H=${fmtLen(result.heightMm, unit, 1, 2)} (T=${fmtLen(input.thicknessMm, unit, 2, 3)})`
  );
  desc.insertPoint = new XYZ(s(-result.flatBoundingWidthMm * 0.45), s(result.apexLargeRadiusMm * 1.08), 0);
  desc.height = textH * 1.25;
  desc.layer = textLayer;
  doc.entities?.add(desc);

  const spec = new TextEntity(
    `R1=${fmtLen(result.apexLargeRadiusMm, unit, 1, 2)} | R2=${fmtLen(result.apexSmallRadiusMm, unit, 1, 2)} | SECTOR ANGLE=${result.sectorAngleDeg.toFixed(2)} deg | CHORD=${fmtLen(result.flatChordLargeMm, unit, 1, 2)}`
  );
  spec.insertPoint = new XYZ(s(-result.flatBoundingWidthMm * 0.45), s(result.apexLargeRadiusMm * 1.03), 0);
  spec.height = textH;
  spec.layer = textLayer;
  doc.entities?.add(spec);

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
    `formmet-cone-${Math.round(result.bigDiaMm)}x${Math.round(result.smallDiaMm)}mm.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}


export function exportPcdPatternDXF(
  input: PcdInput,
  result: PcdResult,
  unit: UnitSystem
) {
  const doc = new CadDocument(ACadVersion.AC1015, true);
  if (doc.header) {
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
    doc.header.measurementUnits = unit === 'in' ? 0 : 1;
    doc.header.lastSavedBy = 'FormMet Engineering References';
  }

  const holeLayer = new Layer('BOLT_HOLES');
  holeLayer.color = new Color(7);
  doc.layers?.add(holeLayer);

  const pcdLayer = new Layer('PCD_CONSTRUCTION');
  pcdLayer.color = new Color(1);
  doc.layers?.add(pcdLayer);

  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(3);
  doc.layers?.add(textLayer);

  const scale = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * scale).toFixed(4));

  const addCircle = (cx: number, cy: number, r: number, layer: Layer, segs = 48) => {
    const poly = new LwPolyline();
    poly.layer = layer;
    poly.isClosed = true;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      poly.vertices.push(
        new LwPolylineVertex(new XY(cx + Math.cos(a) * r, cy + Math.sin(a) * r))
      );
    }
    doc.entities?.add(poly);
  };

  const cx = s(input.centerXMm);
  const cy = s(input.centerYMm);
  const pcdR = s(result.radiusMm);
  const holeR = s(Math.max(1, input.holeDiaMm) * 0.5);

  // PCD reference circle & centerlines
  addCircle(cx, cy, pcdR, pcdLayer, 72);
  const hLine = new Line(new XYZ(cx - pcdR * 1.25, cy, 0), new XYZ(cx + pcdR * 1.25, cy, 0));
  hLine.layer = pcdLayer;
  doc.entities?.add(hLine);
  const vLine = new Line(new XYZ(cx, cy - pcdR * 1.25, 0), new XYZ(cx, cy + pcdR * 1.25, 0));
  vLine.layer = pcdLayer;
  doc.entities?.add(vLine);

  // Bolt holes
  for (const h of result.holes) {
    addCircle(s(h.xMm), s(h.yMm), holeR, holeLayer, 32);
    const lbl = new TextEntity(`H${h.index}`);
    lbl.insertPoint = new XYZ(s(h.xMm) + holeR * 1.2, s(h.yMm) + holeR * 0.4, 0);
    lbl.height = Math.max(s(3), pcdR * 0.06);
    lbl.layer = textLayer;
    doc.entities?.add(lbl);
  }

  const title = new TextEntity(
    `FORMMET BOLT CIRCLE: ${result.holes.length}x DIA ${fmtLen(input.holeDiaMm, unit, 2, 3)} ON PCD ${fmtLen(input.pcdMm, unit, 2, 3)}`
  );
  title.insertPoint = new XYZ(cx - pcdR, cy - pcdR * 1.38, 0);
  title.height = Math.max(s(3.5), pcdR * 0.075);
  title.layer = textLayer;
  doc.entities?.add(title);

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
    `formmet-pcd-${result.holes.length}x-${Math.round(input.pcdMm)}mm.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

export function exportRefTableCSV(state: EngineeringRefState, unit: UnitSystem) {
  const lines: string[] = [];
  let filename = 'formmet-engineering-ref.csv';

  if (state.activeTool === 'limits-fits') {
    filename = `formmet-iso-fits-${state.limits.nominalMm}mm.csv`;
    lines.push(`# FormMet ISO 286 / ANSI Limits & Fits Reference @ Nominal ${fmtLen(state.limits.nominalMm, unit, 3, 4)}`);
    lines.push('ISO_Fit,ANSI_Equiv,Category,Name,Hole_Limits,Shaft_Limits,Min_Clearance_or_Interference,Max_Clearance_or_Interference,Application');
    for (const fit of PREFERRED_ISO_FITS) {
      const r = calculateLimitsFits({
        ...state.limits,
        holeZone: fit.holeZone,
        shaftZone: fit.shaftZone,
      });
      lines.push(
        [
          fit.isoCode,
          `"${fit.ansiEquiv}"`,
          fit.category,
          `"${fit.name}"`,
          `"${fmtLen(r.holeMinMm, unit, 3, 4)} to ${fmtLen(r.holeMaxMm, unit, 3, 4)}"`,
          `"${fmtLen(r.shaftMinMm, unit, 3, 4)} to ${fmtLen(r.shaftMaxMm, unit, 3, 4)}"`,
          `"${fmtTolUm(r.minClearanceUm, unit)}"`,
          `"${fmtTolUm(r.maxClearanceUm, unit)}"`,
          `"${fit.application}"`,
        ].join(',')
      );
    }
  } else if (state.activeTool === 'threads-3wire') {
    filename = `formmet-threads-${state.threads.series}.csv`;
    lines.push(`# FormMet Thread & 3-Wire Reference (${state.threads.series.toUpperCase()} @ ${state.threads.engagementPct}% Engagement)`);
    lines.push('Designation,Major_Dia,Pitch_mm,TPI,Pitch_Dia_Max,Minor_Internal,Cut_Tap_Drill,Form_Tap_Drill,Clearance_Normal,Best_Wire_G,M_Over_Wires_Max');
    const rows = STANDARD_THREADS.filter((t) => t.series === state.threads.series);
    for (const t of rows) {
      const r = calculateThreadData({ ...state.threads, threadId: t.id });
      lines.push(
        [
          `"${t.designation}"`,
          fmtLen(r.majorMm, unit, 3, 4),
          r.pitchMm.toFixed(3),
          r.tpi.toFixed(2),
          fmtLen(r.pitchDiaMaxMm, unit, 3, 4),
          fmtLen(r.minorDiaInternalMm, unit, 3, 4),
          fmtLen(r.cutTapDrillMm, unit, 2, 4),
          fmtLen(r.formTapDrillMm, unit, 2, 4),
          fmtLen(r.clearanceNormalMm, unit, 2, 4),
          fmtLen(r.bestWireMm, unit, 3, 4),
          fmtLen(r.mOverWiresMaxMm, unit, 3, 4),
        ].join(',')
      );
    }
  } else if (state.activeTool === 'pcd-tapers') {
    filename = `formmet-pcd-dro-${state.pcd.holeCount}x-${Math.round(state.pcd.pcdMm)}mm.csv`;
    const r = calculatePcdAndTapers(state.pcd);
    lines.push(`# FormMet Bolt Circle DRO Coordinates | PCD ${fmtLen(state.pcd.pcdMm, unit, 2, 4)} | ${r.holes.length} Holes | Chord ${fmtLen(r.chordMm, unit, 3, 4)}`);
    lines.push(`Hole_No,Angle_Deg,X_${unit},Y_${unit}`);
    const scale = unit === 'in' ? 1 / 25.4 : 1;
    const dec = unit === 'in' ? 4 : 3;
    for (const h of r.holes) {
      lines.push(
        [
          h.index,
          h.angleDeg.toFixed(3),
          (h.xMm * scale).toFixed(dec),
          (h.yMm * scale).toFixed(dec),
        ].join(',')
      );
    }
  } else {
    filename = `formmet-machinability-speeds-${state.machining.mode}.csv`;
    lines.push(`# FormMet Machinability Speeds & Specific Cutting Energy Reference`);
    lines.push('Material,Kc_N_mm2,Mill_HSS_m_min,Mill_Carbide_m_min,Turn_HSS_m_min,Turn_Carbide_m_min,Base_ChipLoad_mm,Turn_Feed_mm_rev,Coolant_Note');
    for (const m of MACHINABILITY_MATERIALS) {
      lines.push(
        [
          `"${m.name}"`,
          m.kcNmm2,
          m.millVcHss,
          m.millVcCarbide,
          m.turnVcHss,
          m.turnVcCarbide,
          m.baseChipLoadMm,
          m.turnFeedMmRev,
          `"${m.coolantNote}"`,
        ].join(',')
      );
    }
  }

  triggerDownload(filename, lines.join('\n'), 'text/csv;charset=utf-8');
}

export function exportRefShopCardHTML(state: EngineeringRefState, unit: UnitSystem) {
  let heading = 'Engineering Reference Card';
  let bodyHtml = '';

  if (state.activeTool === 'limits-fits') {
    const r = calculateLimitsFits(state.limits);
    heading = `ISO / ANSI Limits & Fits — Ø${fmtLen(r.nominalMm, unit, 3, 4)} ${state.limits.holeZone}/${state.limits.shaftZone}`;
    bodyHtml = `
      <div class="grid">
        <div class="card"><strong>Hole (${state.limits.holeZone})</strong><br/>${fmtLen(r.holeMinMm, unit, 3, 4)} to ${fmtLen(r.holeMaxMm, unit, 3, 4)}<br/><span>${fmtTolUm(r.holeLowerUm, unit)} / ${fmtTolUm(r.holeUpperUm, unit)}</span></div>
        <div class="card"><strong>Shaft (${state.limits.shaftZone})</strong><br/>${fmtLen(r.shaftMinMm, unit, 3, 4)} to ${fmtLen(r.shaftMaxMm, unit, 3, 4)}<br/><span>${fmtTolUm(r.shaftLowerUm, unit)} / ${fmtTolUm(r.shaftUpperUm, unit)}</span></div>
        <div class="card"><strong>Fit Class: ${r.fitClass}</strong><br/>Min: ${fmtTolUm(r.minClearanceUm, unit)}<br/>Max: ${fmtTolUm(r.maxClearanceUm, unit)}</div>
        <div class="card"><strong>Shrink / Press Fit</strong><br/>${r.maxInterferenceUm > 0 ? `Heat Housing to ${Math.round(r.requiredHeatTempC)}°C · Est. Press ${r.estPressForceKN.toFixed(1)} kN` : 'Clearance fit — hand/slip assembly'}</div>
      </div>
      <h2>Preferred ISO Fits @ Ø${fmtLen(r.nominalMm, unit, 2, 4)}</h2>
      <table><thead><tr><th>ISO</th><th>ANSI</th><th>Type</th><th>Hole Limits</th><th>Shaft Limits</th><th>Clearance / Interference</th></tr></thead><tbody>
      ${PREFERRED_ISO_FITS.map((f) => {
        const fr = calculateLimitsFits({ ...state.limits, holeZone: f.holeZone, shaftZone: f.shaftZone });
        return `<tr><td><strong>${f.isoCode}</strong></td><td>${f.ansiEquiv}</td><td>${f.category}</td><td>${fmtLen(fr.holeMinMm, unit, 3, 4)}–${fmtLen(fr.holeMaxMm, unit, 3, 4)}</td><td>${fmtLen(fr.shaftMinMm, unit, 3, 4)}–${fmtLen(fr.shaftMaxMm, unit, 3, 4)}</td><td>${fmtTolUm(fr.minClearanceUm, unit)} to ${fmtTolUm(fr.maxClearanceUm, unit)}</td></tr>`;
      }).join('')}
      </tbody></table>`;
  } else if (state.activeTool === 'threads-3wire') {
    const r = calculateThreadData(state.threads);
    heading = `Thread Specification & 3-Wire Check — ${r.spec.designation}`;
    bodyHtml = `
      <div class="grid">
        <div class="card"><strong>Cut Tap Drill (${state.threads.engagementPct}%)</strong><br/>${fmtLen(r.cutTapDrillMm, unit, 2, 4)}<br/><span>Metric: ${r.nearestMetricDrill} · Imp: ${r.nearestImperialDrill}</span></div>
        <div class="card"><strong>Pitch Diameter (6g/2A)</strong><br/>${fmtLen(r.pitchDiaMinMm, unit, 3, 4)} – ${fmtLen(r.pitchDiaMaxMm, unit, 3, 4)}<br/><span>Form Tap Drill: ${fmtLen(r.formTapDrillMm, unit, 2, 4)}</span></div>
        <div class="card"><strong>3-Wire Measurement (M)</strong><br/>${fmtLen(r.mOverWiresMinMm, unit, 3, 4)} – ${fmtLen(r.mOverWiresMaxMm, unit, 3, 4)}<br/><span>Wire G = ${fmtLen(r.activeWireMm, unit, 3, 4)} (Best: ${fmtLen(r.bestWireMm, unit, 3, 4)})</span></div>
        <div class="card"><strong>Clearance &amp; SHCS C'bore</strong><br/>Close ${fmtLen(r.clearanceCloseMm, unit, 2, 3)} / Norm ${fmtLen(r.clearanceNormalMm, unit, 2, 3)}<br/><span>C'bore Ø${fmtLen(r.cboreDiaMm, unit, 1, 3)} × ${fmtLen(r.cboreDepthMm, unit, 1, 3)}</span></div>
      </div>`;
  } else if (state.activeTool === 'pcd-tapers') {
    const r = calculatePcdAndTapers(state.pcd);
    const scale = unit === 'in' ? 1 / 25.4 : 1;
    const dec = unit === 'in' ? 4 : 3;
    heading = `Bolt Circle DRO Table (${r.holes.length}× on Ø${fmtLen(state.pcd.pcdMm, unit, 2, 3)}) & Sine/Taper Setup`;
    bodyHtml = `
      <div class="grid">
        <div class="card"><strong>Chord Check (Adjacent)</strong><br/>${fmtLen(r.chordMm, unit, 3, 4)}<br/><span>Step ${r.stepAngleDeg.toFixed(2)}° · Web ${fmtLen(r.edgeLigamentMm, unit, 2, 3)}</span></div>
        <div class="card"><strong>Sine Bar Stack (${fmtLen(state.pcd.sineBarLengthMm, unit, 1, 2)})</strong><br/>H = ${fmtLen(r.sineStackHeightMm, unit, 3, 4)}<br/><span>Angle ${state.pcd.sineAngleDeg}°</span></div>
        <div class="card"><strong>Custom Taper Compound</strong><br/>Half-Angle ${r.taperHalfAngleDeg.toFixed(3)}°<br/><span>Ratio 1:${r.taperRatio1ToX.toFixed(2)} · ${r.taperPerFootIn.toFixed(3)} TPF</span></div>
        <div class="card"><strong>Tailstock Setover</strong><br/>${fmtLen(r.tailstockSetoverMm, unit, 3, 4)}<br/><span>Full part L = ${fmtLen(state.pcd.partTotalLengthMm, unit, 1, 2)}</span></div>
      </div>
      <h2>DRO Hole Coordinates (${unit})</h2>
      <table><thead><tr><th>Hole #</th><th>Angle (°)</th><th>X (${unit})</th><th>Y (${unit})</th></tr></thead><tbody>
      ${r.holes.map((h) => `<tr><td>#${h.index}</td><td>${h.angleDeg.toFixed(2)}°</td><td><strong>${(h.xMm * scale).toFixed(dec)}</strong></td><td><strong>${(h.yMm * scale).toFixed(dec)}</strong></td></tr>`).join('')}
      </tbody></table>
      <h2>Common Machine Tapers</h2>
      <table><thead><tr><th>Taper</th><th>Big End</th><th>Small End</th><th>Ratio</th><th>Compound Half-Angle</th></tr></thead><tbody>
      ${STANDARD_MACHINE_TAPERS.slice(0, 10).map((t) => `<tr><td><strong>${t.designation}</strong></td><td>${fmtLen(t.bigDiaMm, unit, 3, 4)}</td><td>${fmtLen(t.smallDiaMm, unit, 3, 4)}</td><td>${t.ratioLabel}</td><td>${t.halfAngleDeg.toFixed(3)}°</td></tr>`).join('')}
      </tbody></table>`;
  } else {
    const r = calculateMillingTurning(state.machining);
    heading = `${state.machining.mode === 'milling' ? 'Milling' : 'Turning'} Feeds, Speeds & Power — ${r.material.name}`;
    bodyHtml = `
      <div class="grid">
        <div class="card"><strong>Spindle Speed</strong><br/>${r.actualRpm} RPM<br/><span>Vc ${r.recommendedVcMMin} m/min (${r.recommendedSfm} SFM)</span></div>
        <div class="card"><strong>Feed Rate</strong><br/>${r.feedRateMmMin.toFixed(0)} mm/min (${r.feedRateIpm.toFixed(1)} IPM)<br/><span>${state.machining.mode === 'milling' ? `RCTF ${r.rctfMultiplier.toFixed(2)}× · fz ${r.adjustedChipLoadMm.toFixed(3)} mm` : `Theo Ra ${r.theoreticalRaUm.toFixed(2)} µm (${r.theoreticalRaUin.toFixed(0)} µin)`}</span></div>
        <div class="card"><strong>Material Removal (MRR)</strong><br/>${r.mrrCm3Min.toFixed(1)} cm³/min (${r.mrrIn3Min.toFixed(2)} in³/min)<br/><span>Tangential Force ${Math.round(r.tangentialForceN)} N</span></div>
        <div class="card"><strong>Spindle Power &amp; Torque</strong><br/>${r.requiredPowerKw.toFixed(2)} kW (${r.requiredPowerHp.toFixed(2)} HP)<br/><span>${r.powerLoadPct.toFixed(0)}% load · ${r.requiredTorqueNm.toFixed(1)} Nm</span></div>
      </div>`;
  }

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>FormMet — ${heading}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 24px; line-height: 1.45; }
  h1 { font-size: 18px; margin: 0 0 12px; }
  h2 { font-size: 14px; margin: 18px 0 8px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
  .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 14px; }
  .card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; font-size: 12px; background: #f8fafc; }
  .card span { color: #475569; font-size: 11px; }
  table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left; }
  th { background: #f1f5f9; }
  @media print { body { margin: 10mm; } }
</style>
</head>
<body>
  <h1>FormMet Engineering References &amp; Calculators — ${heading}</h1>
  ${bodyHtml}
  <script>window.onload = () => window.print();</script>
</body>
</html>`;

  triggerDownload(`formmet-ref-${state.activeTool}-card.html`, html, 'text/html;charset=utf-8');
}

export function exportRaceRallyTableCSV(
  activeTool: RaceRallyRefToolId,
  rr: RaceRallyRefState,
  unit: UnitSystem
) {
  const lines: string[] = [];
  const filename = `formmet-${activeTool}.csv`;

  if (activeTool === 'gearbox-ratios') {
    const r = calculateGearbox(rr.gearbox);
    lines.push(`# FormMet Gearbox Speed-in-Gear Table | Diff ${rr.gearbox.finalDrive}:1 | Redline ${rr.gearbox.redlineRpm} RPM`);
    lines.push('Gear,Ratio,Overall,Speed_At_Shift,Speed_At_Redline,RPM_After_Upshift,Wheel_Torque_Nm');
    for (const row of r.rows) {
      lines.push(
        [
          row.gear,
          row.ratio.toFixed(3),
          row.overallRatio.toFixed(2),
          `"${fmtSpeed(row.speedAtShiftKmh, unit, 1)}"`,
          `"${fmtSpeed(row.speedAtRedlineKmh, unit, 1)}"`,
          row.rpmAfterUpshift ?? 'Top',
          Math.round(row.wheelTorqueNm),
        ].join(',')
      );
    }
  } else if (activeTool === 'brake-bias') {
    const r = calculateBrakeBias(rr.brakes);
    lines.push(`# FormMet Brake Bias vs Dynamic Weight Transfer | Actual ${r.actualFrontBiasPct.toFixed(1)}% Front`);
    lines.push('Decel_G,Ideal_Front_Pct,Actual_Front_Pct,Front_Dyn_Load_kg,Rear_Dyn_Load_kg');
    for (const pt of r.curve) {
      lines.push([pt.decelG.toFixed(1), pt.idealFrontPct, pt.actualFrontPct, pt.frontDynWeightKg, pt.rearDynWeightKg].join(','));
    }
  } else if (activeTool === 'ride-arb-corners') {
    const r = calculateRideArbCorners(rr.rideArb);
    lines.push('# FormMet Ride Frequency, ARB & Corner Weight Balance');
    lines.push('Metric,Value');
    lines.push(`Total_Weight,"${fmtMass(r.totalWeightKg, unit, 0)}"`);
    lines.push(`Front_Pct,${r.frontPct.toFixed(1)}%`);
    lines.push(`Cross_Weight_Pct,${r.crossWeightPct.toFixed(2)}%`);
    lines.push(`Front_Wheel_Rate,"${fmtSpringRate(r.frontWheelRateNmm, unit)}"`);
    lines.push(`Rear_Wheel_Rate,"${fmtSpringRate(r.rearWheelRateNmm, unit)}"`);
    lines.push(`Front_Ride_Freq_Hz,${r.frontRideFreqHz.toFixed(2)}`);
    lines.push(`Rear_Ride_Freq_Hz,${r.rearRideFreqHz.toFixed(2)}`);
    lines.push(`Front_Roll_Stiffness_Pct,${r.frontRollStiffPct.toFixed(1)}%`);
  } else if (activeTool === 'steering-rosejoints') {
    lines.push('# FormMet Motorsport Rose Joint (Rod End) Reference');
    lines.push('Designation,Bore_mm,Thread,Static_Radial_Load_kN,Ball_Width_mm,Std_Misalign_Deg,Hi_Misalign_Deg,Bolt_Spec,Typical_Use');
    for (const j of ROSE_JOINT_TABLE) {
      lines.push(
        [`"${j.designation}"`, j.boreMm, `"${j.thread}"`, j.staticRadialLoadKN, j.ballWidthMm, j.stdMisalignDeg, j.hiMisalignDeg, `"${j.recBoltGrade}"`, `"${j.typicalUse}"`].join(',')
      );
    }
  } else if (activeTool === 'cg-weight-balance') {
    const r = calculateCgHeight(rr.cg);
    lines.push('# FormMet Workshop CG Height & Dynamic Weight Transfer');
    lines.push('Metric,Value');
    lines.push(`Total_Mass,"${fmtMass(r.totalMassKg, unit, 0)}"`);
    lines.push(`CG_Height,"${fmtLen(r.cgHeightMm, unit, 1, 2)}"`);
    lines.push(`CG_From_Front_Axle,"${fmtLen(r.cgFromFrontMm, unit, 0, 1)}"`);
    lines.push(`Tilt_Angle_Deg,${r.tiltAngleDeg.toFixed(2)}`);
    lines.push(`Brake_Transfer,"${fmtMass(r.brakeTransferKg, unit, 1)}"`);
    lines.push(`Accel_Transfer,"${fmtMass(r.accelTransferKg, unit, 1)}"`);
  } else if (activeTool === 'tube-stiffness') {
    lines.push('# FormMet Chassis Tube Stiffness-to-Weight Comparator');
    lines.push('Tube_Section,Mass_kg_m,Area_mm2,Ix_mm4,Torsion_J_mm4,Bend_EI_per_kg,Torsion_GJ_per_kg');
    for (const t of CHASSIS_TUBE_LIBRARY) {
      const m = calculateTubeSection(t);
      lines.push(
        [`"${t.label}"`, m.massKgPerM.toFixed(2), Math.round(m.areaMm2), Math.round(m.ixMm4), Math.round(m.jMm4), m.bendStiffPerKg.toFixed(1), m.torsionStiffPerKg.toFixed(1)].join(',')
      );
    }
  } else if (activeTool === 'an-fuel-exhaust') {
    lines.push('# FormMet AN Hose Dash & JIC 37 Deg Reference');
    lines.push('Dash,Hose_ID_in,Hose_ID_mm,JIC_Thread,Wrench_Hex,Max_Flow_LPH,Typical_Use');
    for (const a of AN_FITTING_TABLE) {
      lines.push([`"${a.dash}"`, `"${a.hoseIdIn}"`, a.hoseIdMm, `"${a.jicThread}"`, `"${a.wrenchHexIn}"`, a.maxFlowLph, `"${a.typicalUse}"`].join(','));
    }
  } else {
    lines.push('# FormMet FIA Roll Cage Tubes & Motorsport Bolt Shear Ratings');
    lines.push('Bolt_Size,Dia_mm,Grade,Single_Shear_kN,Double_Shear_kN,Tensile_Yield_kN');
    for (const b of MOTORSPORT_BOLT_SHEAR_TABLE) {
      lines.push([`"${b.size}"`, b.diaMm, `"${b.grade}"`, b.singleShearKN, b.doubleShearKN, b.tensileYieldKN].join(','));
    }
  }

  triggerDownload(filename, lines.join('\n'), 'text/csv;charset=utf-8');
}

export function exportRaceRallyShopCardHTML(
  activeTool: RaceRallyRefToolId,
  rr: RaceRallyRefState,
  unit: UnitSystem
) {
  let heading = 'Race & Rally Setup Card';
  let bodyHtml = '';

  if (activeTool === 'gearbox-ratios') {
    const r = calculateGearbox(rr.gearbox);
    heading = `Gearbox Speed-in-Gear — Diff ${rr.gearbox.finalDrive}:1 · Vmax ${fmtSpeed(r.topSpeedKmh, unit, 1)}`;
    bodyHtml = `<table><thead><tr><th>Gear</th><th>Ratio</th><th>Overall</th><th>Speed @ Shift</th><th>Speed @ Redline</th><th>RPM After Upshift</th><th>Wheel Torque</th></tr></thead><tbody>
      ${r.rows.map((row) => `<tr><td><strong>G${row.gear}</strong></td><td>${row.ratio.toFixed(3)}:1</td><td>${row.overallRatio.toFixed(2)}:1</td><td>${fmtSpeed(row.speedAtShiftKmh, unit, 1)}</td><td><strong>${fmtSpeed(row.speedAtRedlineKmh, unit, 1)}</strong></td><td>${row.rpmAfterUpshift ?? 'Top'}</td><td>${Math.round(row.wheelTorqueNm)} Nm</td></tr>`).join('')}
      </tbody></table>`;
  } else if (activeTool === 'brake-bias') {
    const r = calculateBrakeBias(rr.brakes);
    heading = `Brake Bias & Pedal Box — ${r.actualFrontBiasPct.toFixed(1)}% Front (${r.lockupOrder})`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Master Cylinders</strong><br/>Front ${rr.brakes.frontMcDiaIn}" / Rear ${rr.brakes.rearMcDiaIn}"</div>
      <div class="card"><strong>Pedal Effort @ 1.0g</strong><br/>${Math.round(r.pedalForceFor1G_N)} N (${Math.round(r.pedalForceFor1G_N * 0.2248)} lbf)</div>
      <div class="card"><strong>Actual vs Ideal @ ${rr.brakes.targetDecelG}g</strong><br/>${r.actualFrontBiasPct.toFixed(1)}% vs ${r.idealFrontBiasAtTargetG.toFixed(1)}% Front</div>
      <div class="card"><strong>Line Pressure (F / R)</strong><br/>${Math.round(r.frontLineBar)} / ${Math.round(r.rearLineBar)} bar</div>
    </div>`;
  } else if (activeTool === 'ride-arb-corners') {
    const r = calculateRideArbCorners(rr.rideArb);
    heading = `Ride Frequency, ARB & Corner Weights — ${fmtMass(r.totalWeightKg, unit, 0)} (${r.crossWeightPct.toFixed(1)}% Cross)`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Ride Frequency (F / R)</strong><br/>${r.frontRideFreqHz.toFixed(2)} Hz / ${r.rearRideFreqHz.toFixed(2)} Hz</div>
      <div class="card"><strong>Wheel Rates</strong><br/>F ${fmtSpringRate(r.frontWheelRateNmm, unit)} / R ${fmtSpringRate(r.rearWheelRateNmm, unit)}</div>
      <div class="card"><strong>Roll Stiffness Dist.</strong><br/>${r.frontRollStiffPct.toFixed(1)}% Front · ${r.balanceVerdict}</div>
      <div class="card"><strong>Corner Weights</strong><br/>FL ${fmtMass(rr.rideArb.flWeightKg, unit, 0)} · FR ${fmtMass(rr.rideArb.frWeightKg, unit, 0)} · RL ${fmtMass(rr.rideArb.rlWeightKg, unit, 0)} · RR ${fmtMass(rr.rideArb.rrWeightKg, unit, 0)}</div>
    </div>`;
  } else if (activeTool === 'steering-rosejoints') {
    const r = calculateSteeringAckermann(rr.steering);
    heading = `Steering Ackermann (${rr.steering.ackermannPct}%) & Rose Joint Reference`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Turn Angles (In / Out)</strong><br/>${rr.steering.innerLockAngleDeg}° / ${r.outerWheelAngleDeg.toFixed(1)}°</div>
      <div class="card"><strong>Turns Lock-to-Lock</strong><br/>${r.turnsLockToLock.toFixed(2)} turns (${r.steeringRatioOverall.toFixed(1)}:1)</div>
    </div>
    <table><thead><tr><th>Joint</th><th>Bore</th><th>Static Radial Load</th><th>Misalign (Std/Hi)</th><th>Bolt</th></tr></thead><tbody>
    ${ROSE_JOINT_TABLE.map((j) => `<tr><td><strong>${j.designation}</strong></td><td>${j.boreMm} mm</td><td>${j.staticRadialLoadKN} kN</td><td>±${j.stdMisalignDeg}° / ±${j.hiMisalignDeg}°</td><td>${j.recBoltGrade}</td></tr>`).join('')}
    </tbody></table>`;
  } else if (activeTool === 'cg-weight-balance') {
    const r = calculateCgHeight(rr.cg);
    heading = `Workshop CG Height — ${fmtLen(r.cgHeightMm, unit, 1, 2)} (${r.frontStaticPct.toFixed(1)}% Front)`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>CG Height Above Ground</strong><br/>${fmtLen(r.cgHeightMm, unit, 1, 2)}</div>
      <div class="card"><strong>CG From Front Axle</strong><br/>${fmtLen(r.cgFromFrontMm, unit, 0, 1)}</div>
      <div class="card"><strong>Braking Transfer (${rr.cg.testBrakeG}g)</strong><br/>+${fmtMass(r.brakeTransferKg, unit, 0)} Front</div>
      <div class="card"><strong>Launch Transfer (${rr.cg.testAccelG}g)</strong><br/>+${fmtMass(r.accelTransferKg, unit, 0)} Rear</div>
    </div>`;
  } else if (activeTool === 'tube-stiffness') {
    const a = calculateTubeSection(rr.tubeA);
    const b = calculateTubeSection(rr.tubeB);
    heading = `Chassis Tube Stiffness Comparison — ${rr.tubeA.label} vs ${rr.tubeB.label}`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Tube A (${rr.tubeA.label})</strong><br/>${a.massKgPerM.toFixed(2)} kg/m · Bend EI/kg ${a.bendStiffPerKg.toFixed(1)} · Torsion GJ/kg ${a.torsionStiffPerKg.toFixed(1)}</div>
      <div class="card"><strong>Tube B (${rr.tubeB.label})</strong><br/>${b.massKgPerM.toFixed(2)} kg/m · Bend EI/kg ${b.bendStiffPerKg.toFixed(1)} · Torsion GJ/kg ${b.torsionStiffPerKg.toFixed(1)}</div>
    </div>`;
  } else if (activeTool === 'an-fuel-exhaust') {
    const r = calculateFuelAndExhaust(rr.fuelExhaust);
    heading = `Fuel System & Exhaust Header Sizer — ${rr.fuelExhaust.targetHp} HP / ${rr.fuelExhaust.displacementCc} cc`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Injectors (${rr.fuelExhaust.maxDutyPct}% DC)</strong><br/>${Math.ceil(r.injectorCcMin)} cc/min (${r.injectorLbHr.toFixed(1)} lb/hr)</div>
      <div class="card"><strong>Fuel Pump &amp; AN Lines</strong><br/>${Math.ceil(r.pumpLphAtPressure)} LPH · Feed ${r.recFeedAn} / Ret ${r.recReturnAn}</div>
      <div class="card"><strong>Header Primaries</strong><br/>OD ${fmtLen(r.primaryOdMm, unit, 1, 2)} × L ${fmtLen(r.primaryLengthMm, unit, 0, 1)}</div>
      <div class="card"><strong>Collector &amp; Tailpipe</strong><br/>Collector ID ${fmtLen(r.collectorIdMm, unit, 1, 2)} · Tailpipe Ø${fmtLen(r.tailpipeOdMm, unit, 1, 2)}</div>
    </div>`;
  } else {
    const r = calculateFiaHarness(rr.fiaHarness);
    heading = `FIA Harness Geometry (${r.shoulderAngleDeg.toFixed(1)}° — ${r.shoulderStatus}) & Cage Spec`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Shoulder Belt Angle</strong><br/>${r.shoulderAngleDeg.toFixed(1)}° (${r.shoulderStatus})</div>
      <div class="card"><strong>Lap / Anti-Sub Angles</strong><br/>Lap ${rr.fiaHarness.lapBeltAngleDeg}° · Anti-Sub ${rr.fiaHarness.crotchStrapAngleDeg}°</div>
    </div>
    <table><thead><tr><th>Cage Member</th><th>CDS Minimum</th><th>T45 / 4130</th></tr></thead><tbody>
    ${FIA_CAGE_TUBE_RULES.map((c) => `<tr><td><strong>${c.member}</strong></td><td>${c.cdsMinSpec}</td><td>${c.t45Or4130Spec}</td></tr>`).join('')}
    </tbody></table>`;
  }

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>FormMet — ${heading}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 24px; line-height: 1.45; }
  h1 { font-size: 18px; margin: 0 0 12px; }
  .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 14px; }
  .card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; font-size: 12px; background: #f8fafc; }
  table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left; }
  th { background: #f1f5f9; }
  @media print { body { margin: 10mm; } }
</style>
</head>
<body>
  <h1>FormMet Race &amp; Rally Engineering Card — ${heading}</h1>
  ${bodyHtml}
  <script>window.onload = () => window.print();</script>
</body>
</html>`;

  triggerDownload(`formmet-${activeTool}-card.html`, html, 'text/html;charset=utf-8');
}

export function exportExtendedRaceRallyTableCSV(
  activeTool: ExtendedRaceRallyToolId,
  ext: ExtendedRaceRallyState,
  unit: UnitSystem
) {
  const lines: string[] = [];
  let filename = `formmet-${activeTool}.csv`;

  if (activeTool === 'cone-transition') {
    const r = calculateConeTransition(ext.cone);
    filename = `formmet-cone-flat-pattern-${Math.round(r.bigDiaMm)}x${Math.round(r.smallDiaMm)}mm.csv`;
    lines.push(`# FormMet Sheet Metal Cone & Exhaust Megaphone Flat Pattern`);
    lines.push('Parameter,Value,Unit');
    lines.push(`Base_Diameter_D1,"${fmtLen(r.bigDiaMm, unit, 1, 2)}",${unit}`);
    lines.push(`Top_Diameter_D2,"${fmtLen(r.smallDiaMm, unit, 1, 2)}",${unit}`);
    lines.push(`Axial_Height_H,"${fmtLen(r.heightMm, unit, 1, 2)}",${unit}`);
    lines.push(`Sheet_Thickness_T,"${fmtLen(ext.cone.thicknessMm, unit, 2, 3)}",${unit}`);
    lines.push(`Slant_Length_s,"${fmtLen(r.slantHeightMm, unit, 1, 2)}",${unit}`);
    lines.push(`Half_Taper_Angle,"${r.halfAngleDeg.toFixed(2)}",deg`);
    lines.push(`Included_Taper_Angle,"${r.includedAngleDeg.toFixed(2)}",deg`);
    lines.push(`Flat_Pattern_Large_Radius_R1,"${fmtLen(r.apexLargeRadiusMm, unit, 1, 2)}",${unit}`);
    lines.push(`Flat_Pattern_Small_Radius_R2,"${fmtLen(r.apexSmallRadiusMm, unit, 1, 2)}",${unit}`);
    lines.push(`Developed_Sector_Angle,"${r.sectorAngleDeg.toFixed(2)}",deg`);
    lines.push(`Large_Arc_Chord,"${fmtLen(r.flatChordLargeMm, unit, 1, 2)}",${unit}`);
    lines.push(`Small_Arc_Chord,"${fmtLen(r.flatChordSmallMm, unit, 1, 2)}",${unit}`);
    lines.push(`Blank_Bounding_Width,"${fmtLen(r.flatBoundingWidthMm, unit, 1, 2)}",${unit}`);
    lines.push(`Blank_Bounding_Height,"${fmtLen(r.flatBoundingHeightMm, unit, 1, 2)}",${unit}`);
    lines.push(`Blank_Area,"${(r.blankAreaMm2 / (unit === 'in' ? 645.16 : 1)).toFixed(1)}",${unit === 'in' ? 'sq in' : 'mm2'}`);
    lines.push(`Weight,"${fmtMass(r.massKg, unit, 2)}",${unit === 'in' ? 'lb' : 'kg'}`);
    lines.push(`Internal_Volume_Liters,"${r.internalVolumeLiters.toFixed(2)}",L`);
  } else if (activeTool === 'shafts-splines') {
    const r = calculateShaftsAndSplines(ext.shafts);
    filename = `formmet-shafts-splines-${ext.shafts.selectedSplineId}.csv`;
    lines.push(`# FormMet Halfshafts, Propshaft Whirling & Motorsport Splines`);
    lines.push('Category,Parameter,Value,Unit');
    lines.push(`Halfshaft,Wheel_Peak_Torque,"${Math.round(r.wheelTorquePeakNm)}",Nm`);
    lines.push(`Halfshaft,Torque_Per_Side,"${Math.round(r.halfshaftTorquePerSideNm)}",Nm`);
    lines.push(`Halfshaft,Shaft_Diameter,"${fmtLen(ext.shafts.shaftDiameterMm, unit, 1, 2)}",${unit}`);
    lines.push(`Halfshaft,Torsional_Shear_Stress,"${Math.round(r.torsionalShearStressMPa)}",MPa`);
    lines.push(`Halfshaft,Yield_Safety_Factor,"${r.halfshaftSafetyFactor.toFixed(2)}",ratio`);
    lines.push(`Halfshaft,Windup_Angle,"${r.halfshaftTwistDeg.toFixed(2)}",deg`);
    lines.push(`Halfshaft,Verdict,"${r.halfshaftVerdict}",text`);
    lines.push(`Propshaft,Propshaft_OD,"${fmtLen(ext.shafts.propshaftOdMm, unit, 1, 2)}",${unit}`);
    lines.push(`Propshaft,Propshaft_Length,"${fmtLen(ext.shafts.propshaftLengthMm, unit, 0, 1)}",${unit}`);
    lines.push(`Propshaft,Max_Operating_RPM,"${r.propshaftMaxRpm}",RPM`);
    lines.push(`Propshaft,Critical_Whirling_RPM,"${r.criticalWhirlingRpm}",RPM`);
    lines.push(`Propshaft,Safe_Continuous_RPM,"${r.safeContinuousRpm}",RPM`);
    lines.push(`Propshaft,Whirling_Safety_Factor,"${r.whirlingSafetyFactor.toFixed(2)}",ratio`);
    lines.push(`Propshaft,Propshaft_Verdict,"${r.propshaftVerdict}",text`);
    lines.push('');
    lines.push('# Standard Motorsport Spline Reference Table');
    lines.push('ID,Name,Family,Teeth,Major_Dia_mm,Pitch_Dia_mm,Minor_Dia_mm,Angle,Torque_Cap_Nm,Typical_Application');
    for (const s of MOTORSPORT_SPLINES) {
      lines.push([`"${s.id}"`, `"${s.name}"`, `"${s.family}"`, s.teeth, s.majorDiaMm, s.pitchDiaMm, s.minorDiaMm, `"${s.standardType}"`, s.torqueCapacityNm, `"${s.typicalApplication}"`].join(','));
    }
  } else if (activeTool === 'wheel-offset-scrub') {
    const r = calculateWheelOffsetAndScrub(ext.wheelOffset);
    filename = 'formmet-wheel-offset-scrub.csv';
    lines.push('# FormMet Wheel Offset (ET), Backspacing & Scrub Radius');
    lines.push('Metric,Stock_Wheel,New_Wheel,Delta');
    lines.push(`Rim_Width_in,${ext.wheelOffset.stockWheel.rimWidthIn},${ext.wheelOffset.newWheel.rimWidthIn},${(ext.wheelOffset.newWheel.rimWidthIn - ext.wheelOffset.stockWheel.rimWidthIn).toFixed(2)}`);
    lines.push(`Offset_ET_mm,${ext.wheelOffset.stockWheel.offsetEtMm},${ext.wheelOffset.newWheel.offsetEtMm},${(ext.wheelOffset.newWheel.offsetEtMm - ext.wheelOffset.stockWheel.offsetEtMm).toFixed(1)}`);
    lines.push(`Wheel_Spacer_mm,${ext.wheelOffset.stockWheel.spacerMm},${ext.wheelOffset.newWheel.spacerMm},${(ext.wheelOffset.newWheel.spacerMm - ext.wheelOffset.stockWheel.spacerMm).toFixed(1)}`);
    lines.push(`Effective_ET_mm,${r.stock.effectiveEtMm.toFixed(1)},${r.modified.effectiveEtMm.toFixed(1)},${(r.modified.effectiveEtMm - r.stock.effectiveEtMm).toFixed(1)}`);
    lines.push(`Backspacing_in,${r.stock.backspacingIn.toFixed(2)},${r.modified.backspacingIn.toFixed(2)},${(r.modified.backspacingIn - r.stock.backspacingIn).toFixed(2)}`);
    lines.push(`Outer_Poke_Frontspacing_in,${r.stock.frontspacingIn.toFixed(2)},${r.modified.frontspacingIn.toFixed(2)},${(r.modified.frontspacingIn - r.stock.frontspacingIn).toFixed(2)}`);
    lines.push(`Tire_Radius_mm,${r.stock.tireRadiusMm.toFixed(1)},${r.modified.tireRadiusMm.toFixed(1)},${(r.modified.tireRadiusMm - r.stock.tireRadiusMm).toFixed(1)}`);
    lines.push(`Scrub_Radius_mm,${r.stock.scrubRadiusMm.toFixed(1)},${r.modified.scrubRadiusMm.toFixed(1)},${r.scrubRadiusDeltaMm.toFixed(1)}`);
    lines.push(`Scrub_Classification,"${r.stock.scrubClassification}","${r.modified.scrubClassification}",-`);
    lines.push(`Inner_Strut_Clearance_Delta_mm,-,-,${r.innerStrutClearanceDeltaMm.toFixed(1)}`);
    lines.push(`Outer_Fender_Poke_Delta_mm,-,-,${r.outerFenderPokeDeltaMm.toFixed(1)}`);
    lines.push(`Speedometer_Error_Pct,-,-,${r.speedometerErrorPct.toFixed(2)}%`);
  } else {
    const r = calculateAeroBalance(ext.aero);
    filename = `formmet-aero-balance-${Math.round(ext.aero.speedKmh)}kmh.csv`;
    lines.push('# FormMet Aerodynamic Downforce, Drag & Aero Balance (CoP)');
    lines.push('Parameter,Value,Unit');
    lines.push(`Test_Speed_kmh,"${ext.aero.speedKmh}",km/h`);
    lines.push(`Test_Speed_mph,"${r.speedMph.toFixed(1)}",mph`);
    lines.push(`Dynamic_Pressure,"${r.dynamicPressurePa}",Pa`);
    lines.push(`Front_Splitter_Downforce_N,"${r.frontDownforceN}",N`);
    lines.push(`Front_Splitter_Downforce_kg,"${r.frontDownforceKg}",kg`);
    lines.push(`Front_Splitter_Drag_N,"${r.frontDragN}",N`);
    lines.push(`Rear_Wing_Downforce_N,"${r.rearDownforceN}",N`);
    lines.push(`Rear_Wing_Downforce_kg,"${r.rearDownforceKg}",kg`);
    lines.push(`Rear_Wing_Drag_N,"${r.rearDragN}",N`);
    lines.push(`Total_Downforce_N,"${r.totalDownforceN}",N`);
    lines.push(`Total_Downforce_kg,"${r.totalDownforceKg}",kg`);
    lines.push(`Front_Aero_Balance_Pct,"${r.frontAeroBalancePct.toFixed(1)}",%`);
    lines.push(`Rear_Aero_Balance_Pct,"${(100 - r.frontAeroBalancePct).toFixed(1)}",%`);
    lines.push(`Center_of_Pressure_from_Front_Axle,"${fmtLen(r.copFromFrontAxleMm, unit, 0, 1)}",${unit}`);
    lines.push(`Total_Aero_Drag_N,"${r.totalAeroDragN}",N`);
    lines.push(`Total_Aero_Drag_lbf,"${r.totalAeroDragLbf}",lbf`);
    lines.push(`Lift_to_Drag_Ratio_L_over_D,"${r.aeroEfficiencyLOverD}",ratio`);
    lines.push(`Engine_HP_Penalty_Drag,"${r.hpRequiredToOvercomeAeroDrag}",HP`);
    lines.push(`Aero_Balance_Verdict,"${r.balanceVerdict}",text`);
  }

  triggerDownload(filename, lines.join('\n'), 'text/csv;charset=utf-8');
}

export function exportExtendedRaceRallyShopCardHTML(
  activeTool: ExtendedRaceRallyToolId,
  ext: ExtendedRaceRallyState,
  unit: UnitSystem
) {
  let heading = 'Motorsport & Fabrication Card';
  let bodyHtml = '';

  if (activeTool === 'cone-transition') {
    const r = calculateConeTransition(ext.cone);
    heading = `Sheet Metal Cone Wrapper — Ø${fmtLen(r.bigDiaMm, unit, 1, 2)} to Ø${fmtLen(r.smallDiaMm, unit, 1, 2)} × H ${fmtLen(r.heightMm, unit, 1, 2)}`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Developed Flat Arc Radii</strong><br/>Large R1 = ${fmtLen(r.apexLargeRadiusMm, unit, 1, 2)}<br/>Small R2 = ${fmtLen(r.apexSmallRadiusMm, unit, 1, 2)}</div>
      <div class="card"><strong>Developed Sector Angle</strong><br/><span style="font-size:18px;font-weight:bold;color:#2563eb;">${r.sectorAngleDeg.toFixed(2)}°</span><br/>Slant s = ${fmtLen(r.slantHeightMm, unit, 1, 2)}</div>
      <div class="card"><strong>Blank Dimensions (W × H)</strong><br/>${fmtLen(r.flatBoundingWidthMm, unit, 1, 2)} × ${fmtLen(r.flatBoundingHeightMm, unit, 1, 2)}<br/>Chord = ${fmtLen(r.flatChordLargeMm, unit, 1, 2)}</div>
      <div class="card"><strong>Mass &amp; Internal Volume</strong><br/>${fmtMass(r.massKg, unit, 2)} (T=${fmtLen(ext.cone.thicknessMm, unit, 2, 3)})<br/>Volume: ${r.internalVolumeLiters.toFixed(2)} Liters</div>
    </div>
    <div style="margin-top:10px;padding:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:11px;">
      <strong>Workshop Rolling Tip:</strong> Scribe centerline perpendicular to chord before rolling. Set neutral axis bending diameter (D_mean = D - T). Roll progressive passes along radial rays toward apex.
    </div>`;
  } else if (activeTool === 'shafts-splines') {
    const r = calculateShaftsAndSplines(ext.shafts);
    heading = `Halfshaft Torsion & Propshaft Whirling — ${r.halfshaftVerdict}`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Peak Wheel &amp; Shaft Torque</strong><br/>Entering Diff: ${Math.round(r.wheelTorquePeakNm)} Nm<br/>Per Halfshaft: <strong>${Math.round(r.halfshaftTorquePerSideNm)} Nm</strong></div>
      <div class="card"><strong>Halfshaft Stress &amp; Yield Safety</strong><br/>Tau = ${Math.round(r.torsionalShearStressMPa)} MPa<br/><strong>Safety Factor: ${r.halfshaftSafetyFactor.toFixed(2)}x</strong> (Twist ${r.halfshaftTwistDeg.toFixed(2)}°)</div>
      <div class="card"><strong>Propshaft Whirling RPM</strong><br/>Critical: <strong>${r.criticalWhirlingRpm} RPM</strong><br/>Safe (85%): ${r.safeContinuousRpm} RPM (Max Op: ${r.propshaftMaxRpm} RPM)</div>
      <div class="card"><strong>Whirling Safety Margin</strong><br/><strong>${r.whirlingSafetyFactor.toFixed(2)}x</strong> · ${r.propshaftVerdict}</div>
    </div>
    <table><thead><tr><th>Spline Family</th><th>Teeth</th><th>Major Ø</th><th>Minor Ø</th><th>Rating</th><th>Typical Use</th></tr></thead><tbody>
    ${MOTORSPORT_SPLINES.map((s) => `<tr ${s.id === ext.shafts.selectedSplineId ? 'style="background:#eff6ff;font-weight:bold;"' : ''}><td>${s.name}</td><td>${s.teeth}</td><td>${s.majorDiaMm} mm</td><td>${s.minorDiaMm} mm</td><td>${s.torqueCapacityNm} Nm</td><td>${s.typicalApplication}</td></tr>`).join('')}
    </tbody></table>`;
  } else if (activeTool === 'wheel-offset-scrub') {
    const r = calculateWheelOffsetAndScrub(ext.wheelOffset);
    heading = `Wheel Offset, Backspacing & Scrub Radius — ${r.modified.scrubClassification}`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Inner Strut Clearance</strong><br/><strong style="font-size:15px;color:${r.innerStrutClearanceDeltaMm < 0 ? '#dc2626' : '#16a34a'};">${r.innerStrutClearanceDeltaMm >= 0 ? '+' : ''}${r.innerStrutClearanceDeltaMm.toFixed(1)} mm</strong><br/>(${r.innerStrutClearanceDeltaMm < 0 ? 'CLOSER to strut' : 'More clearance'})</div>
      <div class="card"><strong>Outer Fender Poke</strong><br/><strong style="font-size:15px;color:${r.outerFenderPokeDeltaMm > 15 ? '#ea580c' : '#2563eb'};">${r.outerFenderPokeDeltaMm >= 0 ? '+' : ''}${r.outerFenderPokeDeltaMm.toFixed(1)} mm</strong><br/>(Extends out toward fender lip)</div>
      <div class="card"><strong>Scrub Radius (Stock → New)</strong><br/>${r.stock.scrubRadiusMm.toFixed(1)} mm → <strong>${r.modified.scrubRadiusMm.toFixed(1)} mm</strong><br/>Change: ${r.scrubRadiusDeltaMm >= 0 ? '+' : ''}${r.scrubRadiusDeltaMm.toFixed(1)} mm (${r.modified.scrubClassification})</div>
      <div class="card"><strong>Tire Diameter &amp; Speedo Error</strong><br/>Speedo Reads: <strong>${r.speedometerErrorPct >= 0 ? '+' : ''}${r.speedometerErrorPct.toFixed(2)}%</strong><br/>Rolling Dia: ${(r.modified.tireRadiusMm * 2).toFixed(1)} mm</div>
    </div>
    <div style="margin-top:10px;padding:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:11px;">
      <strong>Handling Verdict:</strong> ${r.handlingNote}
    </div>`;
  } else {
    const r = calculateAeroBalance(ext.aero);
    heading = `Aero Balance & Downforce — ${fmtSpeed(ext.aero.speedKmh, unit, 0)} (${r.frontAeroBalancePct.toFixed(1)}% Front)`;
    bodyHtml = `<div class="grid">
      <div class="card"><strong>Total Downforce @ ${fmtSpeed(ext.aero.speedKmh, unit, 0)}</strong><br/><span style="font-size:18px;font-weight:bold;color:#2563eb;">${fmtMass(r.totalDownforceKg, unit, 1)}</span> (${r.totalDownforceN} N)</div>
      <div class="card"><strong>Aero Balance Distribution</strong><br/>Front: <strong>${r.frontAeroBalancePct.toFixed(1)}%</strong> (${fmtMass(r.frontDownforceKg, unit, 1)})<br/>Rear: <strong>${(100 - r.frontAeroBalancePct).toFixed(1)}%</strong> (${fmtMass(r.rearDownforceKg, unit, 1)})</div>
      <div class="card"><strong>Center of Pressure (CoP)</strong><br/><strong>${fmtLen(r.copFromFrontAxleMm, unit, 0, 1)}</strong> behind front axle<br/>Wheelbase: ${fmtLen(ext.aero.wheelbaseMm, unit, 0, 1)}</div>
      <div class="card"><strong>Aero Drag &amp; HP Penalty</strong><br/>Drag Force: ${Math.round(r.totalAeroDragN)} N (${r.totalAeroDragLbf} lbf)<br/><strong>Engine Power to Drag: ${r.hpRequiredToOvercomeAeroDrag} HP</strong> (L/D ${r.aeroEfficiencyLOverD})</div>
    </div>
    <div style="margin-top:10px;padding:8px;border:1px solid #cbd5e1;background:#f8fafc;font-size:11px;">
      <strong>High-Speed Handling Verdict:</strong> ${r.balanceVerdict}
    </div>`;
  }

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>FormMet — ${heading}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 24px; line-height: 1.45; }
  h1 { font-size: 18px; margin: 0 0 12px; }
  .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 14px; }
  .card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; font-size: 12px; background: #f8fafc; }
  table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 8px; text-align: left; }
  th { background: #f1f5f9; }
  @media print { body { margin: 10mm; } }
</style>
</head>
<body>
  <h1>FormMet Motorsport &amp; Fabrication Card — ${heading}</h1>
  ${bodyHtml}
  <script>window.onload = () => window.print();</script>
</body>
</html>`;

  triggerDownload(`formmet-${activeTool}-card.html`, html, 'text/html;charset=utf-8');
}

