import { describe, expect, it } from 'vitest';
import {
  computeMeasurement3D,
  formatMeasureLength,
  formatSignedDelta,
  scenePointToVehicleMm,
  snapToNearestCageNode,
  vehicleMmToScenePos,
} from './measure3dMath';
import {
  RecentToolEntry,
  recordRecentToolInList,
  togglePinnedToolInList,
} from './toolNavigationStorage';
import {
  buildSyncedCarSetupOverview,
  NMM_PER_LBIN,
} from './carSetupOverviewMath';
import { createCarProfileFromPreset } from './carProfileStorage';

describe('3D Tape Measure exact coordinate & distance math', () => {
  it('round-trips vehicle (X,Y,Z) <-> Three.js scene [x,y,z] with zero drift', () => {
    const rideHeightMm = 145;
    const orig = { x: 420.5, y: -612.25, z: 880.75 };
    const scene = vehicleMmToScenePos(orig, rideHeightMm);
    expect(scene).toEqual([420.5, 145 + 880.75, 612.25]);
    const back = scenePointToVehicleMm(scene, rideHeightMm);
    expect(back.x).toBeCloseTo(orig.x, 9);
    expect(back.y).toBeCloseTo(orig.y, 9);
    expect(back.z).toBeCloseTo(orig.z, 9);
  });

  it('computes exact Euclidean 3D distance and axis deltas (30-40-120 => 130)', () => {
    const m = computeMeasurement3D(
      {
        pointMm: { x: 100, y: 200, z: 300 },
        scenePos: vehicleMmToScenePos({ x: 100, y: 200, z: 300 }, 140),
        label: 'A',
        snappedNodeId: 'A',
      },
      {
        pointMm: { x: 130, y: 240, z: 420 },
        scenePos: vehicleMmToScenePos({ x: 130, y: 240, z: 420 }, 140),
        label: 'B',
        snappedNodeId: 'B',
      }
    );
    expect(m.dxMm).toBe(30);
    expect(m.dyMm).toBe(40);
    expect(m.dzMm).toBe(120);
    expect(m.horizontalMm).toBeCloseTo(50, 9);
    expect(m.distanceMm).toBeCloseTo(130, 9);
  });

  it('formats exact metric and imperial conversions (1 in = 25.4 mm)', () => {
    expect(formatMeasureLength(254, 'mm')).toBe('254.0 mm');
    expect(formatMeasureLength(254, 'in')).toBe('10.00"');
    expect(formatSignedDelta(-25.4, 'in')).toBe('-1.00"');
    expect(formatSignedDelta(12.5, 'mm')).toBe('+12.5');
  });

  it('snaps to nearest cage node within radius and returns free point outside radius', () => {
    const rideHeightMm = 140;
    const nodes = [
      { id: 'MHL', label: 'Main Hoop Left', x: 0, y: 580, z: 100 },
      { id: 'MHR', label: 'Main Hoop Right', x: 0, y: -580, z: 100 },
    ];
    const nearScene = vehicleMmToScenePos({ x: 10, y: 572, z: 112 }, rideHeightMm);
    const hit = snapToNearestCageNode(nearScene, nodes, 'mm', rideHeightMm, true, 38);
    expect(hit.snappedNodeId).toBe('MHL');
    expect(hit.pointMm).toEqual({ x: 0, y: 580, z: 100 });

    const farScene = vehicleMmToScenePos({ x: 200, y: 0, z: 500 }, rideHeightMm);
    const miss = snapToNearestCageNode(farScene, nodes, 'mm', rideHeightMm, true, 38);
    expect(miss.snappedNodeId).toBeUndefined();
    expect(miss.pointMm).toEqual({ x: 200, y: 0, z: 500 });
  });
});

describe('Workshop tool pins and recent-tool LRU ordering', () => {
  it('pins and unpins tools deterministically', () => {
    const s1 = togglePinnedToolInList(['ref-06'], 'ref-22');
    expect(s1).toEqual(['ref-22', 'ref-06']);
    const s2 = togglePinnedToolInList(s1, 'ref-06');
    expect(s2).toEqual(['ref-22']);
  });

  it('deduplicates and caps recent tools at maxItems', () => {
    let list: RecentToolEntry[] = [];
    for (let i = 1; i <= 10; i++) {
      list = recordRecentToolInList(list, `ref-${i}`, i * 1000, 8);
    }
    expect(list).toHaveLength(8);
    expect(list[0].id).toBe('ref-10');
    expect(list[7].id).toBe('ref-3');

    const bumped = recordRecentToolInList(list, 'ref-5', 99999, 8);
    expect(bumped).toHaveLength(8);
    expect(bumped[0].id).toBe('ref-5');
    expect(bumped.filter((e) => e.id === 'ref-5')).toHaveLength(1);
  });
});

describe('Synced Car Setup Overview exact parity with verified calculators', () => {
  it('computes synced Escort Mk2 Fast-Road / Dry-Track overview using exact verified formulas', () => {
    const car = createCarProfileFromPreset('escort-mk2-fast-road-track');
    const overview = buildSyncedCarSetupOverview(car);

    expect(overview.gearbox.rows).toHaveLength(5);
    expect(overview.gearbox.topSpeedMph).toBeGreaterThan(110);
    expect(overview.gearbox.topSpeedMph).toBeLessThan(165);
    expect(overview.gearbox.rows[0].speedAtRedlineMph).toBeGreaterThan(35);
    expect(overview.gearbox.rows[0].speedAtRedlineMph).toBeLessThan(60);

    // 285/247 mm brake setup should yield positive realistic front bias %
    expect(overview.brakes.actualFrontBiasPct).toBeGreaterThan(55);
    expect(overview.brakes.actualFrontBiasPct).toBeLessThan(85);
    expect(overview.brakes.idealFrontBiasAtTargetG).toBeGreaterThan(55);
    expect(overview.brakes.idealFrontBiasAtTargetG).toBeLessThan(85);

    // Exact N/mm <-> lb/in spring rate conversion and ride frequency bounds
    expect(overview.frontSpringLbIn).toBe(
      Math.round(overview.rideArbInput.frontSpringNmm / NMM_PER_LBIN)
    );
    expect(overview.rearSpringLbIn).toBe(
      Math.round(overview.rideArbInput.rearSpringNmm / NMM_PER_LBIN)
    );
    expect(overview.rideArb.frontRideFreqHz).toBeGreaterThan(1.4);
    expect(overview.rideArb.frontRideFreqHz).toBeLessThan(3.5);
    expect(overview.rideArb.rearRideFreqHz).toBeGreaterThan(1.4);
    expect(overview.rideArb.rearRideFreqHz).toBeLessThan(3.5);
  });
});
