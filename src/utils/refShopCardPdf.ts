import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UnitSystem } from '../types/engineering';
import {
  calculateLimitsFits,
  calculateMillingTurning,
  calculatePcdAndTapers,
  calculateThreadData,
  EngineeringRefState,
  fmtLen,
  fmtTolUm,
  PREFERRED_ISO_FITS,
  STANDARD_MACHINE_TAPERS,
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
  FIA_CAGE_TUBE_RULES,
  fmtMass,
  fmtSpeed,
  fmtSpringRate,
  RaceRallyRefState,
  RaceRallyRefToolId,
  ROSE_JOINT_TABLE,
} from './raceRallyRefMath';
import {
  calculateAeroBalance,
  calculateConeTransition,
  calculateShaftsAndSplines,
  calculateWheelOffsetAndScrub,
  ExtendedRaceRallyState,
  ExtendedRaceRallyToolId,
  MOTORSPORT_SPLINES,
} from './raceRallyExtendedMath';
import {
  calculateBrakeBellsAndBrackets,
  calculateBrakeThermal,
  calculateCornerNotches,
  calculateDamperDyno,
  calculateDrySumpTank,
  calculateFloatingBobbinSpecs,
  calculatePieCutsAndMerges,
  calculateRadialCaliperAdapter,
  calculateSurgeTanks,
  Extended2State,
  Extended2ToolId,
} from './raceRallyExtendedMath2';

interface ShopCardKpi {
  label: string;
  value: string;
  sub?: string;
}

interface ShopCardTable {
  title?: string;
  head: string[];
  body: string[][];
}

interface ShopCardDocSpec {
  filename: string;
  category: string;
  heading: string;
  unit: UnitSystem;
  kpis: ShopCardKpi[];
  notes?: string[];
  tables?: ShopCardTable[];
}

export function renderShopCardPDF(spec: ShopCardDocSpec) {
  const isImp = spec.unit === 'in';
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: isImp ? 'letter' : 'a4',
  });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 12;
  const contentW = pageW - marginX * 2;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 16, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`FORMMETAL — ${spec.category.toUpperCase()}`, marginX, 7.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(148, 163, 184);
  doc.text(spec.heading, marginX, 12.6);
  doc.text(isImp ? 'IMPERIAL (in / lb)' : 'METRIC (mm / kg)', pageW - marginX, 7.2, {
    align: 'right',
  });

  let cursorY = 22;

  // 2-column KPI Cards
  if (spec.kpis.length > 0) {
    const colGap = 4;
    const cardW = (contentW - colGap) / 2;
    const cardH = 19;
    spec.kpis.forEach((kpi, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = marginX + col * (cardW + colGap);
      const y = cursorY + row * (cardH + 3.5);

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.roundedRect(x, y, cardW, cardH, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(100, 116, 139);
      doc.text(kpi.label.toUpperCase(), x + 3.2, y + 5.2);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(15, 23, 42);
      doc.text(kpi.value, x + 3.2, y + 11.4, { maxWidth: cardW - 6 });

      if (kpi.sub) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.3);
        doc.setTextColor(71, 85, 105);
        doc.text(kpi.sub, x + 3.2, y + 16.2, { maxWidth: cardW - 6 });
      }
    });
    const rows = Math.ceil(spec.kpis.length / 2);
    cursorY += rows * (cardH + 3.5) + 2;
  }

  // Workshop Notes box
  if (spec.notes && spec.notes.length > 0) {
    const wrappedLines: string[] = [];
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    for (const n of spec.notes) {
      const split = doc.splitTextToSize(`• ${n}`, contentW - 8) as string[];
      wrappedLines.push(...split);
    }
    const boxH = Math.max(10, wrappedLines.length * 4 + 6);
    if (cursorY + boxH > pageH - 16) {
      doc.addPage();
      cursorY = 16;
    }
    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(191, 219, 254);
    doc.setLineWidth(0.25);
    doc.roundedRect(marginX, cursorY, contentW, boxH, 1.5, 1.5, 'FD');
    doc.setTextColor(30, 58, 138);
    wrappedLines.forEach((line, i) => {
      doc.text(line, marginX + 4, cursorY + 5.5 + i * 4);
    });
    cursorY += boxH + 4.5;
  }

  // Data Tables
  if (spec.tables && spec.tables.length > 0) {
    for (const tbl of spec.tables) {
      if (cursorY > pageH - 32) {
        doc.addPage();
        cursorY = 16;
      }
      if (tbl.title) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(15, 23, 42);
        doc.text(tbl.title, marginX, cursorY + 3);
        cursorY += 5.5;
      }
      autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX },
        head: [tbl.head],
        body: tbl.body,
        styles: { fontSize: 7.6, cellPadding: 2.1, textColor: [15, 23, 42] },
        headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
      });
      const lastY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
      cursorY = (lastY ?? cursorY + 25) + 6;
    }
  }

  // Page footer on all pages
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(
      'FormMetal Workshop Reference Card — Verify critical tolerances & safety specs before machining.',
      marginX,
      pageH - 7
    );
    doc.text(`Page ${p} / ${pageCount}`, pageW - marginX, pageH - 7, { align: 'right' });
  }

  doc.save(spec.filename);
}

// ============================================================================
// 1. HANDBOOK REFERENCES (REFS 01–04)
// ============================================================================

export function exportRefShopCardPDF(state: EngineeringRefState, unit: UnitSystem) {
  if (state.activeTool === 'limits-fits') {
    const r = calculateLimitsFits(state.limits);
    renderShopCardPDF({
      filename: `formmetal-limits-fits-${state.limits.nominalMm}mm.pdf`,
      category: 'ISO / ANSI Limits & Fits',
      heading: `Nominal Ø${fmtLen(r.nominalMm, unit, 3, 4)} · ${state.limits.holeZone}/${state.limits.shaftZone} (${r.fitClass})`,
      unit,
      kpis: [
        {
          label: `Hole (${state.limits.holeZone})`,
          value: `${fmtLen(r.holeMinMm, unit, 3, 4)} – ${fmtLen(r.holeMaxMm, unit, 3, 4)}`,
          sub: `${fmtTolUm(r.holeLowerUm, unit)} / ${fmtTolUm(r.holeUpperUm, unit)}`,
        },
        {
          label: `Shaft (${state.limits.shaftZone})`,
          value: `${fmtLen(r.shaftMinMm, unit, 3, 4)} – ${fmtLen(r.shaftMaxMm, unit, 3, 4)}`,
          sub: `${fmtTolUm(r.shaftLowerUm, unit)} / ${fmtTolUm(r.shaftUpperUm, unit)}`,
        },
        {
          label: `Fit Class: ${r.fitClass}`,
          value: `${fmtTolUm(r.minClearanceUm, unit)} to ${fmtTolUm(r.maxClearanceUm, unit)}`,
          sub: 'Min / Max Clearance (+ clearance, - interference)',
        },
        {
          label: 'Thermal Shrink / Press Fit',
          value:
            r.maxInterferenceUm > 0
              ? `Heat ${Math.round(r.requiredHeatTempC)}°C · ${r.estPressForceKN.toFixed(1)} kN`
              : 'Clearance / Slip Fit',
          sub: r.maxInterferenceUm > 0 ? 'Estimated housing heat & hydraulic press load' : 'Hand or slip assembly',
        },
      ],
      tables: [
        {
          title: `Preferred ISO 286 Fits at Ø${fmtLen(r.nominalMm, unit, 2, 4)}`,
          head: ['ISO', 'ANSI', 'Category', 'Hole Limits', 'Shaft Limits', 'Clearance / Interf.'],
          body: PREFERRED_ISO_FITS.map((f) => {
            const fr = calculateLimitsFits({
              ...state.limits,
              holeZone: f.holeZone,
              shaftZone: f.shaftZone,
            });
            return [
              f.isoCode,
              f.ansiEquiv,
              f.category,
              `${fmtLen(fr.holeMinMm, unit, 3, 4)} – ${fmtLen(fr.holeMaxMm, unit, 3, 4)}`,
              `${fmtLen(fr.shaftMinMm, unit, 3, 4)} – ${fmtLen(fr.shaftMaxMm, unit, 3, 4)}`,
              `${fmtTolUm(fr.minClearanceUm, unit)} to ${fmtTolUm(fr.maxClearanceUm, unit)}`,
            ];
          }),
        },
      ],
    });
    return;
  }

  if (state.activeTool === 'threads-3wire') {
    const r = calculateThreadData(state.threads);
    renderShopCardPDF({
      filename: `formmetal-thread-${r.spec.id}.pdf`,
      category: 'Thread Data & 3-Wire Measurement',
      heading: `${r.spec.designation} · ${state.threads.engagementPct}% Thread Engagement`,
      unit,
      kpis: [
        {
          label: `Cut Tap Drill (${state.threads.engagementPct}%)`,
          value: fmtLen(r.cutTapDrillMm, unit, 2, 4),
          sub: `Metric: ${r.nearestMetricDrill} · Imp: ${r.nearestImperialDrill}`,
        },
        {
          label: 'Pitch Diameter (6g / 2A)',
          value: `${fmtLen(r.pitchDiaMinMm, unit, 3, 4)} – ${fmtLen(r.pitchDiaMaxMm, unit, 3, 4)}`,
          sub: `Form Tap Drill: ${fmtLen(r.formTapDrillMm, unit, 2, 4)}`,
        },
        {
          label: '3-Wire Over Wires (M)',
          value: `${fmtLen(r.mOverWiresMinMm, unit, 3, 4)} – ${fmtLen(r.mOverWiresMaxMm, unit, 3, 4)}`,
          sub: `Wire G = ${fmtLen(r.activeWireMm, unit, 3, 4)} (Best: ${fmtLen(r.bestWireMm, unit, 3, 4)})`,
        },
        {
          label: 'Clearance & SHCS Counterbore',
          value: `Close ${fmtLen(r.clearanceCloseMm, unit, 2, 3)} / Norm ${fmtLen(r.clearanceNormalMm, unit, 2, 3)}`,
          sub: `C'bore Ø${fmtLen(r.cboreDiaMm, unit, 1, 3)} × ${fmtLen(r.cboreDepthMm, unit, 1, 3)}`,
        },
      ],
      notes: [
        `Major Dia: ${fmtLen(r.majorMm, unit, 3, 4)} · Pitch: ${r.pitchMm.toFixed(3)} mm (${r.tpi.toFixed(2)} TPI) · Internal Minor Dia: ${fmtLen(r.minorDiaInternalMm, unit, 3, 4)}`,
      ],
    });
    return;
  }

  if (state.activeTool === 'pcd-tapers') {
    const r = calculatePcdAndTapers(state.pcd);
    const scale = unit === 'in' ? 1 / 25.4 : 1;
    const dec = unit === 'in' ? 4 : 3;
    renderShopCardPDF({
      filename: `formmetal-pcd-${r.holes.length}x-${Math.round(state.pcd.pcdMm)}mm-card.pdf`,
      category: 'Bolt Circle DRO & Sine/Taper Setup',
      heading: `${r.holes.length}× Holes on PCD Ø${fmtLen(state.pcd.pcdMm, unit, 2, 3)}`,
      unit,
      kpis: [
        {
          label: 'Adjacent Chord Check',
          value: fmtLen(r.chordMm, unit, 3, 4),
          sub: `Step ${r.stepAngleDeg.toFixed(2)}° · Web ${fmtLen(r.edgeLigamentMm, unit, 2, 3)}`,
        },
        {
          label: `Sine Bar Stack (${fmtLen(state.pcd.sineBarLengthMm, unit, 1, 2)})`,
          value: `H = ${fmtLen(r.sineStackHeightMm, unit, 3, 4)}`,
          sub: `Target Angle: ${state.pcd.sineAngleDeg}°`,
        },
        {
          label: 'Custom Taper Compound',
          value: `Half-Angle ${r.taperHalfAngleDeg.toFixed(3)}°`,
          sub: `Ratio 1:${r.taperRatio1ToX.toFixed(2)} · ${r.taperPerFootIn.toFixed(3)} TPF`,
        },
        {
          label: 'Tailstock Setover',
          value: fmtLen(r.tailstockSetoverMm, unit, 3, 4),
          sub: `Full Part L = ${fmtLen(state.pcd.partTotalLengthMm, unit, 1, 2)}`,
        },
      ],
      tables: [
        {
          title: `DRO Bolt Circle Coordinates (${unit})`,
          head: ['Hole #', 'Angle (°)', `X (${unit})`, `Y (${unit})`],
          body: r.holes.map((h) => [
            `#${h.index}`,
            `${h.angleDeg.toFixed(2)}°`,
            (h.xMm * scale).toFixed(dec),
            (h.yMm * scale).toFixed(dec),
          ]),
        },
        {
          title: 'Standard Machine Tapers Reference',
          head: ['Taper', 'Big End', 'Small End', 'Ratio', 'Half-Angle'],
          body: STANDARD_MACHINE_TAPERS.slice(0, 10).map((t) => [
            t.designation,
            fmtLen(t.bigDiaMm, unit, 3, 4),
            fmtLen(t.smallDiaMm, unit, 3, 4),
            t.ratioLabel,
            `${t.halfAngleDeg.toFixed(3)}°`,
          ]),
        },
      ],
    });
    return;
  }

  const r = calculateMillingTurning(state.machining);
  renderShopCardPDF({
    filename: `formmetal-machining-${state.machining.mode}.pdf`,
    category: 'Milling & Turning Feeds, Speeds & Power',
    heading: `${state.machining.mode.toUpperCase()} — ${r.material.name}`,
    unit,
    kpis: [
      {
        label: 'Spindle Speed',
        value: `${r.actualRpm} RPM`,
        sub: `Vc ${r.recommendedVcMMin} m/min (${r.recommendedSfm} SFM)`,
      },
      {
        label: 'Feed Rate',
        value: `${r.feedRateMmMin.toFixed(0)} mm/min (${r.feedRateIpm.toFixed(1)} IPM)`,
        sub:
          state.machining.mode === 'milling'
            ? `RCTF ${r.rctfMultiplier.toFixed(2)}× · fz ${r.adjustedChipLoadMm.toFixed(3)} mm`
            : `Theo Ra ${r.theoreticalRaUm.toFixed(2)} µm (${r.theoreticalRaUin.toFixed(0)} µin)`,
      },
      {
        label: 'Material Removal Rate (MRR)',
        value: `${r.mrrCm3Min.toFixed(1)} cm³/min (${r.mrrIn3Min.toFixed(2)} in³/min)`,
        sub: `Tangential Cutting Force: ${Math.round(r.tangentialForceN)} N`,
      },
      {
        label: 'Spindle Power & Torque',
        value: `${r.requiredPowerKw.toFixed(2)} kW (${r.requiredPowerHp.toFixed(2)} HP)`,
        sub: `${r.powerLoadPct.toFixed(0)}% Load · ${r.requiredTorqueNm.toFixed(1)} Nm`,
      },
    ],
    notes: [`Coolant & Tooling Tip: ${r.material.coolantNote}`],
  });
}

// ============================================================================
// 2. RACE & RALLY SOURCE BOOK (REFS 05–12)
// ============================================================================

export function exportRaceRallyShopCardPDF(
  activeTool: RaceRallyRefToolId,
  rr: RaceRallyRefState,
  unit: UnitSystem
) {
  if (activeTool === 'gearbox-ratios') {
    const r = calculateGearbox(rr.gearbox);
    renderShopCardPDF({
      filename: `formmetal-gearbox-ratios.pdf`,
      category: 'Gearbox Speed-in-Gear & Torque',
      heading: `Final Drive ${rr.gearbox.finalDrive}:1 · Redline ${rr.gearbox.redlineRpm} RPM · Vmax ${fmtSpeed(r.topSpeedKmh, unit, 1)}`,
      unit,
      kpis: [
        { label: 'Top Speed (Vmax)', value: fmtSpeed(r.topSpeedKmh, unit, 1), sub: `At ${rr.gearbox.redlineRpm} RPM` },
        { label: 'Final Drive Ratio', value: `${rr.gearbox.finalDrive}:1`, sub: `Rolling Dia: ${Math.round(r.tireDiaMm)} mm` },
      ],
      tables: [
        {
          title: 'Gear Speed & Shift Drop Table',
          head: ['Gear', 'Ratio', 'Overall', 'Speed @ Shift', 'Speed @ Redline', 'RPM After Shift', 'Wheel Torque'],
          body: r.rows.map((row) => [
            `G${row.gear}`,
            `${row.ratio.toFixed(3)}:1`,
            `${row.overallRatio.toFixed(2)}:1`,
            fmtSpeed(row.speedAtShiftKmh, unit, 1),
            fmtSpeed(row.speedAtRedlineKmh, unit, 1),
            row.rpmAfterUpshift ? String(row.rpmAfterUpshift) : 'Top',
            `${Math.round(row.wheelTorqueNm)} Nm`,
          ]),
        },
      ],
    });
    return;
  }

  if (activeTool === 'brake-bias') {
    const r = calculateBrakeBias(rr.brakes);
    renderShopCardPDF({
      filename: `formmetal-brake-bias-setup.pdf`,
      category: 'Brake Bias & Pedal Box Calculator',
      heading: `Actual Front Bias ${r.actualFrontBiasPct.toFixed(1)}% · ${r.lockupOrder}`,
      unit,
      kpis: [
        {
          label: 'Master Cylinders (F / R)',
          value: `${rr.brakes.frontMcDiaIn}" / ${rr.brakes.rearMcDiaIn}"`,
          sub: `Pedal Ratio ${rr.brakes.pedalRatio}:1 · Balance Bar ${rr.brakes.balanceBarFrontPct}% F`,
        },
        {
          label: 'Pedal Effort @ 1.0g',
          value: `${Math.round(r.pedalForceFor1G_N)} N (${Math.round(r.pedalForceFor1G_N * 0.2248)} lbf)`,
          sub: `Line Pressure F/R: ${Math.round(r.frontLineBar)} / ${Math.round(r.rearLineBar)} bar`,
        },
        {
          label: `Actual vs Ideal @ ${rr.brakes.targetDecelG}g`,
          value: `${r.actualFrontBiasPct.toFixed(1)}% vs ${r.idealFrontBiasAtTargetG.toFixed(1)}% F`,
          sub: r.lockupOrder,
        },
        {
          label: 'Discs & Calipers (F / R)',
          value: `Ø${rr.brakes.frontDiscDiaMm} mm / Ø${rr.brakes.rearDiscDiaMm} mm`,
          sub: `${rr.brakes.frontPistonsPerSide * 2}-pot Ø${rr.brakes.frontPistonDiaMm}mm / ${rr.brakes.rearPistonsPerSide * 2}-pot Ø${rr.brakes.rearPistonDiaMm}mm`,
        },
      ],
      tables: [
        {
          title: 'Dynamic Weight Transfer & Ideal Bias Curve',
          head: ['Decel (g)', 'Ideal Front %', 'Actual Front %', 'Front Dyn Load (kg)', 'Rear Dyn Load (kg)'],
          body: r.curve.map((pt) => [
            `${pt.decelG.toFixed(1)}g`,
            `${pt.idealFrontPct}%`,
            `${pt.actualFrontPct}%`,
            String(pt.frontDynWeightKg),
            String(pt.rearDynWeightKg),
          ]),
        },
      ],
    });
    return;
  }

  if (activeTool === 'ride-arb-corners') {
    const r = calculateRideArbCorners(rr.rideArb);
    renderShopCardPDF({
      filename: `formmetal-ride-arb-corners.pdf`,
      category: 'Ride Frequency, ARB & Corner Weights',
      heading: `Total ${fmtMass(r.totalWeightKg, unit, 0)} · Cross Weight ${r.crossWeightPct.toFixed(1)}%`,
      unit,
      kpis: [
        { label: 'Ride Frequency (F / R)', value: `${r.frontRideFreqHz.toFixed(2)} Hz / ${r.rearRideFreqHz.toFixed(2)} Hz`, sub: `Front/Rear Ratio ${(r.rearRideFreqHz / Math.max(0.1, r.frontRideFreqHz)).toFixed(2)}×` },
        { label: 'Wheel Rates (F / R)', value: `${fmtSpringRate(r.frontWheelRateNmm, unit)} / ${fmtSpringRate(r.rearWheelRateNmm, unit)}`, sub: 'Effective rate at wheel hub' },
        { label: 'Roll Stiffness Balance', value: `${r.frontRollStiffPct.toFixed(1)}% Front`, sub: r.balanceVerdict },
        { label: 'Corner Weights', value: `FL ${fmtMass(rr.rideArb.flWeightKg, unit, 0)} · FR ${fmtMass(rr.rideArb.frWeightKg, unit, 0)}`, sub: `RL ${fmtMass(rr.rideArb.rlWeightKg, unit, 0)} · RR ${fmtMass(rr.rideArb.rrWeightKg, unit, 0)}` },
      ],
    });
    return;
  }

  if (activeTool === 'steering-rosejoints') {
    const r = calculateSteeringAckermann(rr.steering);
    renderShopCardPDF({
      filename: `formmetal-steering-rosejoints.pdf`,
      category: 'Steering Ackermann & Motorsport Rose Joints',
      heading: `Ackermann ${rr.steering.ackermannPct}% · ${r.turnsLockToLock.toFixed(2)} Turns Lock-to-Lock`,
      unit,
      kpis: [
        { label: 'Turn Angles (Inner / Outer)', value: `${rr.steering.innerLockAngleDeg}° / ${r.outerWheelAngleDeg.toFixed(1)}°`, sub: `Ackermann ${rr.steering.ackermannPct}%` },
        { label: 'Steering Ratio', value: `${r.steeringRatioOverall.toFixed(1)}:1`, sub: `${r.turnsLockToLock.toFixed(2)} turns lock-to-lock` },
      ],
      tables: [
        {
          title: 'Motorsport Spherical Rod End (Rose Joint) Reference',
          head: ['Joint', 'Bore', 'Thread', 'Static Load', 'Misalign (Std/Hi)', 'Bolt Grade'],
          body: ROSE_JOINT_TABLE.map((j) => [
            j.designation,
            `${j.boreMm} mm`,
            j.thread,
            `${j.staticRadialLoadKN} kN`,
            `±${j.stdMisalignDeg}° / ±${j.hiMisalignDeg}°`,
            j.recBoltGrade,
          ]),
        },
      ],
    });
    return;
  }

  if (activeTool === 'cg-weight-balance') {
    const r = calculateCgHeight(rr.cg);
    renderShopCardPDF({
      filename: `formmetal-cg-weight-balance.pdf`,
      category: 'Workshop CG Height & Weight Transfer',
      heading: `CG Height ${fmtLen(r.cgHeightMm, unit, 1, 2)} · ${r.frontStaticPct.toFixed(1)}% Static Front`,
      unit,
      kpis: [
        { label: 'CG Height Above Ground', value: fmtLen(r.cgHeightMm, unit, 1, 2), sub: `Tilt Angle ${r.tiltAngleDeg.toFixed(2)}°` },
        { label: 'CG From Front Axle', value: fmtLen(r.cgFromFrontMm, unit, 0, 1), sub: `Total Mass ${fmtMass(r.totalMassKg, unit, 0)}` },
        { label: `Braking Transfer (${rr.cg.testBrakeG}g)`, value: `+${fmtMass(r.brakeTransferKg, unit, 0)} Front`, sub: 'Dynamic longitudinal load transfer' },
        { label: `Launch Transfer (${rr.cg.testAccelG}g)`, value: `+${fmtMass(r.accelTransferKg, unit, 0)} Rear`, sub: 'Dynamic longitudinal load transfer' },
      ],
    });
    return;
  }

  if (activeTool === 'tube-stiffness') {
    const a = calculateTubeSection(rr.tubeA);
    const b = calculateTubeSection(rr.tubeB);
    renderShopCardPDF({
      filename: `formmetal-tube-stiffness.pdf`,
      category: 'Chassis Tube Stiffness-to-Weight Comparator',
      heading: `${rr.tubeA.label} vs ${rr.tubeB.label}`,
      unit,
      kpis: [
        { label: `Tube A: ${rr.tubeA.label}`, value: `${a.massKgPerM.toFixed(2)} kg/m`, sub: `Bend EI/kg ${a.bendStiffPerKg.toFixed(1)} · Torsion GJ/kg ${a.torsionStiffPerKg.toFixed(1)}` },
        { label: `Tube B: ${rr.tubeB.label}`, value: `${b.massKgPerM.toFixed(2)} kg/m`, sub: `Bend EI/kg ${b.bendStiffPerKg.toFixed(1)} · Torsion GJ/kg ${b.torsionStiffPerKg.toFixed(1)}` },
      ],
    });
    return;
  }

  if (activeTool === 'an-fuel-exhaust') {
    const r = calculateFuelAndExhaust(rr.fuelExhaust);
    renderShopCardPDF({
      filename: `formmetal-fuel-exhaust-an.pdf`,
      category: 'Fuel System, AN Plumbing & Header Sizer',
      heading: `${rr.fuelExhaust.targetHp} HP · ${rr.fuelExhaust.displacementCc} cc`,
      unit,
      kpis: [
        { label: `Injectors (${rr.fuelExhaust.maxDutyPct}% DC)`, value: `${Math.ceil(r.injectorCcMin)} cc/min`, sub: `${r.injectorLbHr.toFixed(1)} lb/hr per cylinder` },
        { label: 'Fuel Pump & AN Lines', value: `${Math.ceil(r.pumpLphAtPressure)} LPH`, sub: `Feed ${r.recFeedAn} · Return ${r.recReturnAn}` },
        { label: 'Header Primaries', value: `OD ${fmtLen(r.primaryOdMm, unit, 1, 2)} × L ${fmtLen(r.primaryLengthMm, unit, 0, 1)}`, sub: 'Tuned primary tube sizing' },
        { label: 'Collector & Tailpipe', value: `ID ${fmtLen(r.collectorIdMm, unit, 1, 2)}`, sub: `Tailpipe Ø${fmtLen(r.tailpipeOdMm, unit, 1, 2)}` },
      ],
      tables: [
        {
          title: 'AN / JIC 37° Hose Dash Reference',
          head: ['Dash', 'Hose ID', 'JIC Thread', 'Wrench Hex', 'Max Flow', 'Typical Use'],
          body: AN_FITTING_TABLE.map((a) => [a.dash, `${a.hoseIdIn} (${a.hoseIdMm}mm)`, a.jicThread, a.wrenchHexIn, `${a.maxFlowLph} LPH`, a.typicalUse]),
        },
      ],
    });
    return;
  }

  const r = calculateFiaHarness(rr.fiaHarness);
  renderShopCardPDF({
    filename: `formmetal-fia-harness-cage.pdf`,
    category: 'FIA Harness Geometry & Roll Cage Spec',
    heading: `Shoulder Angle ${r.shoulderAngleDeg.toFixed(1)}° (${r.shoulderStatus})`,
    unit,
    kpis: [
      { label: 'Shoulder Belt Angle', value: `${r.shoulderAngleDeg.toFixed(1)}°`, sub: r.shoulderStatus },
      { label: 'Lap & Anti-Sub Angles', value: `Lap ${rr.fiaHarness.lapBeltAngleDeg}° / Sub ${rr.fiaHarness.crotchStrapAngleDeg}°`, sub: 'Check FIA Appendix J compliance' },
    ],
    tables: [
      {
        title: 'FIA Appendix J Minimum Roll Cage Tubing Specifications',
        head: ['Cage Member', 'CDS Minimum Spec', 'T45 / 4130 Chromoly Spec'],
        body: FIA_CAGE_TUBE_RULES.map((c) => [c.member, c.cdsMinSpec, c.t45Or4130Spec]),
      },
    ],
  });
}

// ============================================================================
// 3. EXTENDED MOTORSPORT TOOLS (REFS 13–16)
// ============================================================================

export function exportExtendedRaceRallyShopCardPDF(
  activeTool: ExtendedRaceRallyToolId,
  ext: ExtendedRaceRallyState,
  unit: UnitSystem
) {
  if (activeTool === 'cone-transition') {
    const r = calculateConeTransition(ext.cone);
    renderShopCardPDF({
      filename: `formmetal-cone-transition-card.pdf`,
      category: 'Conical Sheet Metal & Exhaust Wrapper',
      heading: `Ø${fmtLen(r.bigDiaMm, unit, 1, 2)} -> Ø${fmtLen(r.smallDiaMm, unit, 1, 2)} × H ${fmtLen(r.heightMm, unit, 1, 2)}`,
      unit,
      kpis: [
        { label: 'Developed Radii (R1 / R2)', value: `${fmtLen(r.apexLargeRadiusMm, unit, 1, 2)} / ${fmtLen(r.apexSmallRadiusMm, unit, 1, 2)}`, sub: `Slant s = ${fmtLen(r.slantHeightMm, unit, 1, 2)}` },
        { label: 'Developed Sector Angle', value: `${r.sectorAngleDeg.toFixed(2)}°`, sub: `Included Taper ${r.includedAngleDeg.toFixed(2)}°` },
        { label: 'Blank Bounds (W × H)', value: `${fmtLen(r.flatBoundingWidthMm, unit, 1, 2)} × ${fmtLen(r.flatBoundingHeightMm, unit, 1, 2)}`, sub: `Large Chord = ${fmtLen(r.flatChordLargeMm, unit, 1, 2)}` },
        { label: 'Mass & Volume', value: fmtMass(r.massKg, unit, 2), sub: `T=${fmtLen(ext.cone.thicknessMm, unit, 2, 3)} · Vol ${r.internalVolumeLiters.toFixed(2)} L` },
      ],
      notes: ['Scribe centerline perpendicular to chord before rolling. Roll progressive passes along radial rays toward virtual apex.'],
    });
    return;
  }

  if (activeTool === 'shafts-splines') {
    const r = calculateShaftsAndSplines(ext.shafts);
    renderShopCardPDF({
      filename: `formmetal-shafts-splines-card.pdf`,
      category: 'Halfshaft Torsion, Propshaft Whirling & Splines',
      heading: `Halfshaft: ${r.halfshaftVerdict} · Propshaft: ${r.propshaftVerdict}`,
      unit,
      kpis: [
        { label: 'Peak Wheel / Halfshaft Torque', value: `${Math.round(r.halfshaftTorquePerSideNm)} Nm / side`, sub: `Diff Input: ${Math.round(r.wheelTorquePeakNm)} Nm` },
        { label: 'Halfshaft Shear & Safety', value: `FoS ${r.halfshaftSafetyFactor.toFixed(2)}× (${Math.round(r.torsionalShearStressMPa)} MPa)`, sub: `Windup Twist: ${r.halfshaftTwistDeg.toFixed(2)}°` },
        { label: 'Propshaft Critical Whirling', value: `${r.criticalWhirlingRpm} RPM`, sub: `Safe Continuous (85%): ${r.safeContinuousRpm} RPM` },
        { label: 'Whirling Margin', value: `${r.whirlingSafetyFactor.toFixed(2)}× (${r.propshaftVerdict})`, sub: `Max Operating: ${r.propshaftMaxRpm} RPM` },
      ],
      tables: [
        {
          title: 'Standard Motorsport Spline Reference',
          head: ['Spline', 'Teeth', 'Major Ø', 'Minor Ø', 'Torque Rating', 'Typical Application'],
          body: MOTORSPORT_SPLINES.map((s) => [s.name, String(s.teeth), `${s.majorDiaMm} mm`, `${s.minorDiaMm} mm`, `${s.torqueCapacityNm} Nm`, s.typicalApplication]),
        },
      ],
    });
    return;
  }

  if (activeTool === 'wheel-offset-scrub') {
    const r = calculateWheelOffsetAndScrub(ext.wheelOffset);
    renderShopCardPDF({
      filename: `formmetal-wheel-offset-scrub-card.pdf`,
      category: 'Wheel Offset (ET), Backspacing & Scrub Radius',
      heading: `${r.modified.scrubClassification} · Scrub ${r.stock.scrubRadiusMm.toFixed(1)} -> ${r.modified.scrubRadiusMm.toFixed(1)} mm`,
      unit,
      kpis: [
        { label: 'Inner Strut Clearance Delta', value: `${r.innerStrutClearanceDeltaMm >= 0 ? '+' : ''}${r.innerStrutClearanceDeltaMm.toFixed(1)} mm`, sub: r.innerStrutClearanceDeltaMm < 0 ? 'Closer to strut/upright' : 'More inner clearance' },
        { label: 'Outer Fender Poke Delta', value: `${r.outerFenderPokeDeltaMm >= 0 ? '+' : ''}${r.outerFenderPokeDeltaMm.toFixed(1)} mm`, sub: 'Outward shift toward arch lip' },
        { label: 'Scrub Radius (Stock -> New)', value: `${r.stock.scrubRadiusMm.toFixed(1)} -> ${r.modified.scrubRadiusMm.toFixed(1)} mm`, sub: `Delta ${r.scrubRadiusDeltaMm >= 0 ? '+' : ''}${r.scrubRadiusDeltaMm.toFixed(1)} mm (${r.modified.scrubClassification})` },
        { label: 'Speedometer Error', value: `${r.speedometerErrorPct >= 0 ? '+' : ''}${r.speedometerErrorPct.toFixed(2)}%`, sub: `New Rolling Dia: ${(r.modified.tireRadiusMm * 2).toFixed(1)} mm` },
      ],
      notes: [r.handlingNote],
    });
    return;
  }

  const r = calculateAeroBalance(ext.aero);
  renderShopCardPDF({
    filename: `formmetal-aero-balance-${Math.round(ext.aero.speedKmh)}kmh.pdf`,
    category: 'Aerodynamic Downforce, Drag & Balance (CoP)',
    heading: `Test Speed ${fmtSpeed(ext.aero.speedKmh, unit, 0)} · ${r.frontAeroBalancePct.toFixed(1)}% Front Aero Balance`,
    unit,
    kpis: [
      { label: 'Total Downforce', value: `${fmtMass(r.totalDownforceKg, unit, 1)} (${r.totalDownforceN} N)`, sub: `Dynamic Pressure q = ${r.dynamicPressurePa} Pa` },
      { label: 'Aero Balance (F / R)', value: `${r.frontAeroBalancePct.toFixed(1)}% F / ${(100 - r.frontAeroBalancePct).toFixed(1)}% R`, sub: `CoP ${fmtLen(r.copFromFrontAxleMm, unit, 0, 1)} from front axle` },
      { label: 'Total Aero Drag', value: `${r.totalAeroDragN} N (${r.totalAeroDragLbf} lbf)`, sub: `L/D Efficiency: ${r.aeroEfficiencyLOverD}` },
      { label: 'Drag Power Penalty', value: `${r.hpRequiredToOvercomeAeroDrag} HP`, sub: r.balanceVerdict },
    ],
  });
}

// ============================================================================
// 4. ADVANCED FAB, THERMAL & BRAKES (REFS 17–24+)
// ============================================================================

export function exportExtended2ShopCardPDF(
  activeTool: Extended2ToolId,
  state: Extended2State,
  unit: UnitSystem
) {
  if (activeTool === 'pie-cuts-merges') {
    const r = calculatePieCutsAndMerges(state.pieCuts);
    const mc = r.mergeCollector;
    renderShopCardPDF({
      filename: `formmetal-piecuts-merge-${Math.round(state.pieCuts.tubeOdMm)}mm-card.pdf`,
      category: 'Exhaust Pie-Cuts & Merge Collector Tuner',
      heading: `Pie-Cuts Ø${fmtLen(state.pieCuts.tubeOdMm, unit, 1, 2)} (${state.pieCuts.totalBendAngleDeg}°)  ·  ${mc.layout.toUpperCase()} Tuned ${fmtLen(mc.primaryLengthMm, unit, 0, 1)}`,
      unit,
      kpis: [
        { label: 'Pie-Cut Miter Angles', value: `Half ${r.miterHalfAngleDeg.toFixed(2)}° / Wedge ${r.cutAnglePerSegmentDeg.toFixed(2)}°`, sub: `${r.totalSegments} segments · CLR ${fmtLen(state.pieCuts.bendRadiusClrMm, unit, 1, 2)}` },
        { label: 'Full Wedge Lengths', value: `CL ${fmtLen(r.segments[1]?.centerLengthMm || 20, unit, 1, 2)}`, sub: `In ${fmtLen(r.segments[1]?.insideLengthMm || 15, unit, 1, 2)} · Out ${fmtLen(r.segments[1]?.outsideLengthMm || 25, unit, 1, 2)}` },
        { label: `${mc.layout.toUpperCase()} Tuned Primary`, value: fmtLen(mc.primaryLengthMm, unit, 0, 1), sub: mc.secondaryLengthMm > 0 ? `+ Sec ${fmtLen(mc.secondaryLengthMm, unit, 0, 1)} @ ${state.pieCuts.targetPeakTorqueRpm ?? 6000} RPM` : `Choke Ø${fmtLen(mc.chokeIdMm, unit, 1, 2)} · Diffuser ${fmtLen(mc.diffuserLengthMm, unit, 0, 1)}` },
        { label: 'Merge Saw Setup', value: `Tilt ${mc.sawMiterAngleDeg.toFixed(1)}°`, sub: `${mc.pipeRotationStepDeg > 0 ? `Rotate ${mc.pipeRotationStepDeg}° for 2nd cut` : 'Single bisecting cut'} · ${mc.pairingLabel}` },
      ],
      notes: [mc.tuningNote],
      tables: [
        {
          title: 'Pie-Cut Segment Schedule',
          head: ['Seg #', 'Type', 'Angle', 'Center L', 'Inside L', 'Outside L'],
          body: r.segments.map((s) => [
            `#${s.segmentIndex}`,
            s.isEndSegment ? 'Half-End' : 'Full Wedge',
            `${s.angleDeg.toFixed(2)}°`,
            fmtLen(s.centerLengthMm, unit, 1, 2),
            fmtLen(s.insideLengthMm, unit, 1, 2),
            fmtLen(s.outsideLengthMm, unit, 1, 2),
          ]),
        },
      ],
    });
    return;
  }

  if (activeTool === 'corner-notches') {
    const r = calculateCornerNotches(state.cornerNotches);
    renderShopCardPDF({
      filename: `formmetal-corner-notch-card.pdf`,
      category: 'Box & Pan Corner Notches',
      heading: `${fmtLen(state.cornerNotches.boxLengthMm, unit, 0, 1)} × ${fmtLen(state.cornerNotches.boxWidthMm, unit, 0, 1)} × H ${fmtLen(state.cornerNotches.flangeHeightMm, unit, 0, 1)}`,
      unit,
      kpis: [
        { label: 'Flat Blank Size', value: `${fmtLen(r.flatBlankLengthMm, unit, 1, 2)} × ${fmtLen(r.flatBlankWidthMm, unit, 1, 2)}`, sub: `Part Mass ${fmtMass(r.partMassKg, unit, 2)}` },
        { label: 'Corner Cutout Size', value: fmtLen(r.cornerCutoutSizeMm, unit, 1, 2), sub: `Style: ${state.cornerNotches.notchStyle} · Relief Ø${fmtLen(state.cornerNotches.reliefHoleDiaMm, unit, 1, 2)}` },
        { label: '90° Bend Allowance / Deduction', value: `BA ${fmtLen(r.bendAllowanceMm, unit, 2, 3)} / BD ${fmtLen(r.bendDeductionMm, unit, 2, 3)}`, sub: `Setback SB = ${fmtLen(r.setbackMm, unit, 2, 3)}` },
        { label: 'Bending Sequence', value: 'Short Flanges First', sub: 'Then fold long sides to close corners cleanly' },
      ],
    });
    return;
  }

  if (activeTool === 'brake-thermal') {
    const r = calculateBrakeThermal(state.brakeThermal);
    renderShopCardPDF({
      filename: `formmetal-brake-thermal-card.pdf`,
      category: 'Brake Rotor Thermal Load & Stopping',
      heading: `Stop from ${fmtSpeed(state.brakeThermal.initialSpeedKmh, unit, 0)} @ ${state.brakeThermal.decelerationG}g`,
      unit,
      kpis: [
        { label: 'Total Kinetic Energy', value: `${r.kineticEnergyTotalKJ} kJ`, sub: `Front ${r.frontEnergyPerRotorKJ} kJ · Rear ${r.rearEnergyPerRotorKJ} kJ / rotor` },
        { label: 'Peak Front Rotor Temp', value: `${r.finalRotorTempFrontC}°C (+${r.singleStopTempRiseFrontC}°C)`, sub: `Thermal Status: ${r.thermalStatus}` },
        { label: 'Stopping Distance', value: `${r.stoppingDistanceMeters} m (${r.stoppingDistanceFeet} ft)`, sub: `Stopping Time: ${r.stoppingTimeSeconds} s` },
        { label: 'Peak Braking Power', value: `${r.peakBrakingPowerHp} HP (${r.peakBrakingPowerKw} kW)`, sub: 'Instantaneous thermal dissipation' },
      ],
      notes: [r.verdictNote],
    });
    return;
  }

  if (activeTool === 'damper-dyno') {
    const r = calculateDamperDyno(state.damperDyno);
    renderShopCardPDF({
      filename: `formmetal-damper-dyno-card.pdf`,
      category: 'Damper Valving & Shock Dyno Curves',
      heading: `Ride Freq ${r.naturalFrequencyHz} Hz · Rebound ${state.damperDyno.reboundDampingRatioPct}% / Bump ${state.damperDyno.bumpDampingRatioPct}%`,
      unit,
      kpis: [
        { label: 'Chassis Natural Frequency', value: `${r.naturalFrequencyHz} Hz`, sub: `Critical Damping: ${r.criticalDampingDamperNsM} N·s/m` },
        { label: 'Low-Speed Coefficients', value: `Reb ${r.lowSpeedReboundCoeffNsM} / Bump ${r.lowSpeedBumpCoeffNsM}`, sub: 'N·s/m damping slopes' },
      ],
      tables: [
        {
          title: 'Shock Dyno Force vs Velocity Curve',
          head: ['Velocity (in/s)', 'Velocity (mm/s)', 'Rebound (N)', 'Rebound (lbf)', 'Bump (N)', 'Bump (lbf)'],
          body: r.points.map((p) => [
            `${p.velocityInSec}`,
            `${p.velocityMmSec}`,
            `${p.reboundForceN}`,
            `${p.reboundForceLbf}`,
            `${p.bumpForceN}`,
            `${p.bumpForceLbf}`,
          ]),
        },
      ],
    });
    return;
  }

  if (activeTool === 'surge-tanks') {
    const r = calculateSurgeTanks(state.surgeTanks);
    renderShopCardPDF({
      filename: `formmetal-surgetank-${r.usableVolumeLiters}L-card.pdf`,
      category: 'Fuel Surge Tank & Swirl Pot Sizer',
      heading: `${r.usableVolumeLiters}L Usable Reserve · ${r.fullThrottleBufferSeconds}s WOT Buffer @ ${state.surgeTanks.engineHp} HP`,
      unit,
      kpis: [
        { label: 'Usable Fuel Buffer', value: `${r.fullThrottleBufferSeconds} sec @ WOT`, sub: `${r.usableVolumeLiters} L usable (${r.grossVolumeUsGal} gal gross)` },
        { label: 'Engine WOT Flow Demand', value: `${r.fuelConsumptionLph} LPH`, sub: `${r.fuelConsumptionLpm} L/min (${state.surgeTanks.fuelType.toUpperCase()})` },
        { label: 'AN Port Sizing', value: `Feed ${r.recommendedOutletAn} / Ret ${r.recommendedInletAn}`, sub: `Vent ${r.recommendedVentAn}` },
        { label: '5052 Sheet Blank', value: `${r.blankSheetWidthMm} × ${r.blankSheetHeightMm} mm`, sub: `Est. Mass ${r.tankMassKg} kg` },
      ],
    });
    return;
  }

  if (activeTool === 'floating-bobbins') {
    const r = calculateFloatingBobbinSpecs(state.floatingBobbins);
    renderShopCardPDF({
      filename: `formmetal-floating-bobbins-${r.preset.id}-card.pdf`,
      category: 'Floating Rotor Bobbin Drive & Thermal Float',
      heading: `${r.preset.name} · Disc Ø${state.floatingBobbins.rotorDiaMm} mm (PCD Ø${state.floatingBobbins.rotorMountPcdMm} mm)`,
      unit,
      kpis: [
        { label: 'Thermal Radial Expansion', value: `+${r.thermalRadialExpansionMm} mm @ ${state.floatingBobbins.peakOperatingTempC}°C`, sub: `Min Slot Travel: ${r.rotorSlotClearanceMm} mm` },
        { label: 'CNC Rotor Tab Slot Spec', value: `W ${r.slotWidthToleranceMm} / L ${r.slotLengthToleranceMm}`, sub: `Axial Float: ${r.axialFloatMm} mm` },
        { label: 'Load & Safety Factors', value: `Tab FoS ${r.bearingSafetyFactor}× · Bolt FoS ${r.boltSafetyFactor}×`, sub: `${r.forcePerBobbinN} N / bobbin (${state.floatingBobbins.numBobbins} bobbins)` },
        { label: 'Hardware & Torque', value: `${r.recommendedTorqueNm} Nm`, sub: r.recommendedHardware },
      ],
      notes: r.notes,
    });
    return;
  }

  if (activeTool === 'radial-caliper-adapters') {
    const r = calculateRadialCaliperAdapter(state.radialAdapters);
    renderShopCardPDF({
      filename: `formmetal-radial-adapter-${r.caliper.radialCentersMm}mm-card.pdf`,
      category: 'Radial Caliper Offset Adapter Plate',
      heading: `${r.caliper.name} (${r.caliper.radialCentersMm} mm) -> Knuckle (${state.radialAdapters.knuckleLugsCentersMm} mm)`,
      unit,
      kpis: [
        { label: 'Radial Standoff & Thickness', value: `Lift ${r.radialLiftMm} mm · T ${r.adapterThicknessMm} mm`, sub: `Material: ${state.radialAdapters.bracketMaterial.toUpperCase()}` },
        { label: 'Structural Stress & FoS', value: `${r.vonMisesStressMpa} MPa · FoS ${r.safetyFactor}×`, sub: `Status: ${r.status}` },
        { label: 'CNC Blank Envelope', value: `${r.bracketWidthMm} × ${r.bracketHeightMm} mm`, sub: `Machined Mass: ${r.bracketMachinedMassKg} kg` },
        { label: 'Bending Moment', value: `${r.bendingMomentNm} Nm`, sub: `Target Rotor Ø${state.radialAdapters.targetRotorDiaMm} mm` },
      ],
      notes: r.notes,
    });
    return;
  }

  if (activeTool === 'dry-sump-oil-tank') {
    const inp = state.drySumpTank;
    const r = calculateDrySumpTank(inp);
    renderShopCardPDF({
      filename: `formmetal-${inp.mode}-${r.grossVolumeLiters}L-card.pdf`,
      category: inp.mode === 'dry-sump-tank' ? 'Baffled Dry-Sump Oil Tank' : 'Crankcase Breather Catch Can',
      heading: `Ø${fmtLen(inp.tankDiaMm, unit, 1, 2)} × H ${fmtLen(inp.tankHeightMm, unit, 0, 1)} · ${r.grossVolumeLiters}L Gross (${r.usableOilVolumeLiters}L Usable)`,
      unit,
      kpis: [
        { label: 'Oil / Tank Capacity', value: `${r.usableOilVolumeLiters} L Usable (${r.grossVolumeLiters} L Gross)`, sub: `Min Target: ${r.recommendedMinLiters} L · ${r.statusLabel}` },
        { label: 'Swirl & De-Aeration', value: `${r.deaerationResidenceSec} s Residence · H/D ${r.aspectRatioHD}`, sub: `Tangential Entry: ${r.scavengeEntryVelocityMps} m/s (${inp.scavengeInletAn})` },
        { label: 'Baffle & End Cap Blanks', value: `${inp.numBaffles}× Ø${fmtLen(r.bafflePlateOdMm, unit, 1, 2)}`, sub: `Chimney Ø${fmtLen(r.baffleCenterChimneyDiaMm, unit, 1, 2)} · 2× Caps Ø${fmtLen(r.endCapDiaMm, unit, 1, 2)}` },
        { label: 'Rolled Wrapper & Mass', value: `${fmtLen(r.blankSheetWidthMm, unit, 1, 2)} × ${fmtLen(r.blankSheetHeightMm, unit, 1, 2)}`, sub: `Dry ${fmtMass(r.dryMassKg, unit, 2)} / Wet ${fmtMass(r.wetMassKg, unit, 2)}` },
      ],
      notes: [r.verdict, ...r.notes],
    });
    return;
  }

  // Brake Bells & Caliper Brackets (Ref 22)
  const r = calculateBrakeBellsAndBrackets(state.brakeBells);
  renderShopCardPDF({
    filename: `formmetal-brake-bell-${Math.round(r.rotor.diaMm)}mm-card.pdf`,
    category: 'Billet Brake Bell & Caliper Packaging',
    heading: `${r.rotor.name} + ${r.caliper.name} · Hub ${state.brakeBells.hubNumStuds}×${state.brakeBells.hubPcdMm} mm`,
    unit,
    kpis: [
      { label: 'Bell Dimensions & Mass', value: `H ${r.bellOverallHeightMm} mm · Depth ${r.bellInsideDepthMm} mm`, sub: `OD ${r.bellOutsideDiaMm} mm · ID ${r.bellInsideDiaMm} mm · ${r.bellMassKg} kg` },
      { label: 'Wheel Barrel Clearance', value: `${r.wheelBarrelClearanceMm} mm (${r.wheelBarrelStatus})`, sub: `${state.brakeBells.wheelRimDiaIn}" Rim (Barrel ID ${state.brakeBells.wheelBarrelInnerDiaMm} mm)` },
      { label: 'Wheel Spoke Clearance', value: `${r.spokeClearanceMm} mm (${r.spokeStatus})`, sub: `Z-Offset ${state.brakeBells.rotorCenterOffsetFromHubMm} mm` },
      { label: 'Caliper Bracket Spec', value: `H ${r.bracketRadialHeightMm} mm · T ${r.bracketThicknessMm} mm`, sub: `Caliper ${r.bracketCaliperCentersMm} mm -> Knuckle ${r.bracketKnuckleCentersMm} mm` },
    ],
    notes: r.notes,
  });
}
