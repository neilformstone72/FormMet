import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { calculateCageAssembly } from '../cageAssemblyMath';
import {
  buildCageGeometryFromTemplate,
  createDefaultCageDimensions,
  createDefaultFiaPrimarySpec,
  createDefaultFiaSecondarySpec,
  createDefaultHaynesDimensions,
  createDefaultHaynesKitSpec,
  createDefaultHaynesSquareSpec,
} from '../cageTemplates';
import {
  createDefaultCockpitErgoInput,
  evaluateCockpitErgonomics,
  pointToSegmentDist3D,
  segmentToSegmentDist3D,
} from '../cockpitErgoMath';
import { buildCockpitErgo3D } from '../cockpitErgo3d';

function buildFia6PtTestCage() {
  const dims = createDefaultCageDimensions('mm');
  const primarySpec = createDefaultFiaPrimarySpec('mm');
  const secondarySpec = createDefaultFiaSecondarySpec('mm');
  const built = buildCageGeometryFromTemplate('fia-6pt', dims, primarySpec, secondarySpec, 'mm', 145, 128);
  const input = {
    templateId: 'fia-6pt' as const,
    projectName: 'Ergo Test FIA',
    ruleStandard: 'msuk-ncr-2026' as const,
    primarySpec,
    secondarySpec,
    stockStickLength: 6000,
    sawKerf: 2.4,
    weldGap: 1.0,
    dimensions: dims,
    nodes: built.nodes,
    members: built.members,
  };
  return { dims, result: calculateCageAssembly(input, 'mm') };
}

function buildHaynesTestFrame() {
  const dims = createDefaultHaynesDimensions('mm');
  const primarySpec = createDefaultHaynesSquareSpec('mm');
  const secondarySpec = createDefaultHaynesSquareSpec('mm');
  const kitSpec = createDefaultHaynesKitSpec('mm');
  const built = buildCageGeometryFromTemplate(
    'haynes-roadster',
    dims,
    primarySpec,
    secondarySpec,
    'mm',
    114,
    100,
    kitSpec
  );
  const input = {
    templateId: 'haynes-roadster' as const,
    projectName: 'Ergo Test Haynes',
    ruleStandard: 'custom' as const,
    primarySpec,
    secondarySpec,
    stockStickLength: 6000,
    sawKerf: 2.4,
    weldGap: 1.0,
    dimensions: dims,
    nodes: built.nodes,
    members: built.members,
    kitSpec: built.kitSpec,
  };
  return { dims, result: calculateCageAssembly(input, 'mm') };
}

describe('Cockpit 3D Ergonomics & Clash Engine', () => {
  it('computes exact 3D Euclidean point-to-segment and skew segment-to-segment distances', () => {
    const pMid = pointToSegmentDist3D({ x: 50, y: 30, z: 40 }, { x: 0, y: 0, z: 0 }, { x: 100, y: 0, z: 0 });
    expect(pMid.distance).toBeCloseTo(50, 6); // sqrt(30^2 + 40^2)
    expect(pMid.t).toBeCloseTo(0.5, 6);

    const pEnd = pointToSegmentDist3D({ x: 130, y: 40, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 100, y: 0, z: 0 });
    expect(pEnd.distance).toBeCloseTo(50, 6); // clamped at x=100 -> hypot(30, 40)
    expect(pEnd.t).toBe(1);

    // Orthogonal skew lines separated by exactly 50 mm in Z
    const skew = segmentToSegmentDist3D(
      { x: -100, y: 0, z: 0 },
      { x: 100, y: 0, z: 0 },
      { x: 0, y: -100, z: 50 },
      { x: 0, y: 100, z: 50 }
    );
    expect(skew.distance).toBeCloseTo(50, 6);
    expect(skew.c1).toEqual({ x: 0, y: 0, z: 0 });
    expect(skew.c2).toEqual({ x: 0, y: 0, z: 50 });

    // Intersecting segments -> zero distance
    const xing = segmentToSegmentDist3D(
      { x: 0, y: -50, z: 10 },
      { x: 0, y: 50, z: 10 },
      { x: -50, y: 0, z: 10 },
      { x: 50, y: 0, z: 10 }
    );
    expect(xing.distance).toBeCloseTo(0, 6);
  });

  it('produces realistic anthropomorphic posture delta between 5th-female and 95th-male percentiles', () => {
    const { dims, result } = buildFia6PtTestCage();
    const base = createDefaultCockpitErgoInput('fia-6pt', dims, 'mm');

    const smallRep = evaluateCockpitErgonomics(
      { ...base, preset: '5th-female', driverHeightCm: 152.5, helmetRadiusMm: 135 },
      result,
      dims,
      'mm'
    );
    const tallRep = evaluateCockpitErgonomics(
      { ...base, preset: '95th-male', driverHeightCm: 188.0, helmetRadiusMm: 145 },
      result,
      dims,
      'mm'
    );

    expect(tallRep.pose.helmetTop.z).toBeGreaterThan(smallRep.pose.helmetTop.z + 100);
    expect(tallRep.broomstickMarginMm).not.toBeNull();
    expect(smallRep.broomstickMarginMm).not.toBeNull();
    expect(tallRep.broomstickMarginMm!).toBeLessThan(smallRep.broomstickMarginMm!);
    expect(tallRep.checks).toHaveLength(7);
  });

  it('flags broomstick and helmet-to-tube fail when seat H-point is mounted too high', () => {
    const { dims, result } = buildFia6PtTestCage();
    const base = createDefaultCockpitErgoInput('fia-6pt', dims, 'mm');

    const highSeat = evaluateCockpitErgonomics(
      {
        ...base,
        preset: '95th-male',
        driverHeightCm: 188,
        helmetRadiusMm: 145,
        seatHPointHeightMm: 340,
      },
      result,
      dims,
      'mm'
    );

    expect(highSeat.broomstickMarginMm).toBeLessThan(0);
    expect(highSeat.checks.find((c) => c.id === 'ergo-broomstick')?.status).toBe('fail');
    expect(highSeat.checks.find((c) => c.id === 'ergo-helmet-tube')?.status).toBe('fail');
    expect(highSeat.overallStatus).toBe('clash');
  });

  it('detects lateral shoulder and doorbar clashes when seat is offset outward into the door X-bars', () => {
    const { dims, result } = buildFia6PtTestCage();
    const base = createDefaultCockpitErgoInput('fia-6pt', dims, 'mm');

    const slammedOut = evaluateCockpitErgonomics(
      {
        ...base,
        seatOffsetFromClMm: 520,
      },
      result,
      dims,
      'mm'
    );

    expect(slammedOut.shoulderTubeGapMm).toBeLessThan(0);
    const shoulderChk = slammedOut.checks.find((c) => c.id === 'ergo-shoulder-tube');
    const doorChk = slammedOut.checks.find((c) => c.id === 'ergo-door-egress');
    expect(shoulderChk?.status).toBe('fail');
    expect(shoulderChk?.nearestMemberCode).toBeTruthy();
    expect(doorChk?.status).toBe('fail');
    expect(slammedOut.overallStatus).toBe('clash');
  });

  it('tracks Law-of-Cosines elbow flexion angle cleanly across steering wheel reach adjustments', () => {
    const { dims, result } = buildFia6PtTestCage();
    const base = createDefaultCockpitErgoInput('fia-6pt', dims, 'mm');

    const optimal = evaluateCockpitErgonomics(
      { ...base, wheelForwardOfHPointMm: 300 },
      result,
      dims,
      'mm'
    );
    const overExtended = evaluateCockpitErgonomics(
      { ...base, wheelForwardOfHPointMm: 560 },
      result,
      dims,
      'mm'
    );

    expect(optimal.elbowAngleDeg).toBeGreaterThanOrEqual(85);
    expect(overExtended.elbowAngleDeg).toBeGreaterThan(135);
    expect(overExtended.checks.find((c) => c.id === 'ergo-wheel-reach')?.status).not.toBe('pass');
  });

  it('builds a valid Three.js ergonomic mannequin + broomstick group and mirrors RHD/LHD coordinates', () => {
    const { dims, result } = buildHaynesTestFrame();
    const base = createDefaultCockpitErgoInput('haynes-roadster', dims, 'mm');
    expect(base.driverSide).toBe('rhd');

    const rhdReport = evaluateCockpitErgonomics(base, result, dims, 'mm');
    const lhdReport = evaluateCockpitErgonomics({ ...base, driverSide: 'lhd' }, result, dims, 'mm');

    expect(rhdReport.pose.hPoint.y).toBeLessThan(0);
    expect(lhdReport.pose.hPoint.y).toBeGreaterThan(0);

    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];
    const toSceneVec = (p: { x: number; y: number; z: number }, scale: number, lift = 0) =>
      new THREE.Vector3(p.x * scale, lift + p.z * scale, -p.y * scale);

    const group = buildCockpitErgo3D({
      report: rhdReport,
      wheelDiaMm: base.wheelDiaMm,
      rideHeightMm: 115,
      isSoftwareGl: false,
      toSceneVec,
      disposableGeos,
      disposableMats,
    });

    expect(group.children.length).toBeGreaterThan(12);
    expect(disposableGeos.length).toBeGreaterThan(10);
    expect(disposableMats.length).toBeGreaterThanOrEqual(8);

    // Clean disposal
    for (const g of disposableGeos) g.dispose();
    for (const m of disposableMats) m.dispose();
  });
});
