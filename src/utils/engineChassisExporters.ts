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
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UnitSystem } from '../types/engineering';
import { fmtLen } from './engineeringRefMath';
import { fmtMass } from './raceRallyRefMath';
import {
  BellhousingAdapterInput,
  calculateBellhousingAdapter,
  calculateCamValveShim,
  calculateCompressionQuench,
  calculateInjectorFuelPump,
  calculatePulleyBeltDrive,
} from './engineSwapMath';
import {
  calculateCoiloverShockMount,
  calculateExhaustHelmholtz,
  calculateHingeSwingClearance,
  calculateSteeringColumnUJoint,
  EngineChassisToolId,
  EngineChassisToolsState,
} from './chassisHardwareMath';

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
// 1:1 2D DXF EXPORTER FOR BELLHOUSING ADAPTER PLATE (REF 48)
// ============================================================================

export function exportBellhousingAdapterDXF(input: BellhousingAdapterInput, unit: UnitSystem) {
  const res = calculateBellhousingAdapter(input);
  const doc = new CadDocument();
  if (doc.header) {
    doc.header.version = ACadVersion.AC1015;
    doc.header.insUnits = unit === 'in' ? UnitsType.Inches : UnitsType.Millimeters;
  }

  const sc = unit === 'in' ? 1 / 25.4 : 1;
  const s = (mm: number) => Number((mm * sc).toFixed(4));

  const outlineLayer = new Layer('PLATE_OUTLINE');
  outlineLayer.color = new Color(7);
  const engineLayer = new Layer('ENGINE_BOLT_HOLES');
  engineLayer.color = new Color(5);
  const gearboxLayer = new Layer('GEARBOX_BOLT_HOLES');
  gearboxLayer.color = new Color(1);
  const textLayer = new Layer('ANNOTATIONS');
  textLayer.color = new Color(3);

  doc.layers?.add(outlineLayer);
  doc.layers?.add(engineLayer);
  doc.layers?.add(gearboxLayer);
  doc.layers?.add(textLayer);

  const addCircle = (cxMm: number, cyMm: number, rMm: number, layer: Layer, segs = 48) => {
    const poly = new LwPolyline();
    poly.layer = layer;
    poly.isClosed = true;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      poly.vertices.push(
        new LwPolylineVertex(new XY(s(cxMm + Math.cos(a) * rMm), s(cyMm + Math.sin(a) * rMm)))
      );
    }
    doc.entities?.add(poly);
  };

  // Outer adapter plate & central crank register bore
  addCircle(0, 0, res.outerPlateRadiusMm, outlineLayer, 72);
  addCircle(
    0,
    0,
    Math.min(res.enginePattern.centerBoreMm, res.gearboxPattern.centerBoreMm) / 2,
    outlineLayer,
    48
  );

  // Centerline datum cross
  const hLine = new Line(
    new XYZ(s(-res.outerPlateRadiusMm - 15), 0, 0),
    new XYZ(s(res.outerPlateRadiusMm + 15), 0, 0)
  );
  hLine.layer = textLayer;
  const vLine = new Line(
    new XYZ(0, s(-res.outerPlateRadiusMm - 15), 0),
    new XYZ(0, s(res.outerPlateRadiusMm + 15), 0)
  );
  vLine.layer = textLayer;
  doc.entities?.add(hLine);
  doc.entities?.add(vLine);

  // Engine holes
  for (const b of res.enginePattern.bolts) {
    addCircle(b.xMm, b.yMm, b.diaMm / 2, engineLayer, 32);
  }
  // Rotated gearbox holes
  for (const b of res.rotatedGearboxBolts) {
    addCircle(b.xMm, b.yMm, b.diaMm / 2, gearboxLayer, 32);
  }

  const label = new TextEntity(
    `FORMMETAL BELLHOUSING ADAPTER: ${res.enginePattern.id.toUpperCase()} TO ${res.gearboxPattern.id.toUpperCase()} | ${input.plateThicknessMm}mm ${input.plateMaterial.toUpperCase()} | CLOCK ${input.gearboxClockDeg} DEG`
  );
  label.insertPoint = new XYZ(s(-res.outerPlateRadiusMm), s(-res.outerPlateRadiusMm - 24), 0);
  label.height = s(8);
  label.layer = textLayer;
  doc.entities?.add(label);

  const chunks: string[] = [];
  DxfWriter.writeToStream({ write(c: string) { chunks.push(c); } }, doc, false);
  triggerDownload(
    `formmetal-bellhousing-${res.enginePattern.id}-to-${res.gearboxPattern.id}.dxf`,
    chunks.join(''),
    'application/dxf;charset=utf-8'
  );
}

// ============================================================================
// CSV EXPORTER FOR REFS 44–52
// ============================================================================

export function exportEngineChassisCSV(
  toolId: EngineChassisToolId,
  state: EngineChassisToolsState,
  unit: UnitSystem
) {
  const filename = `formmetal-${toolId}.csv`;
  let rows: string[][] = [];

  switch (toolId) {
    case 'compression-quench': {
      const i = state.compressionQuench;
      const r = calculateCompressionQuench(i);
      rows = [
        ['Parameter', 'Value'],
        ['Preset', i.presetName],
        ['Total Displacement', `${Math.round(r.totalDisplacementCc)} cc (${r.totalDisplacementL.toFixed(2)} L)`],
        ['Static Compression Ratio', `${r.staticCr.toFixed(2)}:1`],
        ['Dynamic Compression Ratio', `${r.dynamicCr.toFixed(2)}:1 (IVC ${i.ivcAngleAbdcDeg} deg ABDC)`],
        ['Quench Clearance', `${fmtLen(r.quenchClearanceMm, unit, 2, 3)} (${r.quenchStatus})`],
        ['Total Clearance Volume', `${r.totalClearanceVolumeCc.toFixed(2)} cc`],
        ['Rod-to-Stroke Ratio', `${r.rodToStrokeRatio.toFixed(2)}:1`],
      ];
      break;
    }

    case 'injector-fuel-pump': {
      const i = state.injectorFuelPump;
      const r = calculateInjectorFuelPump(i);
      rows = [
        ['Parameter', 'Value'],
        ['Target Power & Fuel', `${i.targetFlywheelHp} HP (${i.fuelType.toUpperCase()} · ${i.induction})`],
        ['Required Flow per Injector', `${Math.ceil(r.requiredFlowPerInjectorCcMin)} cc/min (${r.requiredFlowPerInjectorLbHr.toFixed(1)} lb/hr)`],
        ['Selected Injector Effective Flow', `${Math.round(r.selectedInjectorEffectiveCcMin)} cc/min @ ${r.effectiveRailDiffPressureBar.toFixed(2)} bar diff`],
        ['Projected Duty Cycle', `${r.projectedDutyCyclePct.toFixed(1)}% (Max ~${Math.round(r.maxHpOnSelectedInjectors)} HP)`],
        ['Required Pump Flow', `${Math.round(r.requiredPumpFlowLph)} LPH @ ${r.peakFuelPressureBar.toFixed(1)} bar`],
        ['Estimated Selected Pump Output', `${Math.round(r.estimatedPumpFlowAtPeakPressureLph)} LPH (${r.pumpHeadroomPct.toFixed(0)}% headroom)`],
        ['Recommended Feed / Return AN', `${r.recommendedFeedAn} / ${r.recommendedReturnAn}`],
      ];
      break;
    }

    case 'pulley-belt-drive': {
      const i = state.pulleyBeltDrive;
      const r = calculatePulleyBeltDrive(i);
      rows = [
        ['Pulley', 'Diameter (mm)', 'Ratio to Crank', 'RPM @ Redline', 'Max Safe RPM', 'Wrap Angle (deg)'],
        ...r.pulleyResults.map((p) => [
          p.label,
          String(p.diaMm),
          p.ratioToCrank.toFixed(2),
          String(Math.round(p.rpmAtRedline)),
          String(p.maxSafeRpm),
          String(Math.round(p.wrapAngleDeg)),
        ]),
        [],
        ['Belt Pitch Length', fmtLen(r.nominalBeltLengthMm, unit, 0, 2), 'Order Code', r.recommendedOrderCode, 'Belt Speed', `${r.beltLinearSpeedMs.toFixed(1)} m/s`],
      ];
      break;
    }

    case 'cam-valve-shim': {
      const i = state.camValveShim;
      const r = calculateCamValveShim(i);
      rows = [
        ['Valve', 'Current Shim (mm)', 'Measured Lash (mm)', 'Target Lash (mm)', 'Recommended Shim (mm)', 'Resulting Lash (mm)', 'Status'],
        ...r.shimResults.map((s) => [
          s.valveLabel,
          s.currentShimMm.toFixed(3),
          s.measuredClearanceMm.toFixed(3),
          s.targetClearanceMm.toFixed(3),
          s.recommendedShimMm.toFixed(3),
          s.resultingClearanceMm.toFixed(3),
          s.status,
        ]),
        [],
        ['IVO / IVC', `${r.ivoBtdcDeg.toFixed(1)} BTDC / ${r.ivcAbdcDeg.toFixed(1)} ABDC`, 'EVO / EVC', `${r.evoBbdcDeg.toFixed(1)} BBDC / ${r.evcAtdcDeg.toFixed(1)} ATDC`, 'Overlap', `${r.overlap050Deg.toFixed(1)} deg`, ''],
      ];
      break;
    }

    case 'bellhousing-adapter': {
      const i = state.bellhousingAdapter;
      const r = calculateBellhousingAdapter(i);
      rows = [
        ['Pattern', 'Hole', 'X (mm)', 'Y (mm)', 'Dia (mm)', 'Type'],
        ...r.enginePattern.bolts.map((b) => ['Engine', b.label, b.xMm.toFixed(2), b.yMm.toFixed(2), b.diaMm.toFixed(1), b.isDowel ? 'Dowel' : 'Bolt']),
        ...r.rotatedGearboxBolts.map((b) => ['Gearbox', b.label, b.xMm.toFixed(2), b.yMm.toFixed(2), b.diaMm.toFixed(1), b.isDowel ? 'Dowel' : 'Bolt']),
        [],
        ['Flywheel Spacer', fmtLen(r.requiredFlywheelSpacerMm, unit, 1, 2), 'Pilot Extension', fmtLen(r.spigotExtensionNeededMm, unit, 1, 2), 'Plate Mass', fmtMass(r.plateMassKg, unit, 1)],
      ];
      break;
    }

    case 'coilover-shock-mount': {
      const i = state.coiloverShockMount;
      const r = calculateCoiloverShockMount(i);
      rows = [
        ['Metric', 'Value'],
        ['Target Ride Eye-to-Eye', fmtLen(r.targetRideEyeToEyeMm, unit, 1, 2)],
        ['Full Bump Eye-to-Eye', fmtLen(r.fullBumpEyeToEyeMm, unit, 1, 2)],
        ['Full Droop Eye-to-Eye', fmtLen(r.fullDroopEyeToEyeMm, unit, 1, 2)],
        ['Bump / Droop Split', `${r.bumpStrokePct.toFixed(0)}% / ${r.droopStrokePct.toFixed(0)}%`],
        ['Bump-Stop Clearance Margin', fmtLen(r.bumpClearanceMarginMm, unit, 1, 2)],
        ['Coil Bind Margin', fmtLen(r.coilBindMarginMm, unit, 1, 2)],
        ['Effective Wheel Rate', `${r.effectiveWheelRateNmm.toFixed(1)} N/mm`],
      ];
      break;
    }

    case 'exhaust-helmholtz-silencer': {
      const i = state.exhaustHelmholtz;
      const r = calculateExhaustHelmholtz(i);
      rows = [
        ['Metric', 'Value'],
        ['Target Drone RPM & Freq', `${i.droneRpm} RPM (${r.firingFrequencyHz.toFixed(1)} Hz)`],
        ['Quarter-Wave J-Pipe Centerline', fmtLen(r.endCorrectedJPipeMm, unit, 0, 1)],
        ['Recommended J-Pipe ID', fmtLen(r.recommendedJPipeIdMm, unit, 1, 2)],
        ['Silencer Packing Volume', `${r.packingVolumeL.toFixed(2)} L`],
        ['Recommended Acoustic Wool Weight', `${Math.round(r.packingWeightGrams)} g`],
        ['Estimated Attenuation', `-${r.estimatedDbDrop.toFixed(1)} dB`],
      ];
      break;
    }

    case 'steering-column-ujoint': {
      const i = state.steeringColumnUJoint;
      const r = calculateSteeringColumnUJoint(i);
      rows = [
        ['Metric', 'Value'],
        ['Configuration', i.jointConfig],
        ['Joint 1 Angle', `${r.joint1AngleDeg.toFixed(1)} deg`],
        ['Joint 2 Angle', `${r.joint2AngleDeg.toFixed(1)} deg`],
        ['Joint 3 Angle', `${r.joint3AngleDeg.toFixed(1)} deg`],
        ['Upper Shaft Cut Length', fmtLen(r.upperShaftCutLenMm, unit, 1, 2)],
        ['Lower Shaft Cut Length', i.jointConfig === '3-joint-heim-support' ? fmtLen(r.lowerShaftCutLenMm, unit, 1, 2) : 'N/A'],
        ['Steering Feel Rating', r.steeringFeelRating],
      ];
      break;
    }

    case 'hinge-swing-clearance': {
      const i = state.hingeSwingClearance;
      const r = calculateHingeSwingClearance(i);
      rows = [
        ['Open Angle (deg)', 'Leading Edge X (mm)', 'Leading Edge Y (mm)', 'Fender Clearance (mm)'],
        ...r.samples.map((s) => [
          String(s.angleDeg),
          s.leadingEdgeXMm.toFixed(2),
          s.leadingEdgeYMm.toFixed(2),
          s.clearanceToFenderMm.toFixed(2),
        ]),
      ];
      break;
    }
  }

  const csv = rows
    .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  triggerDownload(filename, csv, 'text/csv;charset=utf-8');
}

// ============================================================================
// SHOP CARD PDF EXPORTER FOR REFS 44–52
// ============================================================================

export function exportEngineChassisShopCardPDF(
  toolId: EngineChassisToolId,
  state: EngineChassisToolsState,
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
    case 'compression-quench': {
      const i = state.compressionQuench;
      const r = calculateCompressionQuench(i);
      drawHeader(
        'REF 44: COMPRESSION RATIO & QUENCH BUILD SHEET',
        `${i.presetName} · ${i.cylinders}-Cyl · ${Math.round(r.totalDisplacementCc)} cc`
      );
      body = [
        ['Static / Dynamic Compression Ratio', `${r.staticCr.toFixed(2)}:1 / ${r.dynamicCr.toFixed(2)}:1`, `IVC ${i.ivcAngleAbdcDeg}° ABDC · Boost ${i.boostBar.toFixed(2)} bar`],
        ['Quench / Squish Clearance', fmtLen(r.quenchClearanceMm, unit, 2, 3), `${r.quenchStatus} (Gasket ${i.gasketThicknessMm} + Deck ${i.deckClearanceMm} mm)`],
        ['Clearance Volume Breakdown', `${r.totalClearanceVolumeCc.toFixed(2)} cc total`, `Head ${i.headChamberCc} + Piston ${i.pistonDomeOrDishCc} + Gasket ${r.gasketVolumeCc.toFixed(1)} cc`],
        ['Rod-to-Stroke Ratio', `${r.rodToStrokeRatio.toFixed(2)}:1`, `Bore ${i.boreMm} × Stroke ${i.strokeMm} mm`],
      ];
      warnings = r.warnings;
      notes = r.notes;
      break;
    }

    case 'injector-fuel-pump': {
      const i = state.injectorFuelPump;
      const r = calculateInjectorFuelPump(i);
      drawHeader(
        'REF 45: FUEL INJECTOR & PUMP SIZING SPEC',
        `${i.targetFlywheelHp} HP · ${i.cylinders}-Cyl · ${i.fuelType.toUpperCase()} · ${i.induction.toUpperCase()}`
      );
      body = [
        ['Required Injector Flow', `${Math.ceil(r.requiredFlowPerInjectorCcMin)} cc/min (${r.requiredFlowPerInjectorLbHr.toFixed(1)} lb/hr)`, `Target ≤ ${i.maxDutyCyclePct}% DC · BSFC ${r.bsfcLbHpHr.toFixed(2)}`],
        ['Selected Injector Duty Cycle', `${r.projectedDutyCyclePct.toFixed(1)}%`, `${i.selectedInjectorCcMin} cc/min @ ${r.effectiveRailDiffPressureBar.toFixed(1)} bar ΔP (Max ~${Math.round(r.maxHpOnSelectedInjectors)} HP)`],
        ['Fuel Pump Sizing', `${Math.round(r.requiredPumpFlowLph)} LPH req`, `Selected est ${Math.round(r.estimatedPumpFlowAtPeakPressureLph)} LPH @ ${r.peakFuelPressureBar.toFixed(1)} bar`],
        ['Recommended Plumbing', `Feed ${r.recommendedFeedAn} / Return ${r.recommendedReturnAn}`, i.regulatorType === 'rising-rate-1to1' ? '1:1 Boost-Referenced FPR' : 'Fixed Returnless'],
      ];
      warnings = r.warnings;
      notes = r.notes;
      break;
    }

    case 'pulley-belt-drive': {
      const i = state.pulleyBeltDrive;
      const r = calculatePulleyBeltDrive(i);
      drawHeader(
        'REF 46: PULLEY RATIO & BELT LENGTH SHEET',
        `${i.presetName} · Redline ${i.engineRedlineRpm} RPM · ${r.recommendedOrderCode}`
      );
      head = [['Pulley', 'Diameter', 'Ratio', 'RPM @ Redline', 'Max RPM', 'Wrap']];
      body = r.pulleyResults.map((p) => [
        p.label,
        `${p.diaMm} mm`,
        `${p.ratioToCrank.toFixed(2)}:1`,
        `${Math.round(p.rpmAtRedline)}`,
        `${p.maxSafeRpm}`,
        `${Math.round(p.wrapAngleDeg)}°`,
      ]);
      warnings = r.warnings;
      notes = [`Belt Pitch Length: ${fmtLen(r.nominalBeltLengthMm, unit, 0, 2)} (${r.recommendedOrderCode})`, ...r.notes];
      break;
    }

    case 'cam-valve-shim': {
      const i = state.camValveShim;
      const r = calculateCamValveShim(i);
      drawHeader(
        'REF 47: CAM DEGREEING & VALVE SHIM SWAP SHEET',
        `${i.presetName} · LSA ${i.lsaDeg}° · ICL ${i.intakeCenterlineAtdcDeg}° · Overlap ${r.overlap050Deg.toFixed(1)}°`
      );
      head = [['Valve', 'Current Shim', 'Measured', 'Target', 'Fit Shim', 'New Lash', 'Status']];
      body = r.shimResults.map((s) => [
        s.valveLabel,
        `${s.currentShimMm.toFixed(3)} mm`,
        `${s.measuredClearanceMm.toFixed(2)} mm`,
        `${s.targetClearanceMm.toFixed(2)} mm`,
        `${s.recommendedShimMm.toFixed(3)} mm`,
        `${s.resultingClearanceMm.toFixed(2)} mm`,
        s.status,
      ]);
      warnings = r.warnings;
      notes = r.notes;
      break;
    }

    case 'bellhousing-adapter': {
      const i = state.bellhousingAdapter;
      const r = calculateBellhousingAdapter(i);
      drawHeader(
        'REF 48: BELLHOUSING ADAPTER & SPACER SPEC',
        `${r.enginePattern.name} → ${r.gearboxPattern.name} · ${i.plateThicknessMm} mm ${i.plateMaterial}`
      );
      body = [
        ['Adapter Plate Outer Dia & Mass', `Ø${Math.round(r.outerPlateRadiusMm * 2)} mm / ${fmtMass(r.plateMassKg, unit, 1)}`, `Clock angle ${i.gearboxClockDeg}° · Min thread engage ${r.minThreadEngagementMm} mm`],
        ['Required Flywheel Spacer', fmtLen(r.requiredFlywheelSpacerMm, unit, 1, 2), `Spigot pilot extension needed: ${fmtLen(r.spigotExtensionNeededMm, unit, 1, 2)}`],
        ['Bolt Interference Audit', `${r.interferenceCount} conflict(s)`, `Closest pair: ${r.closestBoltPairs[0]?.engineHole}/${r.closestBoltPairs[0]?.gearboxHole} (${r.closestBoltPairs[0]?.edgeWallMm.toFixed(1)} mm wall)`],
      ];
      warnings = r.warnings;
      notes = r.notes;
      break;
    }

    case 'coilover-shock-mount': {
      const i = state.coiloverShockMount;
      const r = calculateCoiloverShockMount(i);
      drawHeader(
        'REF 49: COILOVER MOUNT & BUMP-STOP TRAVEL SPEC',
        `${i.presetName} · Eff MR ${r.effectiveMotionRatio.toFixed(2)} · Angle ${i.shockAngleFromVertDeg}°`
      );
      body = [
        ['Weld Tabs at Ride Eye-to-Eye', fmtLen(r.targetRideEyeToEyeMm, unit, 1, 2), `Split ${r.bumpStrokePct.toFixed(0)}% bump / ${r.droopStrokePct.toFixed(0)}% droop`],
        ['Full Bump / Full Droop Lengths', `${fmtLen(r.fullBumpEyeToEyeMm, unit, 1, 2)} / ${fmtLen(r.fullDroopEyeToEyeMm, unit, 1, 2)}`, `Bump margin ${r.bumpClearanceMarginMm.toFixed(1)} mm above compressed stop`],
        ['Spring & Coil-Bind Check', `Margin +${r.coilBindMarginMm.toFixed(1)} mm`, `Solid height ${r.springSolidHeightMm.toFixed(1)} mm · Wheel rate ${r.effectiveWheelRateNmm.toFixed(1)} N/mm`],
      ];
      warnings = r.warnings;
      notes = r.notes;
      break;
    }

    case 'exhaust-helmholtz-silencer': {
      const i = state.exhaustHelmholtz;
      const r = calculateExhaustHelmholtz(i);
      drawHeader(
        'REF 50: HELMHOLTZ J-PIPE & SILENCER SPEC',
        `${i.presetName} · Drone ${i.droneRpm} RPM (${r.firingFrequencyHz.toFixed(1)} Hz)`
      );
      body = [
        ['Quarter-Wave J-Pipe Centerline', fmtLen(r.endCorrectedJPipeMm, unit, 0, 1), `Recommended branch ID ${fmtLen(r.recommendedJPipeIdMm, unit, 1, 2)} (gas ${i.exhaustGasTempC}°C)`],
        ['Silencer Shell & Packing Volume', `${r.packingVolumeL.toFixed(2)} L`, `${i.silencerBodyLengthMm} × ${i.silencerShellWidthMm} × ${i.silencerShellHeightMm} mm shell`],
        ['Acoustic Wool Weight & Drop', `${Math.round(r.packingWeightGrams)} g`, `Estimated −${r.estimatedDbDrop.toFixed(0)} dB (${i.packingType})`],
      ];
      warnings = r.warnings;
      notes = r.notes;
      break;
    }

    case 'steering-column-ujoint': {
      const i = state.steeringColumnUJoint;
      const r = calculateSteeringColumnUJoint(i);
      drawHeader(
        'REF 51: STEERING COLUMN U-JOINT PHASING & CUT SHEET',
        `${i.presetName} · Max Joint ${r.maxJointAngleDeg.toFixed(1)}° (${r.steeringFeelRating})`
      );
      body = [
        ['Working Angles (J1 / J2 / J3)', `${r.joint1AngleDeg.toFixed(1)}° / ${r.joint2AngleDeg.toFixed(1)}° / ${r.joint3AngleDeg.toFixed(1)}°`, 'Keep every single U-joint ≤ 30° for smooth feel'],
        ['Upper Intermediate Shaft Cut', fmtLen(r.upperShaftCutLenMm, unit, 1, 2), `Center-to-center ${fmtLen(r.upperShaftC2CMm, unit, 1, 2)}`],
        ['Lower Intermediate Shaft Cut', i.jointConfig === '3-joint-heim-support' ? fmtLen(r.lowerShaftCutLenMm, unit, 1, 2) : 'N/A', i.jointConfig === '3-joint-heim-support' ? `Center-to-center ${fmtLen(r.lowerShaftC2CMm, unit, 1, 2)}` : '2-joint direct'],
      ];
      warnings = r.warnings;
      notes = [r.phasingClockAdvice, ...r.notes];
      break;
    }

    case 'hinge-swing-clearance': {
      const i = state.hingeSwingClearance;
      const r = calculateHingeSwingClearance(i);
      drawHeader(
        'REF 52: DOOR / BONNET HINGE SWING CLEARANCE SHEET',
        `${i.presetName} · Open 0–${i.maxOpenAngleDeg}° · Shut Gap ${i.staticShutGapMm} mm`
      );
      body = [
        ['Minimum Swing Clearance', fmtLen(r.minClearanceMm, unit, 1, 2), `${r.collisionDetected ? 'COLLISION DETECTED' : 'CLEAR'} (worst at ${r.worstAngleDeg}° open)`],
        ['Peak Leading-Edge Nose-Dive', fmtLen(r.maxNoseDiveForwardMm, unit, 1, 2), `Pivot inward ${i.pivotInwardDepthMm} mm, rearward ${i.pivotRearwardOffsetMm} mm`],
        ['Recommended Min Shut Gap', `≥ ${fmtLen(r.recommendedMinShutGapMm, unit, 1, 2)}`, `Or shift hinge pivot forward to ≤ ${r.recommendedPivotRearwardMaxMm} mm`],
      ];
      warnings = r.warnings;
      notes = r.notes;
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
    doc.text('ENGINEERING ALERTS:', margin, y);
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
    doc.text('WORKSHOP NOTES:', margin, y);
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
