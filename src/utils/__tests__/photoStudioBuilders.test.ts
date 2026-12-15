import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  buildStudioSubject,
  CAR_PAINT_PRESETS,
  getStudioCameraPreset,
  inferArchetypeFromCarAndCage,
  PART_FINISH_PRESETS,
  STUDIO_ENVIRONMENT_PRESETS,
  StudioBuildPayload,
  StudioCameraPresetId,
  StudioSubjectId,
  StudioTexturePack,
} from '../photoStudioBuilders';
import { createDefaultCarProfile } from '../carProfileStorage';
import { createDefaultCageInput } from '../cageTemplates';
import { calculateCageAssembly } from '../cageAssemblyMath';
import { calculateTubeBend } from '../tubeBendMath';
import {
  calculateBracketDesign,
  createDefaultBracketInput,
} from '../bracketDesignMath';
import { calculateSheetBend } from '../sheetBendMath';
import {
  calculatePlateRoll,
  createDefaultPlateRollInput,
} from '../plateRollMath';
import { SheetBendInput, TubeBendInput } from '../../types/engineering';
import { VehicleWireframeModel } from '../vehicleWireframes';

/** Lightweight headless texture stub so Three.js geometry tests run in Node Vitest without DOM canvas */
function createMockTexturePack(): StudioTexturePack {
  const mk = () => new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
  const t1 = mk();
  const t2 = mk();
  const t3 = mk();
  const t4 = mk();
  const t5 = mk();
  const t6 = mk();
  return {
    brushedBump: t1 as unknown as THREE.CanvasTexture,
    tarmacAlbedo: t2 as unknown as THREE.CanvasTexture,
    tarmacBump: t3 as unknown as THREE.CanvasTexture,
    epoxyAlbedo: t4 as unknown as THREE.CanvasTexture,
    carbonAlbedo: t5 as unknown as THREE.CanvasTexture,
    contactShadow: t6 as unknown as THREE.CanvasTexture,
    dispose: () => {
      t1.dispose();
      t2.dispose();
      t3.dispose();
      t4.dispose();
      t5.dispose();
      t6.dispose();
    },
  };
}

function createSamplePayload(): StudioBuildPayload {
  const carProfile = createDefaultCarProfile();
  const cageInput = createDefaultCageInput('mm');
  const cageResult = calculateCageAssembly(cageInput, 'mm');
  const tubeInput: TubeBendInput = {
    materialId: 'chromoly-4130',
    shape: 'round',
    outerDiameter: 44.45,
    widthPerp: 44.45,
    wallThickness: 2.54,
    centerlineRadius: 127,
    mandrelType: 'plug',
    bends: [
      { id: 'b1', straightBefore: 150, bendAngle: 90, rotationDeg: 0 },
      { id: 'b2', straightBefore: 200, bendAngle: 45, rotationDeg: 90 },
    ],
    trailingStraight: 120,
  };
  const tubeResult = calculateTubeBend(tubeInput, 'mm');
  const bracketInput = createDefaultBracketInput('mm');
  const bracketResult = calculateBracketDesign(bracketInput, 'mm');
  const sheetInput: SheetBendInput = {
    materialId: 'mild-steel-a36',
    customUtsMPa: 400,
    customYieldMPa: 250,
    customModulusGPa: 200,
    thickness: 2.0,
    insideRadius: 3.0,
    bendWidth: 160,
    process: 'air',
    kFactorMode: 'auto',
    manualKFactor: 0.42,
    vDieOpening: 16,
    autoVDie: true,
    dimensionRef: 'outside',
    flanges: [
      { id: 'f1', length: 45, bendAngle: 90, direction: 'up' },
      { id: 'f2', length: 90, bendAngle: 90, direction: 'up' },
      { id: 'f3', length: 45, bendAngle: 0, direction: 'up' },
    ],
  };
  const sheetResult = calculateSheetBend(sheetInput, 'mm');
  const rollingInput = {
    ...createDefaultPlateRollInput('mm'),
    profileType: 'cone' as const,
  };
  const rollingResult = calculatePlateRoll(rollingInput, 'mm');

  return {
    unit: 'mm',
    carProfile,
    carArchetype: 'escort-mk2',
    partFinish: 'stainless-tig',
    carPaint: 'olympic-white',
    showRacingStripe: true,
    bodyOpacity: 1.0,
    showCageInCar: true,
    cageInput,
    cageResult,
    tubeInput,
    tubeResult,
    bracketInput,
    bracketResult,
    sheetInput,
    sheetResult,
    rollingInput,
    rollingResult,
  };
}

describe('Zero-API Concept Photo Studio Builders', () => {
  it('builds grounded, finite 3D subjects for all 6 studio modes and disposes cleanly', () => {
    const textures = createMockTexturePack();
    const payload = createSamplePayload();
    const subjects: StudioSubjectId[] = [
      'car-concept',
      'cage',
      'tube',
      'bracket',
      'sheet',
      'rolling',
    ];

    for (const subject of subjects) {
      const built = buildStudioSubject(subject, payload, textures);
      expect(built.group.children.length).toBeGreaterThan(0);
      expect(Number.isFinite(built.boundsRadius)).toBe(true);
      expect(built.boundsRadius).toBeGreaterThan(0.5);
      expect(Number.isFinite(built.centerY)).toBe(true);

      const box = new THREE.Box3().setFromObject(built.group);
      expect(box.isEmpty()).toBe(false);
      // Bottom of every hero subject must sit flush on Y = 0
      expect(Math.abs(box.min.y)).toBeLessThan(0.05);

      built.dispose();
    }

    textures.dispose();
  });

  it('builds all 5 motorsport car archetypes in solid, cutaway X-ray, and bare-chassis modes with authentic proportions', () => {
    const textures = createMockTexturePack();
    const basePayload = createSamplePayload();
    const archetypes: VehicleWireframeModel[] = [
      'escort-mk1',
      'escort-mk2',
      'peugeot-205',
      'miata-na-nb',
      'haynes-locost',
    ];

    for (const arch of archetypes) {
      for (const opacity of [1.0, 0.35, 0.0]) {
        const built = buildStudioSubject(
          'car-concept',
          {
            ...basePayload,
            carArchetype: arch,
            bodyOpacity: opacity,
          },
          textures
        );
        let meshCount = 0;
        built.group.traverse((obj) => {
          if (obj instanceof THREE.Mesh) meshCount += 1;
        });
        expect(meshCount).toBeGreaterThan(15);
        expect(Number.isFinite(built.boundsRadius)).toBe(true);

        if (arch === 'escort-mk2' && opacity === 1.0) {
          const box = new THREE.Box3().setFromObject(built.group);
          const size = new THREE.Vector3();
          box.getSize(size);
          // Escort Mk2 is ~3,980 mm long (X) x ~1,770 mm wide (Z) x ~1,355 mm tall (Y)
          expect(size.x).toBeGreaterThan(size.z * 1.95);
          expect(size.x).toBeLessThan(size.z * 2.55);
          expect(size.x).toBeGreaterThan(size.y * 2.5);
          expect(size.x).toBeLessThan(size.y * 3.3);
        }

        built.dispose();
      }
    }

    textures.dispose();
  });

  it('provides valid camera presets, finish libraries, and archetype inference', () => {
    expect(PART_FINISH_PRESETS.length).toBeGreaterThanOrEqual(8);
    expect(CAR_PAINT_PRESETS.length).toBeGreaterThanOrEqual(8);
    expect(STUDIO_ENVIRONMENT_PRESETS.length).toBe(4);

    const presets: StudioCameraPresetId[] = [
      'hero-34',
      'low-front',
      'side',
      'rear-34',
      'overhead',
      'closeup',
    ];
    for (const p of presets) {
      const cam = getStudioCameraPreset(p, 2.2, 0.7);
      expect(cam.position.every(Number.isFinite)).toBe(true);
      expect(cam.target.every(Number.isFinite)).toBe(true);
    }

    const baseCar = createDefaultCarProfile();
    expect(inferArchetypeFromCarAndCage({ ...baseCar, name: 'Peugeot 205 GTI PTS' })).toBe(
      'peugeot-205'
    );
    expect(inferArchetypeFromCarAndCage({ ...baseCar, name: 'Spec Miata NA' })).toBe(
      'miata-na-nb'
    );
    expect(inferArchetypeFromCarAndCage({ ...baseCar, name: 'Haynes Locost 7' })).toBe(
      'haynes-locost'
    );
    expect(inferArchetypeFromCarAndCage({ ...baseCar, name: 'Escort Mk1 Bubble Arch' })).toBe(
      'escort-mk1'
    );
  });
});
