import { describe, expect, it } from 'vitest';
import {
  buildAngleCompensationTable,
  calculateRotarySpringbackPhysics,
  calculateTubeSectionProperties,
} from '../rotaryDieSpringbackMath';
import { getMaterialById } from '../../data/materials';
import { calculateTubeBend } from '../tubeBendMath';
import { calculateSheetBend } from '../sheetBendMath';
import {
  calculateIntakePlenum,
  createDefaultIntakePlenumInput,
} from '../customWorkshopMathA';
import {
  calculateWheelTubSweeper,
  createDefaultWheelTubSweeperInput,
} from '../customWorkshopMathB';
import {
  calculateCoiloverShockMount,
  calculateSteeringColumnUJoint,
  COILOVER_PRESETS,
  STEERING_COLUMN_PRESETS,
} from '../chassisHardwareMath';
import { calculatePulleyBeltDrive } from '../engineSwapMath';
import { calculateConeTransition } from '../raceRallyExtendedMath';
import { calculateBrakeThermal, calculateDamperDyno } from '../raceRallyExtendedMath2';
import { calculateThreadData } from '../engineeringRefMath';
import { calculatePanelForming, createDefaultPanelFormingInput } from '../panelFormingMath';
import { calculateExtendedToolMaking } from '../toolMakingExtendedMath';
import { createDefaultToolMakingInput } from '../toolMakingMath';
import { SheetBendInput, TubeBendInput } from '../../types/engineering';

describe('Analytical Math Audit Regression Suite', () => {
  it('rotaryDieSpringbackMath: matches pure elastic curvature recovery without double-counting springbackFactor and uses relaxed CLR for chord length', () => {
    const od = 44.45;
    const wall = 2.6;
    const clr = 140;
    const mat = getMaterialById('chromoly-4130'); // E=205 GPa, yield=460 MPa, springbackFactor=1.45
    const section = calculateTubeSectionProperties(od, wall);
    const sb = calculateRotarySpringbackPhysics(section, clr, mat, 1.0, 0);

    // Exact hollow tube Zp / I = (16/3) * (Ro^3 - Ri^3) / (pi * (Ro^4 - Ri^4))
    const ro = od / 2;
    const ri = ro - wall;
    const I = (Math.PI / 4) * (Math.pow(ro, 4) - Math.pow(ri, 4));
    const Zp = (4 / 3) * (Math.pow(ro, 3) - Math.pow(ri, 3));
    const expectedSbPerDeg = ((mat.yieldMPa * Zp) / (mat.elasticModulusGPa * 1000 * I)) * clr;

    // 4130 chromoly 44.45x2.6 on 140 CLR: exact elastic-perfectly-plastic recovery = ~1.716 deg at 90 deg (NOT inflated 1.45x)
    expect(sb.theoreticalSpringbackPerDeg).toBeCloseTo(expectedSbPerDeg, 4);
    expect(sb.theoreticalSpringbackPerDeg * 90).toBeCloseTo(1.72, 1);

    // Table chord length must use relaxed spring-open radius, not die CLR
    const table = buildAngleCompensationTable(clr, sb, [90]);
    const expectedRelaxedChord = 2 * sb.springOpenRadiusMm * Math.sin(Math.PI / 4);
    expect(table[0].chordLengthMm).toBeCloseTo(expectedRelaxedChord, 1);
  });

  it('tubeBendMath: maintains exact metric/inch parity for small tubes (< 1.0 in OD) and avoids double-counting springbackFactor', () => {
    const mmInput: TubeBendInput = {
      materialId: 'chromoly-4130',
      shape: 'round',
      outerDiameter: 19.05, // 0.75"
      widthPerp: 19.05,
      wallThickness: 1.651, // 0.065"
      centerlineRadius: 57.15, // 2.25"
      mandrelType: 'none',
      trailingStraight: 152.4,
      bends: [{ id: 'b1', straightBefore: 152.4, bendAngle: 90, rotationDeg: 0 }],
    };
    const inInput: TubeBendInput = {
      ...mmInput,
      outerDiameter: 0.75,
      widthPerp: 0.75,
      wallThickness: 0.065,
      centerlineRadius: 2.25,
      trailingStraight: 6.0,
      bends: [{ id: 'b1', straightBefore: 6.0, bendAngle: 90, rotationDeg: 0 }],
    };

    const mmRes = calculateTubeBend(mmInput, 'mm');
    const inRes = calculateTubeBend(inInput, 'in');

    // D-ratio, D/t ratio, and springback must match identically between mm and in for 3/4" tube!
    expect(inRes.clrOverDRatio).toBeCloseTo(mmRes.clrOverDRatio, 2);
    expect(inRes.dOverTRatio).toBeCloseTo(mmRes.dOverTRatio, 2);
    expect(inRes.bends[0].springbackDeg).toBeCloseTo(mmRes.bends[0].springbackDeg, 2);
    expect(inRes.bends[0].overbendAngleDeg).toBeCloseTo(mmRes.bends[0].overbendAngleDeg, 2);
  });

  it('sheetBendMath: follows Gardiner (1957) plane-strain springback without double-multiplying springbackFactor', () => {
    const mat = getMaterialById('chromoly-4130');
    const input: SheetBendInput = {
      materialId: 'chromoly-4130',
      customUtsMPa: mat.utsMPa,
      customYieldMPa: mat.yieldMPa,
      customModulusGPa: mat.elasticModulusGPa,
      thickness: 2.0,
      insideRadius: 2.0,
      bendWidth: 100,
      process: 'air',
      kFactorMode: 'manual',
      manualKFactor: 0.4,
      vDieOpening: 16,
      autoVDie: true,
      dimensionRef: 'outside',
      springbackScale: 1.0,
      flanges: [
        { id: 'f1', length: 50, bendAngle: 90, direction: 'up' },
        { id: 'f2', length: 50, bendAngle: 90, direction: 'up' },
      ],
    };

    const res = calculateSheetBend(input, 'mm');
    const rn = 2.0 + res.effectiveKFactor * 2.0;
    const ePrime = (mat.elasticModulusGPa * 1000) / (1 - 0.3 * 0.3);
    const x = (mat.yieldMPa * rn) / (ePrime * 2.0);
    const ks = 1 - 3 * x + 4 * x * x * x;
    const expectedSb = 90 * (1 / ks - 1);
    expect(res.bends[0].springbackDeg).toBeCloseTo(expectedSb, 1);
  });

  it('customWorkshopMathA: intake plenum uses exact quarter-wave 4L acoustic reflection (divisor 24)', () => {
    const input = createDefaultIntakePlenumInput();
    const res = calculateIntakePlenum(input);
    // Default 2.0L 7600 RPM 3rd harmonic should be ~309 mm (not 617 mm)
    expect(res.totalTunedLengthMm).toBeGreaterThan(280);
    expect(res.totalTunedLengthMm).toBeLessThan(340);
  });

  it('customWorkshopMathB: wheel tub sweeper uses signed camber direction (negative tilts top inward, positive tilts outward)', () => {
    const base = createDefaultWheelTubSweeperInput();
    const negRes = calculateWheelTubSweeper({ ...base, staticCamberDeg: -3.0, camberGainDegPer100Mm: 0 });
    const posRes = calculateWheelTubSweeper({ ...base, staticCamberDeg: +3.0, camberGainDegPer100Mm: 0 });
    // Negative camber must require MORE inward tub clearance than positive camber
    expect(negRes.sweptInnerMaxFromHubMm).toBeGreaterThan(posRes.sweptInnerMaxFromHubMm);
  });

  it('chassisHardwareMath: concentric coilover spring compresses 1:1 with shock travel and U-joint deducts 82 - 2*engage', () => {
    const coilPreset = COILOVER_PRESETS['double-wishbone-front'];
    const coilRes = calculateCoiloverShockMount(coilPreset);
    const expectedFullBumpLen =
      coilPreset.springFreeLengthMm -
      coilPreset.springPreloadMm -
      coilRes.shockDroopUsedMm -
      coilRes.shockBumpUsedMm;
    expect(coilRes.springLengthAtFullBumpMm).toBeCloseTo(expectedFullBumpLen, 3);

    const steerPreset = STEERING_COLUMN_PRESETS['2joint-rack-swap'];
    const steerRes = calculateSteeringColumnUJoint(steerPreset);
    const expectedDeduct = 82 - 2 * steerPreset.yokeSocketEngageMm;
    expect(steerRes.upperShaftCutLenMm).toBeCloseTo(steerRes.upperShaftC2CMm - expectedDeduct, 3);
  });

  it('engineSwapMath: 2-pulley drive uses exact external tangent wrap angles and open-belt length formula', () => {
    const d1 = 160;
    const d2 = 80;
    const C = 250;
    const res = calculatePulleyBeltDrive({
      presetName: 'Test 2-Pulley',
      engineRedlineRpm: 7000,
      beltType: '6pk-serpentine',
      tensionerTakeupMm: 20,
      pulleys: [
        { id: 'crank', label: 'Crank', xMm: 0, yMm: 0, diaMm: d1, maxSafeRpm: 8000, isCrank: true },
        { id: 'alt', label: 'Alt', xMm: C, yMm: 0, diaMm: d2, maxSafeRpm: 18000 },
      ],
    });

    const r1 = d1 / 2;
    const r2 = d2 / 2;
    const beta = Math.asin((r1 - r2) / C);
    const expectedWrap1Deg = ((Math.PI + 2 * beta) * 180) / Math.PI;
    const expectedWrap2Deg = ((Math.PI - 2 * beta) * 180) / Math.PI;
    const expectedLength =
      2 * Math.sqrt(C * C - (r1 - r2) * (r1 - r2)) +
      Math.PI * (r1 + r2) +
      2 * (r1 - r2) * beta;

    expect(res.pulleyResults[0].wrapAngleDeg).toBeCloseTo(expectedWrap1Deg, 2);
    expect(res.pulleyResults[1].wrapAngleDeg).toBeCloseTo(expectedWrap2Deg, 2);
    expect(res.pulleyResults[0].wrapAngleDeg + res.pulleyResults[1].wrapAngleDeg).toBeCloseTo(360, 2);
    expect(res.nominalBeltLengthMm).toBeCloseTo(expectedLength, 2);
  });

  it('raceRallyExtendedMath: cone frustum flat bounding height equals R1 - R2*cos(theta/2) for theta <= 180 deg', () => {
    const res = calculateConeTransition({
      presetId: 'custom',
      bigDiaMm: 100,
      smallDiaMm: 50,
      heightMm: 120,
      thicknessMm: 1.5,
      weldSeamAllowanceMm: 0,
      materialDensityKgM3: 8000,
    });
    expect(res.sectorAngleDeg).toBeLessThan(180);
    const halfRad = (res.sectorAngleDeg * Math.PI) / 360;
    const expectedHeight = res.apexLargeRadiusMm - res.apexSmallRadiusMm * Math.cos(halfRad);
    expect(res.flatBoundingHeightMm).toBeCloseTo(expectedHeight, 2);
  });

  it('raceRallyExtendedMath2: brake peak power uses exact m*a*v1 for partial stops and progressive damper is continuous at vKnee', () => {
    // Partial stop 200 -> 100 km/h at 1.2G with 1000 kg car
    const brakeRes = calculateBrakeThermal({
      vehicleMassKg: 1000,
      initialSpeedKmh: 200,
      finalSpeedKmh: 100,
      frontBrakeBiasPct: 70,
      decelerationG: 1.2,
      frontRotorMassKg: 6.5,
      frontRotorDiaMm: 330,
      frontRotorThickMm: 32,
      frontRotorType: 'curved-vane',
      initialRotorTempC: 120,
    });
    const v1 = 200 / 3.6;
    const expectedPeakKw = (1000 * (1.2 * 9.81) * v1) / 1000;
    expect(brakeRes.peakBrakingPowerKw).toBeCloseTo(expectedPeakKw, 1);

    // Progressive damper at v = vKnee must match linear force C * vKnee
    const kneeMps = (2 * 25.4) / 1000; // exactly 2 in/s sample point
    const linearRes = calculateDamperDyno({
      cornerSprungMassKg: 260,
      wheelRateNmm: 35,
      motionRatio: 0.9,
      reboundDampingRatioPct: 68,
      bumpDampingRatioPct: 32,
      kneeVelocityMps: kneeMps,
      pistonCurveType: 'linear',
    });
    const progRes = calculateDamperDyno({
      cornerSprungMassKg: 260,
      wheelRateNmm: 35,
      motionRatio: 0.9,
      reboundDampingRatioPct: 68,
      bumpDampingRatioPct: 32,
      kneeVelocityMps: kneeMps,
      pistonCurveType: 'progressive',
    });
    const linAt2 = linearRes.points.find((p) => p.velocityInSec === 2)!;
    const progAt2 = progRes.points.find((p) => p.velocityInSec === 2)!;
    expect(progAt2.reboundForceN).toBe(linAt2.reboundForceN);
    expect(progAt2.bumpForceN).toBe(linAt2.bumpForceN);
    // Above knee, progressive force must exceed linear force
    const linAt10 = linearRes.points.find((p) => p.velocityInSec === 10)!;
    const progAt10 = progRes.points.find((p) => p.velocityInSec === 10)!;
    expect(progAt10.reboundForceN).toBeGreaterThan(linAt10.reboundForceN);
  });

  it('engineeringRefMath: uses ASME B1.1 0.9743*P for Unified UNC/UNF tensile stress area', () => {
    const res = calculateThreadData({
      series: 'unc',
      threadId: 'unc-1/2-13',
      engagementPct: 75,
      customWireDiaMm: 0,
    });
    const expectedDStress = res.spec.majorMm - 0.9743 * res.spec.pitchMm;
    const expectedAs = (Math.PI / 4) * expectedDStress * expectedDStress;
    expect(res.tensileStressAreaMm2).toBeCloseTo(expectedAs, 1);
  });

  it('panelFormingMath: computes exact geometric hole-flanging hoop strain (2*h*tan(alpha/2)/D0)', () => {
    const input = {
      ...createDefaultPanelFormingInput('mm'),
      dimpleHoleDia: 50.8,
      dimpleDepth: 6.35,
      dimpleFlareAngleDeg: 37,
    };
    const res = calculatePanelForming(input, 'mm');
    const expectedStrainPct =
      ((2 * 6.35 * Math.tan((37 * Math.PI) / 360)) / 50.8) * 100;
    expect(res.dimpleHoopStrainPct).toBeCloseTo(expectedStrainPct, 1);
  });

  it('toolMakingExtendedMath: V-block tube saddle protractor computes exact tangent chord D*cos(V/2)', () => {
    const base = createDefaultToolMakingInput('mm');
    const res = calculateExtendedToolMaking(
      {
        ...base,
        toolId: 'tube-saddle-protractor',
        extParams: {
          minTubeOdMm: 20,
          maxTubeOdMm: 60,
          vAngleDeg: 60,
          dialRingDiaMm: 96,
          scribeReachMm: 80,
          clockTargetDeg: 90,
          clampStyle: 'chain-strap',
        },
      },
      'mm'
    );
    // For D=20 mm, V=60 deg: minContactWidth = 20 * cos(30 deg) = 17.3 mm (not 20 * sin(30 deg) = 10.0 mm)
    expect(res.warnings.join(' ')).not.toContain('approaches minimum tube tangent span');
  });
});
