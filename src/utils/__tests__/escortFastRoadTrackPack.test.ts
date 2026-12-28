import { describe, expect, it } from 'vitest';
import {
  applyCarProfileToEngineeringRefs,
  applyCarProfileToTransmission,
  createCarProfileFromPreset,
  estimateTireRadiusMm,
} from '../carProfileStorage';
import { createDefaultTransmissionInput } from '../transmissionMath';
import { createDefaultEngineeringRefState } from '../engineeringRefMath';
import {
  calculateBrakeBias,
  calculateRideArbCorners,
  createDefaultRaceRallyRefState,
} from '../raceRallyRefMath';
import { createDefaultExtendedRaceRallyState } from '../raceRallyExtendedMath';
import { createDefaultExtended2State } from '../raceRallyExtendedMath2';
import { calculateCageAssembly } from '../cageAssemblyMath';
import {
  buildCageGeometryFromTemplate,
  createDefaultEscortDimensions,
  createDefaultFiaPrimarySpec,
  createDefaultFiaSecondarySpec,
} from '../cageTemplates';
import { buildCageShopCutSheetPdfDoc } from '../cageShopCutSheetPdf';

describe('Escort Mk2 Fast Road & Dry Track End-to-End Pack', () => {
  it('syncs Escort Mk2 Fast Road & Dry Track car profile (BGH E8, 4.11, 195/50R15, 900 kg) into Transmission & Engineering Refs', () => {
    const profile = createCarProfileFromPreset('escort-mk2-fast-road-track');
    expect(profile.vehicleMassKg).toBe(900);
    expect(profile.tireWidthMm).toBe(195);
    expect(profile.tireAspectPct).toBe(50);
    expect(profile.wheelRimDiaIn).toBe(15);
    expect(profile.tireRadiusMm).toBe(estimateTireRadiusMm(195, 50, 15));
    expect(profile.tireRadiusMm).toBe(279);
    expect(profile.finalDrive).toBe(4.11);
    expect(profile.gearboxPresetId).toBe('bgh-type9-e8');

    const txSynced = applyCarProfileToTransmission(profile, createDefaultTransmissionInput());
    expect(txSynced.vehicleMassKg).toBe(900);
    expect(txSynced.setupA.presetId).toBe('bgh-type9-e8');
    expect(txSynced.setupA.ratios).toEqual([2.66, 1.75, 1.26, 1.0, 0.82]);
    expect(txSynced.setupA.finalDrive).toBe(4.11);
    expect(txSynced.setupA.tireWidthMm).toBe(195);
    expect(txSynced.setupA.tireAspectPct).toBe(50);
    expect(txSynced.setupA.rimDiaIn).toBe(15);

    const refsSynced = applyCarProfileToEngineeringRefs(profile, {
      handbook: createDefaultEngineeringRefState(),
      raceRally: createDefaultRaceRallyRefState(),
      extended: createDefaultExtendedRaceRallyState(),
      extended2: createDefaultExtended2State(),
    });
    expect(refsSynced.raceRally.gearbox.presetId).toBe('bgh-type9-e8');
    expect(refsSynced.raceRally.gearbox.ratios).toEqual([2.66, 1.75, 1.26, 1.0, 0.82]);
    expect(refsSynced.raceRally.brakes.tireRadiusMm).toBe(279);
    expect(refsSynced.raceRally.brakes.frontDiscDiaMm).toBe(285);
    expect(refsSynced.raceRally.brakes.rearDiscDiaMm).toBe(247);
    expect(refsSynced.raceRally.rideArb.flWeightKg + refsSynced.raceRally.rideArb.frWeightKg + refsSynced.raceRally.rideArb.rlWeightKg + refsSynced.raceRally.rideArb.rrWeightKg).toBe(900);
  });

  it('computes balanced front-first brake bias and race pedal effort for 285/247mm on 195/50R15', () => {
    const res = calculateBrakeBias({
      vehicleMassKg: 900,
      staticFrontPct: 52,
      cgHeightMm: 455,
      wheelbaseMm: 2400,
      tireRadiusMm: 279,
      pedalRatio: 5.5,
      pedalForceN: 400,
      balanceBarFrontPct: 50,
      frontMcDiaIn: 0.7,
      rearMcDiaIn: 0.75,
      frontPistonsPerSide: 2,
      frontPistonDiaMm: 38,
      frontDiscDiaMm: 285,
      frontPadMu: 0.46,
      rearPistonsPerSide: 1,
      rearPistonDiaMm: 38,
      rearDiscDiaMm: 247,
      rearPadMu: 0.42,
      targetDecelG: 1.1,
    });

    expect(res.idealFrontBiasAtTargetG).toBeCloseTo(72.85, 1);
    expect(res.actualFrontBiasPct).toBeCloseTo(74.5, 1);
    expect(res.lockupOrder).toBe('Balanced Near Threshold');
    expect(res.pedalForceFor1G_N).toBeGreaterThanOrEqual(280);
    expect(res.pedalForceFor1G_N).toBeLessThanOrEqual(450);
  });

  it('computes exact ride frequencies for Escort Fast Road & Track and Dry Track coilover rates', () => {
    const LB_IN_TO_N_MM = 0.175126835;
    const base = createDefaultRaceRallyRefState().rideArb;

    const dualUse = calculateRideArbCorners({
      ...base,
      flWeightKg: 234,
      frWeightKg: 234,
      rlWeightKg: 216,
      rrWeightKg: 216,
      unsprungFrontPerCornerKg: 32,
      unsprungRearPerCornerKg: 36,
      frontSpringNmm: Number((250 * LB_IN_TO_N_MM).toFixed(1)),
      rearSpringNmm: Number((225 * LB_IN_TO_N_MM).toFixed(1)),
      frontMotionRatio: 0.92,
      rearMotionRatio: 0.9,
    });
    expect(dualUse.frontRideFreqHz).toBeCloseTo(2.16, 2);
    expect(dualUse.rearRideFreqHz).toBeCloseTo(2.12, 2);
    expect(dualUse.crossWeightPct).toBeCloseTo(50.0, 2);

    const dryTrack = calculateRideArbCorners({
      ...base,
      flWeightKg: 234,
      frWeightKg: 234,
      rlWeightKg: 216,
      rrWeightKg: 216,
      unsprungFrontPerCornerKg: 32,
      unsprungRearPerCornerKg: 36,
      frontSpringNmm: Number((325 * LB_IN_TO_N_MM).toFixed(1)),
      rearSpringNmm: Number((275 * LB_IN_TO_N_MM).toFixed(1)),
      frontMotionRatio: 0.92,
      rearMotionRatio: 0.9,
    });
    expect(dryTrack.frontRideFreqHz).toBeCloseTo(2.46, 2);
    expect(dryTrack.rearRideFreqHz).toBeCloseTo(2.34, 2);
  });

  it('generates a multi-page Shop Tube Cut, Cope & Bend Sheet PDF for Escort Mk2 cage', () => {
    const dimensions = createDefaultEscortDimensions('mm');
    const primarySpec = createDefaultFiaPrimarySpec('mm');
    const secondarySpec = createDefaultFiaSecondarySpec('mm');
    const built = buildCageGeometryFromTemplate(
      'escort-gr4',
      dimensions,
      primarySpec,
      secondarySpec,
      'mm'
    );

    const input = {
      projectName: 'Escort Mk2 Fast Road & Track Cage',
      templateId: 'escort-gr4' as const,
      ruleStandard: 'msuk-ncr-2026' as const,
      dimensions,
      primarySpec,
      secondarySpec,
      nodes: built.nodes,
      members: built.members,
      stockStickLength: 6000,
      sawKerf: 3,
      weldGap: 0.5,
    };

    const result = calculateCageAssembly(input, 'mm');
    const doc = buildCageShopCutSheetPdfDoc(input, result, 'mm');

    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(3);
    const pdfStr = doc.output('datauristring');
    expect(pdfStr.startsWith('data:application/pdf')).toBe(true);
    expect(pdfStr.length).toBeGreaterThan(5000);
  });
});
