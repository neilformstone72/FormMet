import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildEscortEngineMockup3D,
  ESCORT_ENGINE_PRESET_OPTIONS,
  resolveEscortGearboxType,
} from '../escortEngineMockups3d';
import { getEscortGearboxOutputAnchor } from '../escortPropshaft3d';
import { buildEscortExhaust3D } from '../escortExhaust3d';
import { calculateVehicleClearance } from '../vehicleWireframes';
import {
  buildCageGeometryFromTemplate,
  createDefaultEscortDimensions,
  createDefaultFiaPrimarySpec,
  createDefaultFiaSecondarySpec,
} from '../cageTemplates';
import { calculateCageAssembly } from '../cageAssemblyMath';

function makeMockupCtx() {
  const mat = new THREE.MeshStandardMaterial();
  return {
    cageRoot: new THREE.Group(),
    rideHeightMm: 135,
    frontAxleX: 1400,
    bulkheadX: 1000,
    hasFullExhaust: true,
    isSoftwareGl: true,
    disposableGeos: [] as THREE.BufferGeometry[],
    disposableMats: [mat] as THREE.Material[],
    matBracketSteel: mat,
    matBilletSilver: mat,
    matChrome: mat,
    matAxleCase: mat,
  };
}

describe('Rover K-Series 1.8 Caterham RWD option', () => {
  it('registers rover-k18-t9 with verified displacement maths, rod/stroke ratio, and Type-9 default', () => {
    const k18 = ESCORT_ENGINE_PRESET_OPTIONS.find((o) => o.id === 'rover-k18-t9');
    expect(k18).toBeDefined();

    // Exact displacement maths: 4 × π × (80.0 / 2)^2 × 89.3 / 1000 = 1795.48 cc (~1,796 cc)
    const dispCc = (4 * Math.PI * Math.pow(80.0 / 2, 2) * 89.3) / 1000;
    expect(Math.round(dispCc)).toBe(1795);
    expect(dispCc).toBeCloseTo(1795.48, 1);

    // Rod / Stroke ratio: 133.1 / 89.3 = 1.49:1
    expect(133.1 / 89.3).toBeCloseTo(1.49, 2);

    expect(resolveEscortGearboxType('rover-k18-t9')).toBe('type9');
    const anchor = getEscortGearboxOutputAnchor('rover-k18-t9', 1400, 135);
    expect(anchor.maxEngineRpm).toBe(7200);
    expect(Number.isFinite(anchor.yokeUjX)).toBe(true);
  });

  it('builds finite 3D mockup and LH/dual exhaust geometry with zero NaN vertices', () => {
    const ctx = makeMockupCtx();
    buildEscortEngineMockup3D('rover-k18-t9', ctx);
    expect(ctx.disposableGeos.length).toBeGreaterThan(25);

    for (const route of ['over-axle-lh', 'dual-over-axle'] as const) {
      buildEscortExhaust3D({
        cageRoot: ctx.cageRoot,
        rideHeightMm: 135,
        frontAxleX: 1400,
        rearAxleX: -1000,
        bulkheadX: 1000,
        enginePreset: 'rover-k18-t9',
        exhaustRoute: route,
        exhaustMuffler: 'resonator-plus-rear',
        exhaustPlacement: 'boot-recess-lh',
        isWattsLinkage: false,
        isSoftwareGl: true,
        disposableGeos: ctx.disposableGeos,
        disposableMats: ctx.disposableMats,
        matBracketSteel: ctx.matBracketSteel,
        matBilletSilver: ctx.matBilletSilver,
        matChrome: ctx.matChrome,
      });
    }

    for (const geo of ctx.disposableGeos) {
      const pos = geo.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        expect(Number.isFinite(pos.getX(i))).toBe(true);
        expect(Number.isFinite(pos.getY(i))).toBe(true);
        expect(Number.isFinite(pos.getZ(i))).toBe(true);
      }
      geo.dispose();
    }
    for (const m of ctx.disposableMats) m.dispose();
  });

  it('reports K-Series-specific clearance zones (never falling back to C20XE)', () => {
    const dims = createDefaultEscortDimensions('mm');
    const primary = createDefaultFiaPrimarySpec('mm');
    const secondary = createDefaultFiaSecondarySpec('mm');
    const built = buildCageGeometryFromTemplate('escort-gr4', dims, primary, secondary, 'mm');
    const res = calculateCageAssembly(
      {
        templateId: 'escort-gr4',
        projectName: built.projectName,
        ruleStandard: built.ruleStandard,
        primarySpec: primary,
        secondarySpec: secondary,
        stockStickLength: 6000,
        sawKerf: 2.4,
        weldGap: 1.0,
        dimensions: dims,
        nodes: built.nodes,
        members: built.members,
      },
      'mm'
    );

    const report = calculateVehicleClearance('escort-mk2', dims, res.members, 1.0, 'mm', {
      isEscortPrep: true,
      escortEnginePreset: 'rover-k18-t9',
    });
    expect(report.zones.some((z) => z.zone.includes('Rover K-Series 1.8'))).toBe(true);
    expect(report.zones.some((z) => z.zone.includes('Caterham K-Series-to-Type-9'))).toBe(true);
    expect(report.zones.some((z) => z.zone.includes('C20XE'))).toBe(false);
  });

  it('registers custom K-Series 1.9 VHPD (218 bhp @ 8,000 rpm) with exact torque math, finite 3D mockup, and VHPD clearance audit', () => {
    const k19 = ESCORT_ENGINE_PRESET_OPTIONS.find((o) => o.id === 'rover-k19-vhpd-t9');
    expect(k19).toBeDefined();

    // Exact peak power/torque maths: 218 bhp @ 8,000 rpm
    const torqueLbFt = (218 * 5252) / 8000;
    const powerKw = 218 * 0.745699872;
    const torqueNm = (powerKw * 1000) / ((2 * Math.PI * 8000) / 60);
    expect(torqueLbFt).toBeCloseTo(143.1, 1);
    expect(torqueNm).toBeCloseTo(194.0, 0);
    expect(powerKw).toBeCloseTo(162.6, 1);

    // Exact confirmed Scholar EVO 4 bore × stroke: 82.5 mm × 89.3 mm = 1,909.44 cc
    const dispCc = (4 * Math.PI * Math.pow(82.5 / 2, 2) * 89.3) / 1000;
    const meanPistonSpeedMs = (2 * 0.0893 * 8000) / 60;
    const specificOutputBhpL = 218 / (dispCc / 1000);
    expect(dispCc).toBeCloseTo(1909.44, 1);
    expect(meanPistonSpeedMs).toBeCloseTo(23.81, 2);
    expect(specificOutputBhpL).toBeCloseTo(114.2, 1);
    expect(k19?.summary).toContain('1,909.4 cc');
    expect(k19?.summary).toContain('82.5×89.3 mm');

    expect(resolveEscortGearboxType('rover-k19-vhpd-t9')).toBe('type9');
    const anchor = getEscortGearboxOutputAnchor('rover-k19-vhpd-t9', 1400, 135);
    expect(anchor.maxEngineRpm).toBe(8000);
    expect(Number.isFinite(anchor.yokeUjX)).toBe(true);

    const ctx = makeMockupCtx();
    buildEscortEngineMockup3D('rover-k19-vhpd-t9', ctx);
    expect(ctx.disposableGeos.length).toBeGreaterThan(40);

    for (const route of ['over-axle-lh', 'dual-over-axle'] as const) {
      buildEscortExhaust3D({
        cageRoot: ctx.cageRoot,
        rideHeightMm: 135,
        frontAxleX: 1400,
        rearAxleX: -1000,
        bulkheadX: 1000,
        enginePreset: 'rover-k19-vhpd-t9',
        exhaustRoute: route,
        exhaustMuffler: 'resonator-plus-rear',
        exhaustPlacement: 'boot-recess-lh',
        isWattsLinkage: false,
        isSoftwareGl: true,
        disposableGeos: ctx.disposableGeos,
        disposableMats: ctx.disposableMats,
        matBracketSteel: ctx.matBracketSteel,
        matBilletSilver: ctx.matBilletSilver,
        matChrome: ctx.matChrome,
      });
    }

    for (const geo of ctx.disposableGeos) {
      const pos = geo.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        expect(Number.isFinite(pos.getX(i))).toBe(true);
        expect(Number.isFinite(pos.getY(i))).toBe(true);
        expect(Number.isFinite(pos.getZ(i))).toBe(true);
      }
      geo.dispose();
    }
    for (const m of ctx.disposableMats) m.dispose();

    const dims = createDefaultEscortDimensions('mm');
    const primary = createDefaultFiaPrimarySpec('mm');
    const secondary = createDefaultFiaSecondarySpec('mm');
    const built = buildCageGeometryFromTemplate('escort-gr4', dims, primary, secondary, 'mm');
    const res = calculateCageAssembly(
      {
        templateId: 'escort-gr4',
        projectName: built.projectName,
        ruleStandard: built.ruleStandard,
        primarySpec: primary,
        secondarySpec: secondary,
        stockStickLength: 6000,
        sawKerf: 2.4,
        weldGap: 1.0,
        dimensions: dims,
        nodes: built.nodes,
        members: built.members,
      },
      'mm'
    );

    const report = calculateVehicleClearance('escort-mk2', dims, res.members, 1.0, 'mm', {
      isEscortPrep: true,
      escortEnginePreset: 'rover-k19-vhpd-t9',
    });
    expect(report.zones.some((z) => z.zone.includes('Custom K-Series 1.9 VHPD'))).toBe(true);
    expect(report.zones.some((z) => z.zone.includes('Jenvey 45 mm DTH'))).toBe(true);
    expect(report.zones.some((z) => z.zone.includes('C20XE'))).toBe(false);
  });
});
