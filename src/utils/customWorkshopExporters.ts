import {
  ACadVersion,
  CadDocument,
  Color,
  DxfWriter,
  Layer,
  Line,
  TextEntity,
  UnitsType,
  XYZ,
} from '@node-projects/acad-ts';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from './engineeringRefMath';
import { fmtMass } from './raceRallyRefMath';
import {
  calculateCoolingSizing,
  calculateIntakePlenum,
  calculatePedalBoxClutch,
  calculatePropshaftSwap,
  PROPSHAFT_MATERIALS,
  UJOINT_SERIES_SPECS,
} from './customWorkshopMathA';
import {
  calculateCustomFuelTank,
  calculateHardlineFlare,
  calculateLouvreLayout,
  calculatePlasmaOxyCutting,
  calculateWheelTubSweeper,
  CustomFuelTankInput,
  CustomWorkshopState,
  CustomWorkshopToolId,
  LouvreLayoutInput,
} from './customWorkshopMathB';

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ============================================================================
// 2D DXF EXPORTERS FOR LOUVRE PUNCH TEMPLATE & CUSTOM ALLOY FUEL TANK PANELS
// ============================================================================

export function exportLouvreLayoutDXF(input: LouvreLayoutInput, unit: UnitSystem) {
  const res = calculateLouvreLayout(input);
  const doc = new CadDocument();
  if (doc.header) {
    doc.header.version = ACadVersion.AC1015;
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
  }

  const scale = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * scale).toFixed(4));

  const outlineLayer = new Layer('PANEL_ZONE');
  outlineLayer.color = new Color(7);
  const punchLayer = new Layer('LOUVRE_PUNCH_OUTLINE');
  punchLayer.color = new Color(1);
  const centerLayer = new Layer('PUNCH_CENTERS');
  centerLayer.color = new Color(5);
  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(3);

  doc.layers?.add(outlineLayer);
  doc.layers?.add(punchLayer);
  doc.layers?.add(centerLayer);
  doc.layers?.add(textLayer);

  const addLine = (x1: number, y1: number, x2: number, y2: number, layer: Layer) => {
    const l = new Line(new XYZ(s(x1), s(y1), 0), new XYZ(s(x2), s(y2), 0));
    l.layer = layer;
    doc.entities?.add(l);
  };

  // Panel zone rectangle
  addLine(0, 0, input.panelZoneWidthMm, 0, outlineLayer);
  addLine(input.panelZoneWidthMm, 0, input.panelZoneWidthMm, input.panelZoneLengthMm, outlineLayer);
  addLine(input.panelZoneWidthMm, input.panelZoneLengthMm, 0, input.panelZoneLengthMm, outlineLayer);
  addLine(0, input.panelZoneLengthMm, 0, 0, outlineLayer);

  const hw = input.louvreWidthMm / 2;
  const hd = input.louvreDepthMm / 2;
  for (const pt of res.points) {
    const rad = (pt.angleDeg * Math.PI) / 180;
    const c = Math.cos(rad);
    const sn = Math.sin(rad);
    const rot = (dx: number, dy: number): [number, number] => [
      pt.cxMm + dx * c - dy * sn,
      pt.cyMm + dx * sn + dy * c,
    ];
    const p1 = rot(-hw, -hd);
    const p2 = rot(hw, -hd);
    const p3 = rot(hw, hd);
    const p4 = rot(-hw, hd);
    addLine(p1[0], p1[1], p2[0], p2[1], punchLayer);
    addLine(p2[0], p2[1], p3[0], p3[1], punchLayer);
    addLine(p3[0], p3[1], p4[0], p4[1], punchLayer);
    addLine(p4[0], p4[1], p1[0], p1[1], punchLayer);

    // Crosshair at punch center
    const cl = rot(-6, 0);
    const cr = rot(6, 0);
    const ct = rot(0, -6);
    const cb = rot(0, 6);
    addLine(cl[0], cl[1], cr[0], cr[1], centerLayer);
    addLine(ct[0], ct[1], cb[0], cb[1], centerLayer);
  }

  const label = new TextEntity(
    `FORMMETAL LOUVRE LAYOUT: ${res.totalLouvres}x (${input.columns}C x ${input.rowsPerColumn}R) ${input.louvreWidthMm}mm DIE | VENT ${res.totalVentAreaCm2.toFixed(0)} cm2`
  );
  label.insertPoint = new XYZ(0, s(-22), 0);
  label.height = s(8);
  label.layer = textLayer;
  doc.entities?.add(label);

  const chunks: string[] = [];
  DxfWriter.writeToStream({ write(c: string) { chunks.push(c); } }, doc, false);
  triggerDownload(
    `formmetal-louvre-layout-${input.columns}x${input.rowsPerColumn}.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

export function exportFuelTankPanelsDXF(input: CustomFuelTankInput, unit: UnitSystem) {
  const res = calculateCustomFuelTank(input);
  const doc = new CadDocument();
  if (doc.header) {
    doc.header.version = ACadVersion.AC1015;
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
  }

  const scale = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * scale).toFixed(4));

  const cutLayer = new Layer('CUT_OUTLINE');
  cutLayer.color = new Color(7);
  const textLayer = new Layer('LABELS');
  textLayer.color = new Color(3);
  doc.layers?.add(cutLayer);
  doc.layers?.add(textLayer);

  const addRect = (x: number, y: number, w: number, h: number) => {
    const pts: Array<[number, number, number, number]> = [
      [x, y, x + w, y],
      [x + w, y, x + w, y + h],
      [x + w, y + h, x, y + h],
      [x, y + h, x, y],
    ];
    for (const [x1, y1, x2, y2] of pts) {
      const l = new Line(new XYZ(s(x1), s(y1), 0), new XYZ(s(x2), s(y2), 0));
      l.layer = cutLayer;
      doc.entities?.add(l);
    }
  };

  let curY = 0;
  const gap = 30;
  for (const item of res.cutList) {
    let curX = 0;
    for (let q = 0; q < item.qty; q++) {
      addRect(curX, curY, item.widthMm, item.heightMm);
      const t = new TextEntity(
        `${item.part} #${q + 1} (${Math.round(item.widthMm)}x${Math.round(item.heightMm)}mm)`
      );
      t.insertPoint = new XYZ(s(curX + 8), s(curY + item.heightMm * 0.5), 0);
      t.height = s(10);
      t.layer = textLayer;
      doc.entities?.add(t);
      curX += item.widthMm + gap;
    }
    curY += item.heightMm + gap + 15;
  }

  const chunks: string[] = [];
  DxfWriter.writeToStream({ write(c: string) { chunks.push(c); } }, doc, false);
  triggerDownload(
    `formmetal-alloy-fuel-tank-${Math.round(res.netUsableVolumeL)}L.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

// ============================================================================
// CSV EXPORTER FOR REFS 35–43
// ============================================================================

export function exportCustomWorkshopCSV(
  toolId: CustomWorkshopToolId,
  state: CustomWorkshopState,
  unit: UnitSystem
) {
  let filename = `formmetal-${toolId}.csv`;
  let rows: string[][] = [];

  switch (toolId) {
    case 'propshaft-driveline-swap': {
      const i = state.propshaftSwap;
      const r = calculatePropshaftSwap(i);
      rows = [
        ['Parameter', 'Value'],
        ['Preset', i.presetName],
        ['Tube Material', PROPSHAFT_MATERIALS[i.materialId].name],
        ['U-Joint Series', UJOINT_SERIES_SPECS[i.uJointSeries].name],
        ['Center-to-Center Length', fmtLen(r.centerToCenterLengthMm, unit, 1, 2)],
        ['Weld-to-Weld Tube Cut Length', fmtLen(r.tubeCutLengthMm, unit, 1, 2)],
        ['Front U-Joint Working Angle (deg)', r.frontJointAngleDeg.toFixed(2)],
        ['Rear U-Joint Angle Loaded (deg)', r.rearJointUnderLoadDeg.toFixed(2)],
        ['Loaded Phase Mismatch (deg)', r.loadedCancellationErrorDeg.toFixed(2)],
        ['Recommended Static Pinion Angle (deg)', r.recommendedPinionSlopeDeg.toFixed(2)],
        ['Pinion Shim Adjustment (deg)', r.pinionShimCorrectionDeg.toFixed(2)],
        ['Peak Shaft RPM', Math.round(r.peakPropshaftRpm).toString()],
        ['Critical Whirling RPM', Math.round(r.criticalWhirlRpm).toString()],
        ['Whirl Safety Factor', `${r.whirlSafetyFactor.toFixed(2)}x`],
        ['Peak 1st-Gear Torque (Nm)', Math.round(r.peakPropshaftTorqueNm).toString()],
        ['Tube Yield Torque (Nm)', Math.round(r.tubeYieldTorqueNm).toString()],
        ['Shaft Assembly Mass', fmtMass(r.shaftMassKg, unit, 2)],
      ];
      break;
    }

    case 'cooling-intercooler-sizing': {
      const i = state.coolingSizing;
      const r = calculateCoolingSizing(i);
      rows = [
        ['Subsystem', 'Metric', 'Target / Spec', 'Margin'],
        ['Engine', 'Target Power', `${i.targetHp} HP (${i.inductionType})`, i.dutyCycle],
        ['Radiator', 'Coolant Heat Rejection', `${r.coolantHeatRejectKw.toFixed(1)} kW (${Math.round(r.coolantHeatRejectBtuHr)} BTU/hr)`, ''],
        ['Radiator', 'Frontal Core Area', `${Math.round(r.radFrontalAreaCm2)} cm2 (Req ${Math.round(r.radRequiredAreaCm2)} cm2)`, `${r.radCapacityMarginPct.toFixed(0)}%`],
        ['Radiator', 'Fan Airflow', `${i.fanCfm} CFM (Req ${r.recommendedFanCfm} CFM)`, `${r.fanMarginPct.toFixed(0)}%`],
        ['Radiator', 'Water Pump Flow Target', `${r.recommendedPumpLpm.toFixed(0)} L/min`, `Hose Ø${r.radHeaderInletMm} mm`],
        ['Intercooler', 'Compressor Outlet -> IC Outlet', `${r.compressorOutletTempC.toFixed(0)} C -> ${r.icOutletTempC.toFixed(0)} C`, `${r.icThermalEfficiencyPct.toFixed(0)}% eff`],
        ['Intercooler', 'Core Volume', `${r.icCoreVolumeL.toFixed(1)} L (Req ${r.icRequiredVolumeL.toFixed(1)} L)`, `${r.icMarginPct.toFixed(0)}%`],
        ['Oil Cooler', 'Oil Heat Rejection', `${r.oilHeatRejectKw.toFixed(1)} kW (${i.oilCoolerRows} rows vs ${r.oilRequiredRows} req)`, `${r.oilMarginPct.toFixed(0)}% · ${r.recommendedOilAnSize}`],
      ];
      break;
    }

    case 'intake-plenum-runner': {
      const i = state.intakePlenum;
      const r = calculateIntakePlenum(i);
      rows = [
        ['Harmonic Order', 'Total Tuned Length', 'External Runner Length', 'Tuned RPM', 'Notes'],
        ...r.harmonicTable.map((h) => [
          `${h.harmonic}th`,
          fmtLen(h.totalLengthMm, unit, 1, 2),
          fmtLen(h.externalRunnerMm, unit, 1, 2),
          `${h.tunedRpm}`,
          h.note,
        ]),
        [],
        ['Recommended Runner ID', fmtLen(r.recommendedRunnerIdMm, unit, 1, 2), 'Mean Gas Velocity', `${r.meanGasVelocityMs.toFixed(1)} m/s`, ''],
        ['Velocity Stack Lip OD', fmtLen(r.velocityStackLipOdMm, unit, 1, 2), 'Bellmouth Radius', fmtLen(r.velocityStackFlareRadiusMm, unit, 1, 2), ''],
        ['Recommended Plenum Volume', `${r.recommendedPlenumVolumeL.toFixed(2)} L`, 'Throttle Body Bore', `${r.recommendedThrottleBodyMm} mm`, ''],
      ];
      break;
    }

    case 'pedal-box-clutch': {
      const i = state.pedalBoxClutch;
      const r = calculatePedalBoxClutch(i);
      rows = [
        ['Master Bore (in)', 'Master Bore (mm)', 'Bearing Stroke (mm)', 'Pedal Force (N)', 'Line Pressure (bar)', 'Verdict'],
        ...r.boreComparison.map((b) => [
          b.boreIn.toFixed(3),
          b.boreMm.toFixed(2),
          b.bearingStrokeMm.toFixed(2),
          Math.round(b.pedalForceN).toString(),
          b.linePressureBar.toFixed(1),
          b.verdict,
        ]),
        [],
        ['Selected Master Bore', `${i.masterBoreIn.toFixed(3)} in`, 'Pedal Stop Travel', `${r.pedalStopTravelMm.toFixed(0)} mm`, 'Displaced Fluid', `${r.fluidDisplacedCc.toFixed(2)} cc`],
      ];
      break;
    }

    case 'louvre-layout-guide': {
      const i = state.louvreLayout;
      const r = calculateLouvreLayout(i);
      rows = [
        ['Index', 'Column', 'Row', `Center X (${unit})`, `Center Y (${unit})`, 'Angle (deg)'],
        ...r.points.map((p) => [
          String(p.index),
          String(p.col),
          String(p.row),
          fmtLen(p.cxMm, unit, 1, 2),
          fmtLen(p.cyMm, unit, 1, 2),
          p.angleDeg.toFixed(1),
        ]),
      ];
      break;
    }

    case 'custom-fuel-tank': {
      const i = state.customFuelTank;
      const r = calculateCustomFuelTank(i);
      rows = [
        ['Panel / Component', 'Qty', `Width (${unit})`, `Height (${unit})`, 'Fabrication Notes'],
        ...r.cutList.map((c) => [
          c.part,
          String(c.qty),
          fmtLen(c.widthMm, unit, 1, 2),
          fmtLen(c.heightMm, unit, 1, 2),
          c.notes,
        ]),
        [],
        ['Net Usable Volume', `${r.netUsableVolumeL.toFixed(1)} L (${r.netUsableUkGal.toFixed(1)} UK gal)`, 'Dry / Wet Mass', `${fmtMass(r.dryTankMassKg, unit, 1)} / ${fmtMass(r.wetTotalMassKg, unit, 1)}`, `TIG Seams ${r.totalWeldSeamM.toFixed(1)} m`],
      ];
      break;
    }

    case 'wheel-tub-arch-sweeper': {
      const i = state.wheelTubSweeper;
      const r = calculateWheelTubSweeper(i);
      rows = [
        ['Metric', 'Value'],
        ['Tire Spec', `${i.tireWidthMm}/${i.aspectRatioPct}R${i.rimDiaIn} on ${i.wheelWidthIn}J ET${i.wheelOffsetEtMm}`],
        ['Tire Outer Diameter', fmtLen(r.tireOuterDiaMm, unit, 1, 2)],
        ['Swept Inner Max from Hub', fmtLen(r.sweptInnerMaxFromHubMm, unit, 1, 2)],
        ['Swept Outer Max from Hub', fmtLen(r.sweptOuterMaxFromHubMm, unit, 1, 2)],
        ['Required Tub Radius', fmtLen(r.requiredTubRadiusMm, unit, 1, 2)],
        ['Tub Wrapper Strip Blank Arc', fmtLen(r.requiredTubBlankArcLenMm, unit, 0, 1)],
        ['Inner Clearance Margin', fmtLen(r.innerClearanceMarginMm, unit, 1, 2)],
        ['Outer Arch Margin', fmtLen(r.outerArchMarginMm, unit, 1, 2)],
        ['Arch Flare Needed', fmtLen(r.archFlareNeededMm, unit, 1, 2)],
        ['Inner Tub/Rail Notch Needed', fmtLen(r.innerNotchNeededMm, unit, 1, 2)],
      ];
      break;
    }

    case 'hardline-flare-fittings': {
      const r = calculateHardlineFlare(state.hardlineFlare);
      rows = [
        ['Tube Size', 'OD (mm)', 'AN Dash', 'SAE 45° Double', 'DIN ISO Bubble', 'AN / JIC 37°', 'Wrench Hex', 'Typical Use'],
        ...r.referenceMatrix.map((m) => [
          m.tubeSize,
          m.odMm.toFixed(2),
          m.anDash,
          m.sae45Thread,
          m.dinBubbleThread,
          m.an37Thread,
          m.wrenchHex,
          m.typicalUse,
        ]),
      ];
      break;
    }

    case 'plasma-oxy-cutting': {
      const i = state.plasmaOxy;
      const r = calculatePlasmaOxyCutting(i);
      rows = [
        ['Thickness (mm)', 'Amps / Tip', 'Kerf (mm)', 'CAD Offset (mm)', 'Speed (mm/min)', 'Pierce Delay (s)', 'Gas / Air'],
        ...r.chartRows.map((c) => [
          c.thicknessMm.toFixed(1),
          c.ampsOrTip,
          c.kerfMm.toFixed(2),
          (c.kerfMm / 2).toFixed(2),
          String(c.speedMmMin),
          c.pierceDelaySec.toFixed(2),
          c.pressureBar,
        ]),
      ];
      filename = `formmetal-${i.process}-${i.material}.csv`;
      break;
    }
  }

  const csv = rows
    .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  triggerDownload(filename, csv, 'text/csv;charset=utf-8');
}

// ============================================================================
// SHOP REFERENCE CARD PDF EXPORTER FOR REFS 35–43
// ============================================================================

export function exportCustomWorkshopShopCardPDF(
  toolId: CustomWorkshopToolId,
  state: CustomWorkshopState,
  unit: UnitSystem
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 12;

  const drawHeader = (title: string, subtitle: string) => {
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageW, 22, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.text(`FORMMETAL — ${title}`, margin, 9.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(203, 213, 225);
    doc.text(subtitle, margin, 16);
  };

  let head: string[][] = [['Parameter', 'Value', 'Notes']];
  let body: string[][] = [];
  let warnings: string[] = [];
  let notes: string[] = [];

  switch (toolId) {
    case 'propshaft-driveline-swap': {
      const i = state.propshaftSwap;
      const r = calculatePropshaftSwap(i);
      drawHeader(
        'REF 35: PROPSHAFT & DRIVELINE SWAP SHEET',
        `${i.presetName} · ${PROPSHAFT_MATERIALS[i.materialId].name} · ${UJOINT_SERIES_SPECS[i.uJointSeries].name}`
      );
      body = [
        ['Center-to-Center Length', fmtLen(r.centerToCenterLengthMm, unit, 1, 2), `Horizontal ${fmtLen(i.flangeToFlangeMm, unit, 0, 1)}, Drop ${fmtLen(i.verticalDropMm, unit, 0, 1)}`],
        ['Tube Weld-to-Weld Cut Length', fmtLen(r.tubeCutLengthMm, unit, 1, 2), `Deducts ${fmtLen(i.slipYokeAllowanceMm, unit, 0, 1)} yoke/flange stack`],
        ['Front / Rear U-Joint Angles (Loaded)', `${r.frontJointAngleDeg.toFixed(1)}° / ${r.rearJointUnderLoadDeg.toFixed(1)}°`, `Loaded mismatch ${r.loadedCancellationErrorDeg.toFixed(2)}° (target ≤ 1.0°)`],
        ['Pinion Shim Recommendation', `${r.pinionShimCorrectionDeg >= 0 ? '+' : ''}${r.pinionShimCorrectionDeg.toFixed(1)}°`, `Set static pinion to ${r.recommendedPinionSlopeDeg.toFixed(1)}° nose up`],
        ['Critical Whirling Speed', `${Math.round(r.criticalWhirlRpm)} RPM`, `Peak shaft ${Math.round(r.peakPropshaftRpm)} RPM (${r.whirlSafetyFactor.toFixed(2)}× safety)`],
        ['Peak 1st-Gear Torque / Tube Yield', `${Math.round(r.peakPropshaftTorqueNm)} / ${Math.round(r.tubeYieldTorqueNm)} Nm`, `FOS ${r.tubeTorqueSafetyFactor.toFixed(2)}× · Assembly ${fmtMass(r.shaftMassKg, unit, 2)}`],
      ];
      warnings = r.warnings;
      notes = r.notes;
      break;
    }

    case 'cooling-intercooler-sizing': {
      const i = state.coolingSizing;
      const r = calculateCoolingSizing(i);
      drawHeader(
        'REF 36: RADIATOR, INTERCOOLER & OIL COOLER SPEC',
        `${i.targetHp} HP · ${i.inductionType.toUpperCase()} · ${i.dutyCycle.toUpperCase()} · Ambient ${i.ambientTempC}°C`
      );
      body = [
        ['Coolant Heat Rejection', `${r.coolantHeatRejectKw.toFixed(1)} kW`, `${Math.round(r.coolantHeatRejectBtuHr)} BTU/hr`],
        ['Radiator Core Area vs Required', `${Math.round(r.radFrontalAreaCm2)} vs ${Math.round(r.radRequiredAreaCm2)} cm²`, `Margin ${r.radCapacityMarginPct >= 0 ? '+' : ''}${r.radCapacityMarginPct.toFixed(0)}% (${i.radRows}-row)`],
        ['Electric Fan & Water Pump', `${r.recommendedFanCfm} CFM / ${r.recommendedPumpLpm.toFixed(0)} L/min`, `Installed fan ${i.fanCfm} CFM · Hose Ø${r.radHeaderInletMm} mm`],
        ['Intercooler Thermal Drop', r.isBoosted ? `${r.compressorOutletTempC.toFixed(0)}°C → ${r.icOutletTempC.toFixed(0)}°C` : 'N/A (Naturally Aspirated)', r.isBoosted ? `Eff ${r.icThermalEfficiencyPct.toFixed(0)}% · ΔP ${r.icPressureDropBar.toFixed(2)} bar · Vol ${r.icCoreVolumeL.toFixed(1)} L` : ''],
        ['Oil Cooler Sizing', `${r.oilHeatRejectKw.toFixed(1)} kW (${i.oilCoolerRows} rows)`, `Req ≥ ${r.oilRequiredRows} rows · Plumb with ${r.recommendedOilAnSize}`],
      ];
      warnings = r.warnings;
      notes = r.recommendations;
      break;
    }

    case 'intake-plenum-runner': {
      const i = state.intakePlenum;
      const r = calculateIntakePlenum(i);
      drawHeader(
        'REF 37: INTAKE PLENUM, VELOCITY STACK & RUNNER SPEC',
        `${i.cylinders}-Cyl ${i.displacementCc} cc · ${i.architecture.toUpperCase()} · Peak ${i.targetPeakPowerRpm} RPM`
      );
      body = [
        ['Total Acoustic Tuned Length', fmtLen(r.totalTunedLengthMm, unit, 1, 2), `${i.harmonicOrder}th harmonic @ ${i.targetPeakPowerRpm} RPM (c = ${r.speedOfSoundMs.toFixed(0)} m/s)`],
        ['Fabricated External Runner Length', fmtLen(r.externalRunnerLengthMm, unit, 1, 2), `Deducts ${fmtLen(i.headPortLengthMm, unit, 0, 1)} cylinder head port`],
        ['Recommended Runner ID', fmtLen(r.recommendedRunnerIdMm, unit, 1, 2), `Mean port velocity ${r.meanGasVelocityMs.toFixed(1)} m/s`],
        ['Velocity Stack Bellmouth', `Lip OD ${fmtLen(r.velocityStackLipOdMm, unit, 1, 2)}`, `Flare R${fmtLen(r.velocityStackFlareRadiusMm, unit, 1, 2)} · Min roof clearance ${fmtLen(r.velocityStackClearanceToWallMm, unit, 0, 1)}`],
        ['Plenum Volume & Throttle Body', `${r.recommendedPlenumVolumeL.toFixed(2)} L (${Math.round(r.recommendedPlenumVolumeCuIn)} cu.in.)`, `Throttle body Ø${r.recommendedThrottleBodyMm} mm`],
      ];
      warnings = r.warnings;
      notes = r.notes;
      break;
    }

    case 'pedal-box-clutch': {
      const i = state.pedalBoxClutch;
      const r = calculatePedalBoxClutch(i);
      drawHeader(
        'REF 38: PEDAL BOX & HYDRAULIC CLUTCH SIZING',
        `Pedal Ratio ${i.pedalRatio}:1 · Master ${i.masterBoreIn.toFixed(3)}" · ${i.slaveType === 'concentric-csc' ? 'Concentric CSC' : 'External Slave + Fork'}`
      );
      body = [
        ['Total Mechanical × Hydraulic Advantage', `${r.totalMechanicalAdvantage.toFixed(1)}:1`, `Hydraulic ratio ${r.hydraulicRatio.toFixed(2)}:1`],
        ['Bearing Stroke (Effective)', `${r.bearingStrokeMm.toFixed(2)} mm (${r.effectiveReleaseTravelMm.toFixed(2)} mm)`, `Target ≥ ${i.requiredBearingTravelMm} mm · Max limit ${i.maxOverstrokeMm} mm`],
        ['Pedal Effort & Line Pressure', `${Math.round(r.pedalForceN)} N (${Math.round(r.pedalForceLbf)} lbf)`, `${r.linePressureBar.toFixed(1)} bar (${Math.round(r.linePressurePsi)} PSI)`],
        ['Recommended Pedal Stop Setting', `${r.pedalStopTravelMm.toFixed(0)} mm pad travel`, `Recommended master bore: ${r.recommendedBoreIn.toFixed(3)}"`],
      ];
      warnings = r.warnings;
      notes = r.notes;
      break;
    }

    case 'louvre-layout-guide': {
      const i = state.louvreLayout;
      const r = calculateLouvreLayout(i);
      drawHeader(
        'REF 39: BONNET / FENDER LOUVRE LAYOUT SHEET',
        `${r.totalLouvres} Louvres (${i.columns} Cols × ${i.rowsPerColumn} Rows) · Die ${fmtLen(i.louvreWidthMm, unit, 1, 2)} · ${i.sheetThicknessMm} mm ${i.sheetAlloy}`
      );
      body = [
        ['Pattern Footprint', `${fmtLen(r.patternWidthMm, unit, 1, 2)} × ${fmtLen(r.patternLengthMm, unit, 1, 2)}`, `Margins: Side ${fmtLen(r.sideMarginMm, unit, 1, 2)} / End ${fmtLen(r.endMarginMm, unit, 1, 2)}`],
        ['Row Pitch & Flat Web', `Pitch ${fmtLen(i.rowPitchMm, unit, 1, 2)} · Web ${fmtLen(r.flatWebBetweenRowsMm, unit, 1, 2)}`, `Col gap ${fmtLen(i.columnGapMm, unit, 1, 2)} · Stagger ${i.staggerPct}%`],
        ['Total Free Venting Area', `${r.totalVentAreaCm2.toFixed(0)} cm² (${r.totalVentAreaIn2.toFixed(1)} in²)`, `${r.openAreaPct.toFixed(1)}% open zone area`],
        ['Estimated Punch Tonnage', `${r.pressForceUsTons.toFixed(1)} US Tons (${r.pressForceKn.toFixed(1)} kN)`, 'Per single louvre shear + form stroke'],
      ];
      warnings = r.warnings;
      notes = r.notes;
      break;
    }

    case 'custom-fuel-tank': {
      const i = state.customFuelTank;
      const r = calculateCustomFuelTank(i);
      drawHeader(
        'REF 40: CUSTOM ALLOY FUEL TANK CUT-LIST & SPEC',
        `${r.netUsableVolumeL.toFixed(1)} L Net (${r.netUsableUkGal.toFixed(1)} UK gal) · ${i.wallThicknessMm} mm 5052-H32 · ${i.bafflesWidthwise}×${i.bafflesDepthwise} Baffles`
      );
      head = [['Panel / Baffle', 'Qty', 'Cut Dimensions', 'Shop Notes']];
      body = r.cutList.map((c) => [
        c.part,
        String(c.qty),
        `${fmtLen(c.widthMm, unit, 1, 2)} × ${fmtLen(c.heightMm, unit, 1, 2)}`,
        c.notes,
      ]);
      warnings = r.warnings;
      notes = [
        `Dry Mass: ${fmtMass(r.dryTankMassKg, unit, 1)} · Full Wet Mass (${i.fuelType}): ${fmtMass(r.wetTotalMassKg, unit, 1)} · Total TIG Seams: ${r.totalWeldSeamM.toFixed(1)} m`,
        ...r.notes,
      ];
      break;
    }

    case 'wheel-tub-arch-sweeper': {
      const i = state.wheelTubSweeper;
      const r = calculateWheelTubSweeper(i);
      drawHeader(
        'REF 41: WHEEL-TUB & ARCH CLEARANCE SWEEPER',
        `${i.tireWidthMm}/${i.aspectRatioPct}R${i.rimDiaIn} · ${i.wheelWidthIn}J ET${i.wheelOffsetEtMm} · Max Lock ${i.maxSteerAngleDeg}° · Bump ${i.bumpTravelMm} mm`
      );
      body = [
        ['Tire Outer Diameter & Section', fmtLen(r.tireOuterDiaMm, unit, 1, 2), `Effective section ${fmtLen(r.effectiveSectionWidthMm, unit, 1, 2)}`],
        ['Swept Inner Max from Hub', fmtLen(r.sweptInnerMaxFromHubMm, unit, 1, 2), `Margin ${fmtLen(r.innerClearanceMarginMm, unit, 1, 2)} (Notch needed: ${fmtLen(r.innerNotchNeededMm, unit, 1, 2)})`],
        ['Swept Outer Max from Hub', fmtLen(r.sweptOuterMaxFromHubMm, unit, 1, 2), `Margin ${fmtLen(r.outerArchMarginMm, unit, 1, 2)} (Flare needed: ${fmtLen(r.archFlareNeededMm, unit, 1, 2)})`],
        ['Fabricated Mini-Tub Spec', `Radius ${fmtLen(r.requiredTubRadiusMm, unit, 0, 1)}`, `Wrapper strip blank ${fmtLen(r.requiredTubBlankArcLenMm, unit, 0, 1)} long`],
      ];
      warnings = r.warnings;
      notes = r.notes;
      break;
    }

    case 'hardline-flare-fittings': {
      const i = state.hardlineFlare;
      const r = calculateHardlineFlare(i);
      drawHeader(
        'REF 42: BRAKE & FUEL HARDLINE FLARE & FITTING CHART',
        `Tube ${i.tubeSizeId} · ${i.materialId} · ${i.flareType.toUpperCase()} (${r.seatConeAngleDeg}° Seat) · ${i.operatingPressureBar} bar`
      );
      head = [['Tube Size', 'AN', 'SAE 45° Double', 'DIN Bubble', 'AN / JIC 37°', 'Typical Use']];
      body = r.referenceMatrix.map((m) => [
        m.tubeSize,
        m.anDash,
        m.sae45Thread,
        m.dinBubbleThread,
        m.an37Thread,
        m.typicalUse,
      ]);
      warnings = r.warnings;
      notes = [
        `Selected Cut Length: ${fmtLen(r.recommendedCutLengthMm, unit, 1, 2)} · Min Bend Radius: ${fmtLen(r.minBendRadiusMm, unit, 1, 2)} · Safe Working Pressure: ${Math.round(r.safeWorkingPressureBar)} bar (Burst ${Math.round(r.burstPressureBar)} bar)`,
        ...r.notes,
      ];
      break;
    }

    case 'plasma-oxy-cutting': {
      const i = state.plasmaOxy;
      const r = calculatePlasmaOxyCutting(i);
      drawHeader(
        'REF 43: PLASMA / OXY-FUEL CUTTING & KERF CHART',
        `${i.process.toUpperCase()} · ${i.material.toUpperCase()} · ${i.thicknessMm} mm · ${r.recommendedAmpsOrTip}`
      );
      head = [['Thick (mm)', 'Amps / Tip', 'Kerf (mm)', 'CAD Offset', 'Speed (mm/min)', 'Pierce (s)', 'Gas / Air']];
      body = r.chartRows.map((c) => [
        c.thicknessMm.toFixed(1),
        c.ampsOrTip,
        c.kerfMm.toFixed(2),
        `${(c.kerfMm / 2).toFixed(2)} mm`,
        `${c.speedMmMin}`,
        `${c.pierceDelaySec.toFixed(2)} s`,
        c.pressureBar,
      ]);
      warnings = r.warnings;
      notes = [
        `Active Plate (${i.thicknessMm} mm): Kerf ${r.kerfWidthMm} mm (CAD Offset ${r.cadOffsetMm} mm) · Speed ${r.travelSpeedMmMin} mm/min (${r.travelSpeedIpm} IPM) · ${r.gasPressureSummary}`,
        ...r.notes,
      ];
      break;
    }
  }

  autoTable(doc, {
    startY: 28,
    margin: { left: margin, right: margin },
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 8.2 },
    bodyStyles: { fontSize: 8 },
    head,
    body,
  });

  let y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  if (warnings.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(180, 83, 9);
    doc.text('ENGINEERING ALERTS & CHECKS:', margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(120, 53, 15);
    for (const w of warnings) {
      const lines = doc.splitTextToSize(`• ${w}`, pageW - margin * 2);
      doc.text(lines, margin, y);
      y += lines.length * 4.2 + 1;
    }
    y += 2;
  }

  if (notes.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('WORKSHOP FABRICATION NOTES:', margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    for (const n of notes) {
      const lines = doc.splitTextToSize(`• ${n}`, pageW - margin * 2);
      doc.text(lines, margin, y);
      y += lines.length * 4.2 + 1;
    }
  }

  doc.save(`formmetal-${toolId}-shop-card.pdf`);
}
