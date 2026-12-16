// ============================================================================
// MOTORSPORT UK NATIONAL COMPETITION RULES (NCR) 2026 EDITION 5
// Chapter 7 (Competitor Vehicles & Vehicle Safety Equipment) Compliance Engine
// Every quantitative threshold maps directly to published NCR 2026 Ch.7 text.
// ============================================================================

import type { CageAssemblyInput, CageAssemblyResult, UnitSystem } from '../types/engineering';
import { getMaterialById } from '../data/materials';

export type MsukDiscipline =
  | 'circuit-race'
  | 'stage-rally'
  | 'sprint-hillclimb'
  | 'club-track';

export type MsukExtinguisherType =
  | 'plumbed-fia-8865'
  | 'plumbed-list16-52'
  | 'handheld-2.4l-afff'
  | 'handheld-2.0kg-powder'
  | 'none';

export type MsukHarnessBoltSpec = '7/16-unf' | 'm12-8.8' | 'fia-mfr' | 'non-compliant';

export interface MsukNcrAuditInput {
  vehicleName: string;
  discipline: MsukDiscipline;
  fhrInUse: boolean;
  engineCapacityCc: number;
  // Ch. 7 App. 3 ROPS
  hasRopsCertificateOrHomologation: boolean;
  primaryTubeOdMm: number;
  primaryTubeWallMm: number;
  secondaryTubeOdMm: number;
  secondaryTubeWallMm: number;
  tubeMinYieldMPa: number;
  isUnalloyedCds: boolean;
  minBendClrRatio: number;
  maxOvalizationPct: number;
  backstayAngleDeg: number;
  hasMainHoop: boolean;
  hasDiagonal: boolean;
  hasRoofBrace: boolean;
  hasDoorBars: boolean;
  mainFootplateAreaCm2: number;
  footplateThickMm: number;
  footplateBoltsPerLeg: number;
  backstayPlateAreaCm2: number;
  ropsPaddingFitted: boolean;
  // Ch. 7 App. 7 Seats & Harnesses
  harnessShoulderAngleDeg: number; // Negative = below horizontal, Positive = above
  harnessLapAngleDeg: number;
  harnessBoltSpec: MsukHarnessBoltSpec;
  seatMountAreaCm2: number;
  // Ch. 7 App. 5 Electrical & Warning Light
  masterSwitchIsolatesAllExceptExtinguisher: boolean;
  masterSwitchTriangleBaseCm: number;
  rainLightType: '21w-filament' | 'fia-8874-led' | 'none';
  rainLightAreaCm2: number;
  rainLightEuLens: boolean;
  rainLightCenterOffsetMm: number;
  rainLightDualSymmetric: boolean;
  // Ch. 7 App. 6 Fire Extinguisher
  extinguisherType: MsukExtinguisherType;
  extinguisherServiceMonthsAgo: number;
  // Ch. 7 App. 4 & General Technical
  catchTankLitres: number;
  catchTankTranslucent: boolean;
  frontTowEyeIdMm: number;
  rearTowEyeIdMm: number;
  towEyesContrastingMarked: boolean;
  dualThrottleReturnSprings: boolean;
}

export type MsukComplianceSection =
  | 'ROPS / Rollcage'
  | 'Seats & Harnesses'
  | 'Electrical & Rain Light'
  | 'Fire Suppression'
  | 'Towing & Fluid Systems';

export interface MsukNcrClauseResult {
  id: string;
  section: MsukComplianceSection;
  clauseRef: string;
  title: string;
  measured: string;
  requirement: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface MsukNcrAuditReport {
  edition: 'Motorsport UK NCR 2026 Edition 5';
  discipline: MsukDiscipline;
  clauses: MsukNcrClauseResult[];
  passCount: number;
  warnCount: number;
  failCount: number;
  overallVerdict: 'SCRUTINEERING READY' | 'ADVISORIES TO VERIFY' | 'NON-COMPLIANT';
}

export function createDefaultMsukNcrAuditInput(engineCapacityCc = 1998, vehicleName = 'Competition Vehicle'): MsukNcrAuditInput {
  return {
    vehicleName,
    discipline: 'circuit-race',
    fhrInUse: true,
    engineCapacityCc,
    hasRopsCertificateOrHomologation: false,
    primaryTubeOdMm: 45.0,
    primaryTubeWallMm: 2.5,
    secondaryTubeOdMm: 40.0,
    secondaryTubeWallMm: 2.0,
    tubeMinYieldMPa: 355,
    isUnalloyedCds: true,
    minBendClrRatio: 3.1,
    maxOvalizationPct: 5.5,
    backstayAngleDeg: 36,
    hasMainHoop: true,
    hasDiagonal: true,
    hasRoofBrace: true,
    hasDoorBars: true,
    mainFootplateAreaCm2: 125,
    footplateThickMm: 3.0,
    footplateBoltsPerLeg: 3,
    backstayPlateAreaCm2: 64,
    ropsPaddingFitted: true,
    harnessShoulderAngleDeg: -10,
    harnessLapAngleDeg: 52,
    harnessBoltSpec: '7/16-unf',
    seatMountAreaCm2: 45,
    masterSwitchIsolatesAllExceptExtinguisher: true,
    masterSwitchTriangleBaseCm: 12,
    rainLightType: 'fia-8874-led',
    rainLightAreaCm2: 28,
    rainLightEuLens: true,
    rainLightCenterOffsetMm: 0,
    rainLightDualSymmetric: false,
    extinguisherType: 'plumbed-fia-8865',
    extinguisherServiceMonthsAgo: 6,
    catchTankLitres: engineCapacityCc > 2000 ? 3.0 : 2.0,
    catchTankTranslucent: true,
    frontTowEyeIdMm: 62,
    rearTowEyeIdMm: 62,
    towEyesContrastingMarked: true,
    dualThrottleReturnSprings: true,
  };
}

export function evaluateMsukNcr2026(input: MsukNcrAuditInput): MsukNcrAuditReport {
  const clauses: MsukNcrClauseResult[] = [];
  const isRaceOrRally =
    input.discipline === 'circuit-race' || input.discipline === 'stage-rally';

  // 1. Primary ROPS Tubing (Ch. 7 App. 3 Art. 20)
  const primMinOk =
    (input.primaryTubeOdMm >= 44.7 && input.primaryTubeWallMm >= 2.45) ||
    (input.primaryTubeOdMm >= 49.7 && input.primaryTubeWallMm >= 1.95);
  clauses.push({
    id: 'ncr-rops-primary-tube',
    section: 'ROPS / Rollcage',
    clauseRef: 'NCR Ch.7 App.3 Art.20',
    title: 'Main & Lateral Rollbar Tube Dimensions',
    measured: `${input.primaryTubeOdMm.toFixed(1)} × ${input.primaryTubeWallMm.toFixed(2)} mm`,
    requirement: '≥ 45×2.5 mm or 50×2.0 mm (unless homologated ROPS)',
    status: primMinOk ? 'pass' : input.hasRopsCertificateOrHomologation ? 'warn' : 'fail',
    detail: primMinOk
      ? 'Satisfies self-built NCR Ch.7 App.3 Art.20 mandatory main/lateral rollbar minimum OD × wall.'
      : input.hasRopsCertificateOrHomologation
        ? 'Smaller than 45×2.5 mm baseline — ASN/FIA ROPS Homologation Certificate must accompany vehicle at scrutineering.'
        : 'Below NCR Ch.7 App.3 Art.20 minimum (45×2.5 mm or 50×2.0 mm) without ROPS homologation.',
  });

  // 2. Secondary / Bracing ROPS Tubing (Ch. 7 App. 3 Art. 20)
  const secMinOk =
    (input.secondaryTubeOdMm >= 37.7 && input.secondaryTubeWallMm >= 2.45) ||
    (input.secondaryTubeOdMm >= 39.7 && input.secondaryTubeWallMm >= 1.95);
  clauses.push({
    id: 'ncr-rops-sec-tube',
    section: 'ROPS / Rollcage',
    clauseRef: 'NCR Ch.7 App.3 Art.20',
    title: 'Backstay, Diagonal & Doorbar Tube Dimensions',
    measured: `${input.secondaryTubeOdMm.toFixed(1)} × ${input.secondaryTubeWallMm.toFixed(2)} mm`,
    requirement: '≥ 38×2.5 mm or 40×2.0 mm',
    status: secMinOk ? 'pass' : input.hasRopsCertificateOrHomologation ? 'warn' : 'fail',
    detail: secMinOk
      ? 'Meets minimum secondary bracing tube dimensions.'
      : input.hasRopsCertificateOrHomologation
        ? 'Smaller secondary section requires valid ASN/FIA ROPS certificate verification.'
        : 'Secondary/bracing members below 38×2.5 mm or 40×2.0 mm self-built NCR minimum.',
  });

  // 3. ROPS Material & Yield Strength (Ch. 7 App. 3 Art. 20)
  const yieldOk = input.tubeMinYieldMPa >= 350;
  clauses.push({
    id: 'ncr-rops-material',
    section: 'ROPS / Rollcage',
    clauseRef: 'NCR Ch.7 App.3 Art.20',
    title: 'Cold-Drawn Seamless Steel & Yield Strength',
    measured: `${input.tubeMinYieldMPa} N/mm² · ${input.isUnalloyedCds ? 'Unalloyed CDS (≤0.3% C)' : 'Alloy / Non-CDS'}`,
    requirement: '≥ 350 N/mm² yield, Cold-Drawn Seamless unalloyed carbon steel',
    status:
      yieldOk && input.isUnalloyedCds
        ? 'pass'
        : yieldOk && input.hasRopsCertificateOrHomologation
          ? 'pass'
          : yieldOk
            ? 'warn'
            : 'fail',
    detail: !yieldOk
      ? `Yield ${input.tubeMinYieldMPa} N/mm² is below the mandatory 350 N/mm² NCR Ch.7 App.3 minimum.`
      : input.isUnalloyedCds
        ? 'Complies with unalloyed CDS steel specification (max 0.3% C, ≥ 350 N/mm² yield).'
        : 'Alloy steel (e.g. T45/4130) requires valid ROPS Homologation / ASN Certificate for national scrutineering.',
  });

  // 4. Cold Bend CLR & Ovalisation Ratio (Ch. 7 App. 3)
  const minorMajorRatio = Math.max(0, 1 - input.maxOvalizationPct / 100);
  const bendOk = input.minBendClrRatio >= 2.98 && minorMajorRatio >= 0.9;
  clauses.push({
    id: 'ncr-rops-bend',
    section: 'ROPS / Rollcage',
    clauseRef: 'NCR Ch.7 App.3',
    title: 'Cold Bend Radius (≥ 3×D) & Ovalisation (d_min/d_max ≥ 0.90)',
    measured: `CLR ${input.minBendClrRatio.toFixed(2)}×D · Ratio ${minorMajorRatio.toFixed(2)} (${input.maxOvalizationPct.toFixed(1)}% flat)`,
    requirement: 'Cold bent, CLR ≥ 3.0×D, minor/major ratio ≥ 0.90',
    status: bendOk ? 'pass' : 'fail',
    detail: bendOk
      ? 'Bends maintain ≥ 3.0×D centerline radius and ≤ 10% ovalisation.'
      : 'Tight bend (< 3.0×D CLR) or excessive wall flattening (ratio < 0.90) breaches Ch.7 App.3 bend limits.',
  });

  // 5. Mandatory Bracing & Backstay Angle (Ch. 7 App. 3 / App. 13 Diagrams 14-15)
  const coreStructOk = input.hasMainHoop && input.hasDiagonal && input.backstayAngleDeg >= 30;
  const fullCageOk = coreStructOk && input.hasRoofBrace && input.hasDoorBars;
  clauses.push({
    id: 'ncr-rops-bracing',
    section: 'ROPS / Rollcage',
    clauseRef: 'NCR Ch.7 App.3 / App.13 Diag.14-15',
    title: 'Diagonal Member, Doorbars & Backstay Angle (≥ 30°)',
    measured: `Main:${input.hasMainHoop ? 'Y' : 'N'} Diag:${input.hasDiagonal ? 'Y' : 'N'} Roof:${input.hasRoofBrace ? 'Y' : 'N'} Door:${input.hasDoorBars ? 'Y' : 'N'} · Backstay ${input.backstayAngleDeg.toFixed(1)}°`,
    requirement: 'Main hoop, ≥1 diagonal, backstays ≥ 30° to vertical (Doorbars req. Race/Rally)',
    status: fullCageOk
      ? 'pass'
      : coreStructOk && !isRaceOrRally
        ? 'warn'
        : 'fail',
    detail: fullCageOk
      ? 'Complete 6-point+ bracing with compulsory diagonal and ≥ 30° straight backstays.'
      : !coreStructOk
        ? 'Missing compulsory main hoop, diagonal member, or backstay angle < 30° from vertical.'
        : 'Add doorbars/roof brace — mandatory for Circuit Racing and Stage Rally (verify class rules for Sprints).',
  });

  // 6. ROPS Mounting Spreader Plates & Padding (Ch. 7 App. 3 / App. 13 Diag. 22)
  const platesOk =
    input.mainFootplateAreaCm2 >= 120 &&
    input.footplateThickMm >= 3.0 &&
    input.footplateBoltsPerLeg >= 3 &&
    input.backstayPlateAreaCm2 >= 60;
  clauses.push({
    id: 'ncr-rops-plates',
    section: 'ROPS / Rollcage',
    clauseRef: 'NCR Ch.7 App.3 / App.13 Diag.22',
    title: 'Reinforcement Spreader Plates & M8 8.8 Bolting',
    measured: `Main ${input.mainFootplateAreaCm2} cm² × ${input.footplateThickMm} mm (${input.footplateBoltsPerLeg} bolts) · Stay ${input.backstayPlateAreaCm2} cm²`,
    requirement: 'Main leg ≥ 120 cm² × ≥ 3 mm + ≥ 3× M8 (8.8); Backstay ≥ 60 cm²',
    status: platesOk && input.ropsPaddingFitted ? 'pass' : !platesOk ? 'fail' : 'warn',
    detail:
      platesOk && input.ropsPaddingFitted
        ? 'Spreader plate geometry, M8 8.8 hardware, and non-flammable ROPS padding satisfy Ch.7 App.3.'
        : !platesOk
          ? 'Reinforcement plate area (<120 cm² main / <60 cm² stay), thickness (<3 mm), or bolt count (<3 per leg) is undersized.'
          : 'Fit non-flammable energy-absorbing ROPS padding in all occupant/helmet contact zones.',
  });

  // 7. Harness Shoulder Belt Geometry (Ch. 7 App. 7)
  const maxDownDeg = input.fhrInUse ? -20.5 : -45.0;
  const shoulderOk =
    input.harnessShoulderAngleDeg <= 0.5 && input.harnessShoulderAngleDeg >= maxDownDeg;
  clauses.push({
    id: 'ncr-harness-angle',
    section: 'Seats & Harnesses',
    clauseRef: 'NCR Ch.7 App.7',
    title: `Harness Shoulder Strap Angle (${input.fhrInUse ? 'FHR / HANS Active' : 'Non-FHR'})`,
    measured: `${input.harnessShoulderAngleDeg > 0 ? '+' : ''}${input.harnessShoulderAngleDeg.toFixed(1)}° from horizontal`,
    requirement: input.fhrInUse
      ? '0° to -20° below horizontal (never angled upwards)'
      : '0° to -45° below horizontal (max -20° recommended with FHR)',
    status: shoulderOk ? 'pass' : 'fail',
    detail: shoulderOk
      ? 'Shoulder harness straps drop cleanly within NCR Ch.7 App.7 angular limits.'
      : input.harnessShoulderAngleDeg > 0.5
        ? 'Shoulder straps angle UPWARDS above shoulder slot — strictly prohibited.'
        : `Downward angle exceeds ${input.fhrInUse ? '-20° FHR/HANS' : '-45°'} NCR Ch.7 App.7 maximum.`,
  });

  // 8. Seat Mount Area & Harness Anchor Bolts (Ch. 7 App. 7)
  const seatAndBoltsOk = input.seatMountAreaCm2 >= 40 && input.harnessBoltSpec !== 'non-compliant';
  clauses.push({
    id: 'ncr-seat-bolts',
    section: 'Seats & Harnesses',
    clauseRef: 'NCR Ch.7 App.7',
    title: 'Seat Counterplate Contact Area & Harness Bolts',
    measured: `Seat ${input.seatMountAreaCm2} cm²/pt · Bolts: ${input.harnessBoltSpec.toUpperCase()}`,
    requirement: '≥ 40 cm² contact/counterplate per seat point; 7/16" UNF or M12 (8.8) harness bolts',
    status: seatAndBoltsOk ? 'pass' : 'fail',
    detail: seatAndBoltsOk
      ? 'Seat mounting counterplate area and safety belt anchor bolt specification comply with App.7.'
      : 'Seat mount contact area must be ≥ 40 cm² per point and harness bolts must be ≥ 7/16" UNF or M12 (Gr 8.8).',
  });

  // 9. Master Electrical Cut-Off Switch & Triangle (Ch. 7 App. 5)
  const killOk =
    input.masterSwitchIsolatesAllExceptExtinguisher && input.masterSwitchTriangleBaseCm >= 12;
  clauses.push({
    id: 'ncr-master-switch',
    section: 'Electrical & Rain Light',
    clauseRef: 'NCR Ch.7 App.5',
    title: 'Master Electrical Cut-Off & 12 cm Triangle Decal',
    measured: `${input.masterSwitchIsolatesAllExceptExtinguisher ? 'Isolates all non-fire circuits' : 'Incomplete isolation'} · ${input.masterSwitchTriangleBaseCm} cm decal`,
    requirement: 'Isolates all circuits (except fire ext.) · Red spark on white-edged blue triangle ≥ 12 cm base',
    status: killOk ? 'pass' : 'fail',
    detail: killOk
      ? 'Master circuit breaker & external 12 cm identification triangle satisfy Ch.7 App.5.'
      : 'Ensure circuit breaker kills engine/alternator/battery (preserving fire extinguisher only) with ≥ 12 cm ON/OFF blue triangle.',
  });

  // 10. Rearward-Facing Red Warning Light (Ch. 7 App. 5 Art. 6)
  const rainAreaOk =
    input.rainLightType === 'fia-8874-led' ||
    (input.rainLightAreaCm2 >= 20 && input.rainLightAreaCm2 <= 40) ||
    (input.rainLightAreaCm2 >= 50 && input.rainLightEuLens);
  const rainPosOk = input.rainLightDualSymmetric || input.rainLightCenterOffsetMm <= 100;
  const rainOk = input.rainLightType !== 'none' && rainAreaOk && rainPosOk;
  clauses.push({
    id: 'ncr-rain-light',
    section: 'Electrical & Rain Light',
    clauseRef: 'NCR Ch.7 App.5 Art.6',
    title: 'Rearward-Facing Red Warning Light',
    measured: `${input.rainLightType} · ${input.rainLightAreaCm2} cm² · ${input.rainLightDualSymmetric ? 'Dual symmetric' : `±${input.rainLightCenterOffsetMm} mm CL`}`,
    requirement: 'FIA 8874 LED or ≥21 W (20–40 cm² or ≥50 cm² EU); within 100 mm of centerline (or dual)',
    status: rainOk ? 'pass' : isRaceOrRally ? 'fail' : 'warn',
    detail: rainOk
      ? 'Rear high-intensity red warning light spec and centerline offset comply with App.5 Art.6.'
      : 'Verify ≥ 21 W bulb with 20–40 cm² area (or ≥50 cm² EU lens / FIA 8874 LED) mounted ≤ 100 mm from centerline.',
  });

  // 11. Fire Extinguisher & 24-Month Service (Ch. 7 App. 6)
  const isPlumbed =
    input.extinguisherType === 'plumbed-fia-8865' ||
    input.extinguisherType === 'plumbed-list16-52';
  const serviceOk = input.extinguisherServiceMonthsAgo <= 24;
  const extStatus: MsukNcrClauseResult['status'] =
    input.extinguisherType === 'none' || !serviceOk
      ? 'fail'
      : isRaceOrRally && !isPlumbed
        ? 'warn'
        : 'pass';
  clauses.push({
    id: 'ncr-fire-extinguisher',
    section: 'Fire Suppression',
    clauseRef: 'NCR Ch.7 App.6',
    title: 'Fire Extinguisher Homologation & 24-Month Service',
    measured: `${input.extinguisherType} · Serviced ${input.extinguisherServiceMonthsAgo} mo ago`,
    requirement: isRaceOrRally
      ? 'Plumbed FIA 8865-2015 / List 16/52 recommended/req; service ≤ 24 months'
      : 'Min 2.4 L AFFF / 2.0 kg handheld or FIA 8865 plumbed; service ≤ 24 months',
    status: extStatus,
    detail:
      input.extinguisherType === 'none'
        ? 'No compliant fire extinguisher fitted.'
        : !serviceOk
          ? `Last service (${input.extinguisherServiceMonthsAgo} months) exceeds 24-month validity window.`
          : isRaceOrRally && !isPlumbed
            ? 'Handheld 2.4L AFFF / 2.0kg meets minimum handheld spec — check Championship Regs as Race/Stage Rally normally mandate plumbed FIA 8865 / List 16-52.'
            : 'Fire suppression system & service date within NCR Ch.7 App.6 limits (ensure armed before track/stage entry).',
  });

  // 12. Oil Breather Catch Tank Capacity (Ch. 7 App. 4 / Tech Regs)
  const reqCatchLitres = input.engineCapacityCc > 2000 ? 3.0 : 2.0;
  const catchOk = input.catchTankLitres >= reqCatchLitres && input.catchTankTranslucent;
  clauses.push({
    id: 'ncr-catch-tank',
    section: 'Towing & Fluid Systems',
    clauseRef: 'NCR Ch.7 / Tech Oil Regs',
    title: 'Oil Breather Catch Tank Capacity & Inspection',
    measured: `${input.catchTankLitres.toFixed(1)} L (${input.engineCapacityCc} cc engine) · ${input.catchTankTranslucent ? 'Translucent/Sight' : 'Opaque'}`,
    requirement: `≥ ${reqCatchLitres.toFixed(1)} L (${input.engineCapacityCc > 2000 ? '> 2000 cc' : '≤ 2000 cc'} engine) · Translucent or sight window`,
    status: catchOk ? 'pass' : 'fail',
    detail: catchOk
      ? `Catch tank volume (${input.catchTankLitres.toFixed(1)} L) meets ${reqCatchLitres.toFixed(1)} L threshold with visible level check.`
      : `Engine ${input.engineCapacityCc} cc requires ≥ ${reqCatchLitres.toFixed(1)} L translucent/sight-gauge breather catch tank.`,
  });

  // 13. Towing Eyes (≥ 60 mm ID) & Dual Throttle Return Springs
  const towAndThrottleOk =
    input.frontTowEyeIdMm >= 60 &&
    input.rearTowEyeIdMm >= 60 &&
    input.towEyesContrastingMarked &&
    input.dualThrottleReturnSprings;
  clauses.push({
    id: 'ncr-tow-throttle',
    section: 'Towing & Fluid Systems',
    clauseRef: 'NCR Ch.7 General Tech',
    title: 'Towing Eyes (≥ 60 mm ID) & Dual Throttle Springs',
    measured: `F Ø${input.frontTowEyeIdMm} mm / R Ø${input.rearTowEyeIdMm} mm (${input.towEyesContrastingMarked ? 'Marked' : 'Unmarked'}) · Dual springs: ${input.dualThrottleReturnSprings ? 'Yes' : 'No'}`,
    requirement: 'Front & Rear ≥ 60 mm internal dia, contrasting TOW mark; dual throttle springs',
    status: towAndThrottleOk ? 'pass' : 'fail',
    detail: towAndThrottleOk
      ? 'Front/rear 60 mm recovery eyes and dual independent throttle return springs verified.'
      : 'Ensure both front & rear tow eyes have ≥ 60 mm ID, high-visibility contrasting TOW markings, and dual throttle return springs.',
  });

  const passCount = clauses.filter((c) => c.status === 'pass').length;
  const warnCount = clauses.filter((c) => c.status === 'warn').length;
  const failCount = clauses.filter((c) => c.status === 'fail').length;
  const overallVerdict: MsukNcrAuditReport['overallVerdict'] =
    failCount > 0 ? 'NON-COMPLIANT' : warnCount > 0 ? 'ADVISORIES TO VERIFY' : 'SCRUTINEERING READY';

  return {
    edition: 'Motorsport UK NCR 2026 Edition 5',
    discipline: input.discipline,
    clauses,
    passCount,
    warnCount,
    failCount,
    overallVerdict,
  };
}

export function extractMsukCageMetrics(
  cageInput: CageAssemblyInput,
  cageResult: CageAssemblyResult | null,
  unit: UnitSystem
): Partial<MsukNcrAuditInput> {
  const toMm = (v: number) => (unit === 'in' ? v * 25.4 : v);
  const primaryMat = getMaterialById(cageInput.primarySpec.materialId);
  const isUnalloyedCds =
    primaryMat.id === 'cds-e355' || primaryMat.id === 'mild-steel-a36';

  const members = cageResult?.members ?? [];
  const hasMainHoop = members.some((m) => m.spec.role === 'hoop');
  const hasDiagonal = members.some(
    (m) => m.spec.role === 'brace' && m.spec.name.toLowerCase().includes('diagonal')
  );
  const hasDoorBars = members.some((m) => m.spec.role === 'door-bar');
  const hasRoofBrace = members.some(
    (m) =>
      m.spec.role === 'brace' &&
      (m.spec.name.toLowerCase().includes('roof') ||
        (m.spec.nodeIds.some((id) => id === 'FTL' || id === 'FTR') &&
          m.spec.nodeIds.some((id) => id === 'TML' || id === 'TMR')))
  );

  let minRearAngleDeg: number | null = null;
  for (const rs of members) {
    if (rs.spec.role !== 'rear-strut' || rs.points3D.length < 2) continue;
    const p0 = rs.points3D[0];
    const p1 = rs.points3D[rs.points3D.length - 1];
    const horiz = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const vert = Math.abs(p1.z - p0.z);
    const angDeg = (Math.atan2(horiz, Math.max(1e-3, vert)) * 180) / Math.PI;
    minRearAngleDeg = minRearAngleDeg === null ? angDeg : Math.min(minRearAngleDeg, angDeg);
  }

  const bentMain = members.filter(
    (m) =>
      m.spec.kind === 'bent' &&
      m.bends.length > 0 &&
      m.spec.role !== 'suspension' &&
      m.spec.role !== 'chassis-rail'
  );
  const minClrRatio =
    bentMain.length > 0
      ? bentMain.reduce((minR, m) => {
          const od = Math.max(1e-3, m.spec.outerDiameter);
          return Math.min(minR, (m.bends[0]?.clr ?? m.spec.clr) / od);
        }, Infinity)
      : 3.1;
  const maxOvalPct =
    bentMain.length > 0
      ? bentMain.reduce((mx, m) => Math.max(mx, m.tubeResult?.estimatedOvalizationPct ?? 0), 0)
      : 5.0;

  return {
    primaryTubeOdMm: Number(toMm(cageInput.primarySpec.outerDiameter).toFixed(2)),
    primaryTubeWallMm: Number(toMm(cageInput.primarySpec.wallThickness).toFixed(2)),
    secondaryTubeOdMm: Number(toMm(cageInput.secondarySpec.outerDiameter).toFixed(2)),
    secondaryTubeWallMm: Number(toMm(cageInput.secondarySpec.wallThickness).toFixed(2)),
    tubeMinYieldMPa: primaryMat.yieldMPa,
    isUnalloyedCds,
    minBendClrRatio: Number(minClrRatio.toFixed(2)),
    maxOvalizationPct: Number(maxOvalPct.toFixed(1)),
    ...(minRearAngleDeg !== null ? { backstayAngleDeg: Number(minRearAngleDeg.toFixed(1)) } : {}),
    ...(members.length > 0
      ? { hasMainHoop, hasDiagonal, hasRoofBrace, hasDoorBars }
      : {}),
  };
}

