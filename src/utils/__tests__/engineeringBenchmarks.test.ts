import { describe, expect, it } from 'vitest';
import {
  calculateTurboSizing,
  createDefaultTurboSizingInput,
  ISO_2533_R_AIR_J_KG_K,
  ISO_2533_STD_PRESSURE_KPA,
  PSI_TO_KPA,
} from '../workshopProToolsMath';
import {
  calculateCoolingSizing,
  createDefaultCoolingSizingInput,
} from '../customWorkshopMathA';
import {
  calculateHeaderRunners,
  createHeaderRunnerPreset,
} from '../headerRunnerMath';
import {
  calculateBumpSteerAndShim,
  calculateCornerWeightSetup,
  createDefaultBumpSteerInput,
  createDefaultSetupForCar,
} from '../tracksideSetupMath';
import {
  calculateToolMaking,
  createDefaultToolMakingInput,
} from '../toolMakingMath';
import { getDefaultExtendedParams } from '../toolMakingExtendedMath';
import {
  DEFAULT_PARAMETRIC_TOLERANCES,
  generateToolMakingCadQueryScript,
  generateToolMakingOpenScadScript,
  getToolingAssumptionRows,
} from '../parametricCadScriptExporter';

describe('strict SI thermodynamics, pure-math separation & parametric CAD benchmarks', () => {
  it('defaults target gauge boost to 1.00 bar (100.0 kPa) in Turbo and Cooling calculators', () => {
    const turboDefault = calculateTurboSizing(createDefaultTurboSizingInput());
    expect(turboDefault.targetBoostKpa).toBeCloseTo(100.0, 1);
    const coolingDefault = createDefaultCoolingSizingInput();
    expect(coolingDefault.boostBar).toBeCloseTo(1.0, 2);
  });

  it('matches exact textbook ISO 2533 / SAE J1723 isentropic compressor & ideal-gas mass flow benchmark', () => {
    // Zero duct/IC drops, P_amb = 101.325 kPa, P_boost = 101.325 kPa => PR = 2.000 exactly
    const input = {
      ...createDefaultTurboSizingInput(),
      displacementL: 2.0,
      maxRpm: 6000,
      targetBoostPsi: ISO_2533_STD_PRESSURE_KPA / PSI_TO_KPA,
      volumetricEfficiencyPct: 100,
      intercoolerEfficiencyPct: 80,
      ambientTempC: 25.0,
      ambientPressureKpa: ISO_2533_STD_PRESSURE_KPA,
      intakeDropKpa: 0,
      icDropKpa: 0,
      compressorEfficiencyPct: 72,
      chargePipeWallMm: 1.6,
      chargePipeClrRatio: 1.5,
      verifiedParameters: true,
    };

    const res = calculateTurboSizing(input);

    // Analytical PR = 2.000
    expect(res.pressureRatio).toBeCloseTo(2.0, 3);

    // Analytical T2 = 298.15 * (1 + (2^(0.4/1.4) - 1) / 0.72) = 388.85 K (115.7 C)
    const expectedT2K = 298.15 * (1 + (Math.pow(2.0, 0.4 / 1.4) - 1) / 0.72);
    expect(res.compressorOutletTempK).toBeCloseTo(expectedT2K, 1);

    // Analytical T_ic = T2 - 0.80 * (T2 - T1) = 316.29 K
    const expectedTicK = expectedT2K - 0.8 * (expectedT2K - 298.15);
    expect(res.postIntercoolerTempK).toBeCloseTo(expectedTicK, 1);

    // Analytical rho = P_map / (R * T_ic) = 202650 / (287.058 * 316.29) = 2.232 kg/m^3
    const expectedRho = (202.65 * 1000) / (ISO_2533_R_AIR_J_KG_K * expectedTicK);
    expect(res.chargeAirDensityKgM3).toBeCloseTo(expectedRho, 2);

    // Analytical 4-stroke V_dot = 0.002 m^3 * (6000 / 120) * 1.0 = 0.1000 m^3/s
    expect(res.volumetricFlowM3S).toBeCloseTo(0.1, 4);
    expect(res.totalAirflowKgS).toBeCloseTo(0.1 * expectedRho, 3);

    // Verified guardrail clears default-assumption warning
    expect(res.parameterAssumptions.every((r) => r.source !== 'assumed')).toBe(true);
    expect(res.warnings.some((w) => /default assumptions/i.test(w))).toBe(false);

    // Altitude benchmark (2000 m ISA -> P_amb = 79.5 kPa): higher PR for same gauge boost
    const highAlt = calculateTurboSizing({ ...input, ambientPressureKpa: 79.5 });
    expect(highAlt.pressureRatio).toBeGreaterThan(res.pressureRatio);
    expect(highAlt.totalAirflowKgS).toBeLessThan(res.totalAirflowKgS);
  });

  it('enforces ASTM D3306 / SAE J1393 coolant flow and ISO 2533 ambient pressure in Cooling Sizing', () => {
    const base = createDefaultCoolingSizingInput();
    const res = calculateCoolingSizing({
      ...base,
      ambientPressureKpa: 101.325,
      coolantDeltaTK: 10.0,
      verifiedParameters: true,
    });

    // Analytical pump flow: Q_kW / (3.80 * 10.0) * 60
    const expectedLpm = (res.coolantHeatRejectKw / (3.8 * 10.0)) * 60;
    expect(res.recommendedPumpLpm).toBeCloseTo(expectedLpm, 3);
    expect(res.recommendedFanM3S).toBeGreaterThan(0.5);
    expect(res.parameterAssumptions.length).toBeGreaterThanOrEqual(5);
    expect(res.parameterAssumptions.every((r) => r.source !== 'assumed')).toBe(true);
  });

  it('executes decoupled pure headerRunnerMath & tracksideSetupMath cleanly without browser globals', () => {
    const headerCfg = createHeaderRunnerPreset('ford-bdg-4cyl');
    const headerRes = calculateHeaderRunners(headerCfg);
    expect(headerRes.runners.length).toBe(4);
    expect(headerRes.meanLengthMm).toBeGreaterThan(300);

    const setupIn = {
      ...createDefaultSetupForCar(),
      flKg: 250,
      frKg: 250,
      rlKg: 250,
      rrKg: 250,
    };
    const setupRes = calculateCornerWeightSetup(setupIn);
    expect(setupRes.totalMassKg).toBe(1000);
    expect(setupRes.crossWeightPct).toBeCloseTo(50.0, 2);
    expect(setupRes.wedgeKg).toBeCloseTo(0, 2);

    const bumpRes = calculateBumpSteerAndShim(createDefaultBumpSteerInput());
    expect(bumpRes.points.length).toBeGreaterThan(5);
    expect(bumpRes.optimalExcursionMm).toBeLessThanOrEqual(bumpRes.totalExcursionMm);
  });

  it('generates parametric CadQuery (.py) and OpenSCAD (.scad) tooling scripts with named ISO/DIN variables', () => {
    const customTol = {
      ...DEFAULT_PARAMETRIC_TOLERANCES,
      plateThicknessMm: 12.0,
      spindleClampClearanceMm: 0.2,
      bearingFitTolMm: 0.018,
      cuttingKerfMm: 0.25,
    };

    // Mini Mill parametric scripts
    const millInput = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'mini-mill' as const,
      extParams: getDefaultExtendedParams('mini-mill', 'mm'),
    };
    const millRes = calculateToolMaking(millInput, 'mm');
    const millCq = generateToolMakingCadQueryScript(millInput, millRes, customTol);
    const millScad = generateToolMakingOpenScadScript(millInput, millRes, customTol);

    expect(millCq.filename).toMatch(/-cadquery\.py$/);
    expect(millCq.content).toContain('import cadquery as cq');
    expect(millCq.content).toContain('SPINDLE_CLAMP_CLEARANCE_MM = 0.200');
    expect(millCq.content).toContain('BEARING_FIT_TOL_MM = 0.018');
    expect(millCq.content).toContain('BOLT_CLEARANCE_M8_MM = 9.00');
    expect(millCq.content).toContain('CUTTING_KERF_MM = 0.25');
    expect(millCq.content).toContain('CLAMP_PLATE_THICKNESS_MM = 12.00');

    expect(millScad.filename).toMatch(/-openscad\.scad$/);
    expect(millScad.content).toContain('spindle_clamp_clearance_mm = 0.200;');
    expect(millScad.content).toContain('bearing_fit_tol_mm         = 0.018;');
    expect(millScad.content).toContain('module mini_mill_spindle_clamp()');

    // Mini Lathe parametric scripts & assumption rows
    const latheInput = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'mini-lathe' as const,
      extParams: getDefaultExtendedParams('mini-lathe', 'mm'),
    };
    const latheRes = calculateToolMaking(latheInput, 'mm');
    const latheCq = generateToolMakingCadQueryScript(latheInput, latheRes, customTol);
    expect(latheCq.content).toContain('BEARING_HOUSING_BORE_MM = BEARING_OUTER_DIA_MM + BEARING_FIT_TOL_MM');
    expect(latheCq.content).toContain('POWERHEAD_CLAMP_BORE_MM = POWERHEAD_COLLAR_OD_MM + SPINDLE_CLAMP_CLEARANCE_MM');

    const rows = getToolingAssumptionRows(latheInput, latheRes, customTol, true);
    expect(rows.some((r) => r.standard.includes('ISO 286-2'))).toBe(true);
    expect(rows.every((r) => r.source !== 'assumed')).toBe(true);
  });
});
