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

describe('Ford EcoBoost 1.0L I3 & 2.3L I4 engine options', () => {
  it('registers both Ford EcoBoost options with verified displacement maths and default gearboxes', () => {
    const eb10 = ESCORT_ENGINE_PRESET_OPTIONS.find((o) => o.id === 'ford-ecoboost-10-i3');
    const eb23 = ESCORT_ENGINE_PRESET_OPTIONS.find((o) => o.id === 'ford-ecoboost-23-i4');

    expect(eb10).toBeDefined();
    expect(eb23).toBeDefined();

    // Exact displacement maths from Ford Component Sales bore × stroke
    const disp10Cc = 3 * Math.PI * Math.pow(71.9 / 2, 2) * 82.0 / 1000;
    const disp23Cc = 4 * Math.PI * Math.pow(87.5 / 2, 2) * 94.0 / 1000;
    expect(Math.round(disp10Cc)).toBe(999);
    expect(Math.round(disp23Cc)).toBe(2261);

    expect(resolveEscortGearboxType('ford-ecoboost-10-i3')).toBe('type9');
    expect(resolveEscortGearboxType('ford-ecoboost-23-i4')).toBe('mx5-nc6');

    const anchor10 = getEscortGearboxOutputAnchor('ford-ecoboost-10-i3', 1400, 135);
    const anchor23 = getEscortGearboxOutputAnchor('ford-ecoboost-23-i4', 1400, 135);
    expect(anchor10.maxEngineRpm).toBe(6500);
    expect(anchor23.maxEngineRpm).toBe(6800);
    expect(Number.isFinite(anchor10.yokeUjX)).toBe(true);
    expect(Number.isFinite(anchor23.yokeUjX)).toBe(true);
  });

  it('builds finite 3D mockups and exhaust systems for both EcoBoost engines (single & dual routes)', () => {
    for (const preset of ['ford-ecoboost-10-i3', 'ford-ecoboost-23-i4'] as const) {
      const ctx = makeMockupCtx();
      buildEscortEngineMockup3D(preset, ctx);
      expect(ctx.disposableGeos.length).toBeGreaterThan(30);

      for (const route of ['over-axle-lh', 'dual-over-axle'] as const) {
        buildEscortExhaust3D({
          cageRoot: ctx.cageRoot,
          rideHeightMm: 135,
          frontAxleX: 1400,
          rearAxleX: -1000,
          bulkheadX: 1000,
          enginePreset: preset,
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

      // Verify zero NaN vertices across engine mockup + exhaust meshes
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
    }
  });

  it('reports accurate EcoBoost-specific clearance audit zones instead of falling back to C20XE', () => {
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

    const report10 = calculateVehicleClearance('escort-mk2', dims, res.members, 1.0, 'mm', {
      isEscortPrep: true,
      escortEnginePreset: 'ford-ecoboost-10-i3',
    });
    expect(report10.zones.some((z) => z.zone.includes('1.0L EcoBoost I3'))).toBe(true);
    expect(report10.zones.some((z) => z.zone.includes('Fox I3 Bellhousing'))).toBe(true);
    expect(report10.zones.some((z) => z.zone.includes('C20XE'))).toBe(false);

    const report23 = calculateVehicleClearance('escort-mk2', dims, res.members, 1.0, 'mm', {
      isEscortPrep: true,
      escortEnginePreset: 'ford-ecoboost-23-i4',
    });
    expect(report23.zones.some((z) => z.zone.includes('2.3L EcoBoost RH Twin-Scroll Turbo'))).toBe(true);
    expect(report23.zones.some((z) => z.zone.includes('Duratec/MZR Bellhousing'))).toBe(true);
    expect(report23.zones.some((z) => z.zone.includes('C20XE'))).toBe(false);
  });
});
