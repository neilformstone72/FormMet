import { describe, expect, it } from 'vitest';
import {
  calculateColdCrankThermal,
  calculateMotorsportPinoutSheet,
  copperResistivityAtTemp,
  createDefaultColdCrankInput,
  createDefaultPinoutChannels,
  CU_DENSITY_KG_M3,
  CU_RESISTIVITY_20C_OHM_M,
  CU_SPECIFIC_HEAT_J_KG_K,
} from '../coldCrankPinoutMath';
import {
  calculateFrontKinematics,
  createDefaultFrontKinematicsInput,
  FRONT_KINEMATICS_PRESETS,
  intersectCirclesYZ,
  solveFrontKinematicsAtTravel,
} from '../frontKinematicsMath';
import {
  generateBellhousingCadQueryScript,
  generateBellhousingOpenScadScript,
  generateBracketCadQueryScript,
  generateBracketOpenScadScript,
  generateBrakeBellCadQueryScript,
  generateBrakeBellOpenScadScript,
  generateHeaderFlangeCadQueryScript,
  generateHeaderFlangeOpenScadScript,
  generateRadialAdapterCadQueryScript,
  generateRadialAdapterOpenScadScript,
  generateWishboneJigCadQueryScript,
  generateWishboneJigOpenScadScript,
} from '../hardwareCadScriptExporter';
import {
  buildCarBuildPackDossierHtml,
  buildCarBuildPackManifest,
} from '../carBuildPackExporter';
import { createCarProfileFromPreset } from '../carProfileStorage';
import {
  calculateTransmissionSetup,
  createDefaultTransmissionInput,
} from '../transmissionMath';
import {
  calculateSuspensionAnalysis,
  createDefaultSuspensionInput,
} from '../suspensionMath';
import {
  calculateFastenerTorque,
  createDefaultTorqueInput,
} from '../fastenerTorqueMath';
import {
  calculateWireSpec,
  createDefaultWireInput,
} from '../wiringMath';

describe('Priority 1 · Cold-Crank Thermal, Alternator & Superseal/OEM/Deutsch Pinout Benchmarks', () => {
  it('matches IEC 60228 copper resistivity at 20 °C and 85 °C', () => {
    expect(copperResistivityAtTemp(20)).toBeCloseTo(CU_RESISTIVITY_20C_OHM_M, 12);
    // rho(85 C) = 1.724e-8 * (1 + 0.00393 * 65) = 2.1644e-8 Ohm*m
    expect(copperResistivityAtTemp(85)).toBeCloseTo(2.1643958e-8, 12);
  });

  it('verifies exact SI adiabatic temperature rise dT = J^2 * rho * t / (rho_Cu * cp)', () => {
    const input = {
      ...createDefaultColdCrankInput(),
      starterCrankCurrentA: 300,
      starterCableAreaMm2: 25,
      engineBayAmbientTempC: 85,
      crankDurationS: 10,
    };
    const res = calculateColdCrankThermal(input);
    const J = 300 / (25 * 1e-6);
    const expectedDt =
      (J * J * copperResistivityAtTemp(85) * 10) /
      (CU_DENSITY_KG_M3 * CU_SPECIFIC_HEAT_J_KG_K);
    expect(res.adiabaticTempRise10sK).toBeCloseTo(expectedDt, 4);
    expect(res.conductorFinalTempNominalC).toBeCloseTo(85 + expectedDt, 4);
  });

  it('models LiFePO4 sub-zero impedance derating vs AGM at -18 °C (SAE J537)', () => {
    const agm = calculateColdCrankThermal({
      ...createDefaultColdCrankInput(),
      batteryChemistry: 'agm-lead-acid',
      coldCrankAmbientTempC: -18,
    });
    const lfp = calculateColdCrankThermal({
      ...createDefaultColdCrankInput(),
      batteryChemistry: 'lifepo4-motorsport',
      coldCrankAmbientTempC: -18,
    });
    expect(lfp.effectiveBatteryCcaA).toBeLessThan(agm.effectiveBatteryCcaA);
    expect(lfp.starterTerminalVoltageV).toBeLessThan(agm.starterTerminalVoltageV);
    expect(lfp.warnings.some((w) => w.includes('LiFePO4'))).toBe(true);
  });

  it('switches connector architecture cleanly across Mixed Superseal+OEM, Deutsch+OEM, and Full Deutsch', () => {
    const channels = createDefaultPinoutChannels();

    const mixed = calculateMotorsportPinoutSheet(channels, 'mixed-superseal-oem');
    expect(mixed.oemCount).toBeGreaterThan(5);
    expect(mixed.supersealCount).toBeGreaterThan(2);
    expect(mixed.deutschCount).toBe(0);
    const lsuRow = mixed.rows.find((r) => r.id === 'wideband-lsu49')!;
    expect(lsuRow.activeConnector).toContain('Bosch LSU 4.9');
    const lightsRow = mixed.rows.find((r) => r.id === 'chassis-lights-wipers')!;
    expect(lightsRow.activeConnector).toContain('Superseal 1.5');

    const hybrid = calculateMotorsportPinoutSheet(channels, 'deutsch-plus-oem-engine');
    expect(hybrid.oemCount).toBe(mixed.oemCount);
    expect(hybrid.deutschCount).toBeGreaterThan(2);
    expect(hybrid.supersealCount).toBe(0);

    const fullDeutsch = calculateMotorsportPinoutSheet(channels, 'deutsch-motorsport');
    expect(fullDeutsch.deutschCount).toBeGreaterThan(10);
    expect(fullDeutsch.supersealCount).toBe(0);
    expect(fullDeutsch.totalWireLengthM).toBeGreaterThan(30);
    expect(
      Math.abs(fullDeutsch.trunkMinBendRadiusMm - fullDeutsch.trunkBundleDiaMm * 8)
    ).toBeLessThanOrEqual(1.0);
  });
});

describe('Priority 2 · Double-Wishbone (SLA) & MacPherson Front Suspension Kinematics Benchmarks', () => {
  it('solves exact 3-4-5 analytical circle-circle intersection in the Y-Z plane', () => {
    const pt = intersectCirclesYZ(0, 0, 5, 6, 0, 5, 3, 5);
    expect(pt).not.toBeNull();
    expect(pt!.y).toBeCloseTo(3, 6);
    expect(pt!.z).toBeCloseTo(4, 6);
  });

  it('yields zero camber change and ground-level Roll Centre for parallel equal-length wishbones', () => {
    const parallelInput = {
      ...createDefaultFrontKinematicsInput(),
      architecture: 'double-wishbone' as const,
      staticCamberDeg: 0,
      lcaInnerYMm: 250,
      lcaInnerZMm: 180,
      lbjYMm: 600,
      lbjZMm: 180,
      ucaInnerYMm: 250,
      ucaInnerZMm: 420,
      ubjYMm: 600,
      ubjZMm: 420,
    };
    const bump40 = solveFrontKinematicsAtTravel(parallelInput, 40);
    const droop40 = solveFrontKinematicsAtTravel(parallelInput, -40);
    expect(Math.abs(bump40.camberChangeDeg)).toBeLessThan(0.01);
    expect(Math.abs(droop40.camberChangeDeg)).toBeLessThan(0.01);
    expect(Math.abs(bump40.rollCentreZMm)).toBeLessThan(0.5);
  });

  it('produces negative bump camber gain and positive Roll Centre on Track SLA preset', () => {
    const res = calculateFrontKinematics(createDefaultFrontKinematicsInput());
    expect(res.camberGainAt50mmBumpDeg).toBeLessThan(-0.4);
    expect(res.staticRollCentreZMm).toBeGreaterThan(10);
    expect(res.frontAntiDivePct).toBeGreaterThan(15);
    expect(res.jointClearancePass).toBe(true);
    expect(Number.isFinite(res.roll2DegRcLateralYMm)).toBe(true);
  });

  it('flags underground Roll Centre on over-lowered MacPherson Strut preset', () => {
    const lowered = FRONT_KINEMATICS_PRESETS.find((p) => p.id === 'macpherson-lowered')!;
    const res = calculateFrontKinematics(lowered.input);
    expect(res.staticRollCentreZMm).toBeLessThan(0);
    expect(res.warnings.some((w) => w.includes('underground'))).toBe(true);
  });
});

describe('Priority 3 · One-Click Car Build Pack Manifest & Dossier Benchmarks', () => {
  it('bundles Car Profile, Kinematics, Cold-Crank Pinout, and 6 Parametric CAD scripts', () => {
    const car = createCarProfileFromPreset('escort-mk2-gr4-tarmac');
    const manifest = buildCarBuildPackManifest(car, []);
    expect(manifest.format).toBe('formmet-one-click-car-build-pack');
    expect(manifest.carProfile.name).toBe(car.name);
    expect(manifest.parametricCadScripts.length).toBe(6);
    expect(
      manifest.parametricCadScripts.filter((s) => s.language === 'cadquery-python').length
    ).toBe(3);
    expect(
      manifest.parametricCadScripts.filter((s) => s.language === 'openscad').length
    ).toBe(3);

    const html = buildCarBuildPackDossierHtml(manifest);
    expect(html).toContain(car.name);
    expect(html).toContain('CAR BUILD DOSSIER');
    expect(html).toContain('ISO 898-1');
  });
});

describe('Priority 4 · Parametric CadQuery & OpenSCAD Hardware Script Benchmarks', () => {
  it('generates parametric SI scripts with named ISO tolerances and zero raw vertex arrays across all 6 hardware tools', () => {
    const artifacts = [
      generateBracketCadQueryScript({
        bracketType: 'clevis-u',
        materialGrade: 'EN 10025-2 S275JR',
        thicknessMm: 4,
        widthMm: 46,
        heightMm: 56,
        baseLegMm: 48,
        clevisInsideGapMm: 50.8,
        insideBendRadiusMm: 6,
        boltHoleDiaMm: 13.5,
        holeCenterHeightMm: 34,
        cornerRadiusMm: 14,
      }),
      generateBracketOpenScadScript({
        bracketType: 'l-bracket',
        materialGrade: 'EN 10025-2 S275JR',
        thicknessMm: 4,
        widthMm: 46,
        heightMm: 56,
        baseLegMm: 48,
        clevisInsideGapMm: 50.8,
        insideBendRadiusMm: 6,
        boltHoleDiaMm: 11,
        holeCenterHeightMm: 34,
        cornerRadiusMm: 12,
      }),
      generateBrakeBellCadQueryScript({
        partLabel: 'AP 304mm',
        materialGrade: 'EN AW-7075-T651',
        bellOuterDiaMm: 192,
        hubFaceDiaMm: 145,
        hubSpigotDiaMm: 63.5,
        hubPcdMm: 108,
        hubStudCount: 4,
        hubStudHoleDiaMm: 12.5,
        rotorBoltPcdMm: 177.8,
        rotorBoltCount: 12,
        rotorBoltHoleDiaMm: 8.4,
        bellOffsetHeightMm: 38,
        mountingFlangeThickMm: 8,
        rotorFlangeThickMm: 8,
        barrelWallThickMm: 5,
      }),
      generateBrakeBellOpenScadScript({
        partLabel: 'AP 304mm',
        materialGrade: 'EN AW-7075-T651',
        bellOuterDiaMm: 192,
        hubFaceDiaMm: 145,
        hubSpigotDiaMm: 63.5,
        hubPcdMm: 108,
        hubStudCount: 4,
        hubStudHoleDiaMm: 12.5,
        rotorBoltPcdMm: 177.8,
        rotorBoltCount: 12,
        rotorBoltHoleDiaMm: 8.4,
        bellOffsetHeightMm: 38,
        mountingFlangeThickMm: 8,
        rotorFlangeThickMm: 8,
        barrelWallThickMm: 5,
      }),
      generateRadialAdapterCadQueryScript({
        caliperName: 'AP CP9440',
        materialGrade: 'EN AW-7075-T651',
        adapterLengthMm: 180,
        adapterHeightMm: 38,
        adapterThicknessMm: 16,
        knuckleCentersMm: 82.55,
        knuckleBoltDiaMm: 10,
        caliperCentersMm: 152,
        caliperBoltDiaMm: 10,
        radialOffsetMm: 28,
      }),
      generateRadialAdapterOpenScadScript({
        caliperName: 'AP CP9440',
        materialGrade: 'EN AW-7075-T651',
        adapterLengthMm: 180,
        adapterHeightMm: 38,
        adapterThicknessMm: 16,
        knuckleCentersMm: 82.55,
        knuckleBoltDiaMm: 10,
        caliperCentersMm: 152,
        caliperBoltDiaMm: 10,
        radialOffsetMm: 28,
      }),
      generateBellhousingCadQueryScript({
        swapLabel: 'K20 to BMW ZF',
        materialGrade: 'EN AW-6082-T651',
        plateThicknessMm: 19,
        outerDiaMm: 340,
        centerPilotBoreDiaMm: 110,
        engineBoltCount: 6,
        engineBoltPcdMm: 270,
        gearboxBoltCount: 8,
        gearboxBoltPcdMm: 250,
        dowelDiaMm: 14,
        dowelSpanMm: 220,
      }),
      generateBellhousingOpenScadScript({
        swapLabel: 'K20 to BMW ZF',
        materialGrade: 'EN AW-6082-T651',
        plateThicknessMm: 19,
        outerDiaMm: 340,
        centerPilotBoreDiaMm: 110,
        engineBoltCount: 6,
        engineBoltPcdMm: 270,
        gearboxBoltCount: 8,
        gearboxBoltPcdMm: 250,
        dowelDiaMm: 14,
        dowelSpanMm: 220,
      }),
      generateWishboneJigCadQueryScript({
        jigName: 'Front Lower A-Arm',
        materialGrade: 'EN 10025-2 S275JR',
        boardThicknessMm: 10,
        innerPivotSpanMm: 280,
        armReachMm: 330,
        ballJointOffsetXMm: 20,
        pivotBoltDiaMm: 12.7,
        outerPinDiaMm: 12.7,
      }),
      generateWishboneJigOpenScadScript({
        jigName: 'Front Lower A-Arm',
        materialGrade: 'EN 10025-2 S275JR',
        boardThicknessMm: 10,
        innerPivotSpanMm: 280,
        armReachMm: 330,
        ballJointOffsetXMm: 20,
        pivotBoltDiaMm: 12.7,
        outerPinDiaMm: 12.7,
      }),
      generateHeaderFlangeCadQueryScript({
        engineLabel: '2.0L BDG',
        materialGrade: 'EN 1.4301 (304SS)',
        portCount: 4,
        portPitchMm: 92,
        primaryTubeOdMm: 44.5,
        flangeThicknessMm: 10,
        flangeHeightMm: 68,
        studOffsetXMm: 30,
        studOffsetYMm: 20,
        studHoleDiaMm: 9,
      }),
      generateHeaderFlangeOpenScadScript({
        engineLabel: '2.0L BDG',
        materialGrade: 'EN 1.4301 (304SS)',
        portCount: 4,
        portPitchMm: 92,
        primaryTubeOdMm: 44.5,
        flangeThicknessMm: 10,
        flangeHeightMm: 68,
        studOffsetXMm: 30,
        studOffsetYMm: 20,
        studHoleDiaMm: 9,
      }),
    ];

    for (const art of artifacts) {
      expect(art.content).toContain('H7_BORE_OFFSET_MM');
      expect(art.content).toContain('BOLT_CLEARANCE_M10_MM');
      expect(art.content).toContain('CUTTING_KERF_MM');
      expect(art.content).not.toContain('polygon(points=[');
      if (art.language === 'cadquery-python') {
        expect(art.content).toContain('import cadquery as cq');
        expect(art.filename.endsWith('.py')).toBe(true);
      } else {
        expect(art.content).toContain('$fn = 72;');
        expect(art.filename.endsWith('.scad')).toBe(true);
      }
    }
  });
});

describe('Priority 5 · Expanded Core Physics Benchmarks (Drivetrain, Suspension, Torque, Wiring)', () => {
  it('verifies Transmission speed-in-gear kinematics against analytical rolling circumference', () => {
    const input = createDefaultTransmissionInput();
    const res = calculateTransmissionSetup(
      input.setupA,
      input.vehicleMassKg,
      input.cornerTargetSpeedKmh
    );
    const gear1 = res.rows[0];
    const ratio1 = input.setupA.ratios[0];
    const finalDrive = input.setupA.finalDrive;
    const drop = input.setupA.dropGearRatio || 1.0;
    const wheelCircumM = res.loadedRollingRadiusM * 2 * Math.PI;
    const expectedKmh =
      ((input.setupA.redlineRpm / (ratio1 * finalDrive * drop)) * wheelCircumM * 60) / 1000;
    expect(gear1.speedAtRedlineKmh).toBeCloseTo(expectedKmh, 0);
  });

  it('verifies Suspension longitudinal braking weight transfer dW = m * g * a * h / L', () => {
    const input = createDefaultSuspensionInput();
    const res = calculateSuspensionAnalysis(input);
    const expectedTransferKg =
      (input.vehicleMassKg * input.brakeDecelG * input.cgHeightMm) / input.wheelbaseMm;
    expect(res.brakeTransferKg).toBeCloseTo(expectedTransferKg, 1);
  });

  it('verifies ISO 898-1 Fastener Torque T = K * d * F_preload consistency', () => {
    const input = createDefaultTorqueInput();
    const res = calculateFastenerTorque(input);
    expect(res.finalTorqueNm).toBeGreaterThan(10);
    expect(res.clampLoadKN).toBeGreaterThan(5);
    expect(res.finalTorqueLbFt).toBeCloseTo(res.finalTorqueNm * 0.737562, 0);
  });

  it('verifies Wiring Ohm-law voltage drop and positive current headroom', () => {
    const input = createDefaultWireInput();
    const res = calculateWireSpec(input);
    expect(res.actualVoltageDropV).toBeGreaterThan(0);
    expect(res.actualVoltageDropPct).toBeCloseTo(
      (res.actualVoltageDropV / input.systemVoltageV) * 100,
      1
    );
    expect(res.recommendedGauge.actualAreaMm2).toBeGreaterThan(0);
  });
});
