import { describe, expect, it } from 'vitest';
import {
  applyLatheMachinePreset,
  buildLatheSetupSheetHtml,
  calcKinematicRoughnessUm,
  calculateLatheTurning,
  createDefaultLatheTurningInput,
  LATHE_MACHINES,
  LATHE_PART_PRESETS,
  recommendedVcForCombo,
} from '../latheTurningMath';

describe('latheTurningMath — exact cutting mechanics & motorsport brake-bell physics', () => {
  it('computes exact cutting force, spindle torque, RPM, and motor power for Ø250 mm HE30', () => {
    const base = createDefaultLatheTurningInput();
    const res = calculateLatheTurning({
      ...base,
      partType: 'brake-bell',
      materialId: 'he30-6082t6',
      toolingId: 'carbide-alu-polished',
      outerDiaMm: 250,
      targetVcMMin: 200,
      roughDocMm: 1.5,
      roughFeedMmRev: 0.15,
    });

    // Rough op targets 0.9 * Vc = 180 m/min at Ø250 mm -> N = 1000*180/(pi*250) = 229.18 -> 229 RPM
    expect(res.roughOp.recommendedRpm).toBe(229);
    // Ft = Kc * ap * f = 800 * 1.5 * 0.15 = 180.0 N
    expect(res.roughOp.tangentialForceN).toBeCloseTo(180.0, 1);
    // T = Ft * (D / 2000) = 180 * 0.125 = 22.50 N·m
    expect(res.roughOp.spindleTorqueNm).toBeCloseTo(22.5, 2);
    // Achieved Vc = pi * 250 * 229 / 1000 = 179.9 m/min
    expect(res.roughOp.achievedVcMMin).toBeCloseTo(179.9, 1);
    // Net power Pc = (180 * 179.856) / 60 = 539.6 W; motor power / 0.78 = 691.8 W
    expect(res.roughOp.netPowerW).toBeCloseTo(539.6, 0);
    expect(res.roughOp.motorPowerW).toBeCloseTo(691.8, 0);
    expect(res.roughOp.motorLoadPct).toBeCloseTo(31.4, 0);
  });

  it('computes exact kinematic Brammertz roughness Rt and Ra and flags coarse finishes', () => {
    const fine = calcKinematicRoughnessUm(0.08, 0.4);
    expect(fine.rtUm).toBeCloseTo(2.0, 2);
    expect(fine.raUm).toBeCloseTo(0.5, 2);

    const coarse = calcKinematicRoughnessUm(0.2, 0.4);
    expect(coarse.rtUm).toBeCloseTo(12.5, 2);
    expect(coarse.raUm).toBeCloseTo(3.13, 2);

    const base = createDefaultLatheTurningInput();
    const resCoarse = calculateLatheTurning({
      ...base,
      finishFeedMmRev: 0.2,
      noseRadiusMm: 0.4,
    });
    expect(resCoarse.finishMeetsMatingSpec).toBe(false);
    expect(resCoarse.warnings.some((w) => w.includes('SURFACE FINISH CHECK'))).toBe(true);
  });

  it('computes exact brake rotor vs. bell differential radial thermal expansion', () => {
    const base = createDefaultLatheTurningInput();
    const res = calculateLatheTurning({
      ...base,
      partType: 'brake-bell',
      materialId: 'he30-6082t6',
      outerDiaMm: 220,
      barrelDiaMm: 152,
      rotorPcdMm: 200,
      rotorTempDeltaC: 400,
    });

    // R_pcd = 100 mm; Iron α = 11e-6 -> 100 * 11e-6 * 400 = 0.440 mm
    // Bell soak = 100 °C; HE30 α = 23.4e-6 -> 100 * 23.4e-6 * 100 = 0.234 mm
    // Net radial float needed = 0.440 - 0.234 = 0.206 mm
    expect(res.ironRadialGrowthMm).toBeCloseTo(0.44, 3);
    expect(res.bellRadialGrowthMm).toBeCloseTo(0.234, 3);
    expect(res.netRadialFloatNeededMm).toBeCloseTo(0.206, 3);
  });

  it('computes exact constant-RPM manual facing sweep and pass time', () => {
    const base = createDefaultLatheTurningInput();
    const res = calculateLatheTurning({
      ...base,
      outerDiaMm: 220,
      hubBoreMm: 64,
      targetVcMMin: 210,
      roughFeedMmRev: 0.16,
    });

    // Facing RPM at Ø220 mm for Vc = 210: 1000*210/(pi*220) = 303.84 -> 304 RPM
    expect(res.facingFixedRpm).toBe(304);
    // Radial travel = (220 - 64)/2 = 78 mm; feed clamped to 0.12 mm/rev -> 78 / (304 * 0.12) = 2.14 min
    expect(res.facingPassTimeMin).toBeCloseTo(2.14, 2);
    expect(res.facingSweepPoints).toHaveLength(3);
    // Vc at hub bore Ø64 mm at 304 RPM = pi * 64 * 304 / 1000 = 61.1 m/min
    expect(res.facingSweepPoints[2].vcAtFixedRpmMMin).toBeCloseTo(61.1, 1);
    expect(res.facingStage2Rpm).toBeGreaterThan(res.facingFixedRpm);
  });

  it('audits lathe swing clearance, jaw collision, gap-bed requirement, and oversize blockers', () => {
    const base = createDefaultLatheTurningInput();

    // Warco WM280V-F (280 bed, 165 cross-slide, no gap) on Ø250 mm bell
    const wm280 = applyLatheMachinePreset(base, 'warco-wm280vf');
    const res250 = calculateLatheTurning({ ...wm280, outerDiaMm: 250 });
    expect(res250.clearanceStatus).toBe('front-of-cross-slide-faceplate');
    expect(res250.approxOutsideJawSwingMm).toBe(290);
    expect(res250.warnings.some((w) => w.includes('CHUCK JAW COLLISION RISK'))).toBe(true);

    // Harrison M300 (330 bed, 480 gap) on Ø360 mm -> requires gap bed
    const m300 = applyLatheMachinePreset(base, 'harrison-m300');
    const resGap = calculateLatheTurning({ ...m300, outerDiaMm: 360 });
    expect(resGap.clearanceStatus).toBe('requires-gap-bed');

    // Harrison M300 on Ø500 mm -> exceeds swing
    const resOver = calculateLatheTurning({ ...m300, outerDiaMm: 500 });
    expect(resOver.clearanceStatus).toBe('exceeds-swing');
    expect(resOver.warnings.some((w) => w.includes('CLEARANCE BLOCKER'))).toBe(true);
  });

  it('triggers domain safety warnings for tooling mismatch, flat bell coning, thin spigot rings & Delrin heat', () => {
    const base = createDefaultLatheTurningInput();

    // Coated steel insert on aluminium
    const aluBadInsert = calculateLatheTurning({
      ...base,
      materialId: 'he30-6082t6',
      toolingId: 'carbide-coated-steel',
    });
    expect(aluBadInsert.warnings.some((w) => w.includes('TOOLING MISMATCH'))).toBe(true);

    // Aluminium polished insert on steel
    const steelBadInsert = calculateLatheTurning({
      ...base,
      materialId: 'mild-steel-en3b',
      toolingId: 'carbide-alu-polished',
    });
    expect(steelBadInsert.warnings.some((w) => w.includes('TOOLING MISMATCH'))).toBe(true);

    // Flat/low-offset brake bell coning risk
    const flatBell = calculateLatheTurning({
      ...base,
      partType: 'brake-bell',
      overallHeightMm: 22,
      hatFlangeThickMm: 8,
      rotorFlangeThickMm: 8,
    });
    expect(flatBell.barrelFreeHeightMm).toBe(6);
    expect(flatBell.coningRiskLevel).toBe('high');
    expect(flatBell.warnings.some((w) => w.includes('THERMAL CONING RISK'))).toBe(true);

    // Thin-wall Delrin spigot ring
    const thinSpigot = calculateLatheTurning({
      ...base,
      partType: 'spigot-ring',
      materialId: 'delrin-pom',
      outerDiaMm: 68.0,
      hubBoreMm: 64.1,
      overallHeightMm: 10,
    });
    expect(thinSpigot.radialWallThickMm).toBeCloseTo(1.95, 2);
    expect(thinSpigot.warnings.some((w) => w.includes('THIN-WALL CHUCK DISTORTION'))).toBe(true);
    expect(thinSpigot.warnings.some((w) => w.includes('TRACK HEAT WARNING'))).toBe(true);
  });

  it('applies coolant factor cleanly and validates all 7 motorsport presets + HTML setup sheet', () => {
    const floodVc = recommendedVcForCombo('he30-6082t6', 'carbide-alu-polished', 'flood-mist');
    const dryVc = recommendedVcForCombo('he30-6082t6', 'carbide-alu-polished', 'dry-air');
    expect(dryVc).toBe(Math.round(floodVc * 0.8));

    expect(Object.keys(LATHE_MACHINES).length).toBeGreaterThanOrEqual(6);
    expect(LATHE_PART_PRESETS.length).toBe(7);

    const base = createDefaultLatheTurningInput();
    for (const preset of LATHE_PART_PRESETS) {
      const inp = { ...base, ...preset.patch };
      const resMm = calculateLatheTurning(inp, 'mm');
      const resIn = calculateLatheTurning(inp, 'in');

      expect(resMm.operations.length).toBeGreaterThanOrEqual(4);
      expect(resMm.setupSteps.length).toBeGreaterThanOrEqual(3);
      expect(resMm.equations.length).toBeGreaterThanOrEqual(5);
      expect(resMm.rawBilletMassKg).toBeGreaterThan(0);
      expect(resMm.finishedMassKg).toBeGreaterThan(0);
      expect(resIn.roughOp.recommendedRpm).toBe(resMm.roughOp.recommendedRpm);

      const html = buildLatheSetupSheetHtml(inp, resMm, 'mm');
      expect(html).toContain('FormMetal');
      expect(html).toContain(resMm.material.name);
      expect(html).toContain('Speeds, Feeds');
    }
  });
});
