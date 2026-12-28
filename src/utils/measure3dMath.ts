import { CageNode, UnitSystem } from '../types/engineering';

export interface Point3Mm {
  x: number; // Fore (+) / Aft (-) in mm
  y: number; // Left (+) / Right (-) in mm
  z: number; // Vertical height above chassis datum in mm
}

export interface MeasuredPoint3D {
  pointMm: Point3Mm;
  scenePos: [number, number, number];
  label: string;
  snappedNodeId?: string;
}

export interface Measurement3D {
  id: string;
  start: MeasuredPoint3D;
  end: MeasuredPoint3D;
  dxMm: number;
  dyMm: number;
  dzMm: number;
  distanceMm: number;
  horizontalMm: number;
}

export const MM_PER_INCH = 25.4;

/**
 * Exact inverse of Cage3DViewport's `toSceneVec`:
 * scene.x = vehicleX * scaleToMm
 * scene.y = rideHeightMm + vehicleZ * scaleToMm
 * scene.z = -vehicleY * scaleToMm
 */
export function scenePointToVehicleMm(
  scenePos: [number, number, number],
  rideHeightMm: number
): Point3Mm {
  return {
    x: scenePos[0],
    y: -scenePos[2],
    z: scenePos[1] - rideHeightMm,
  };
}

export function vehicleMmToScenePos(
  p: Point3Mm,
  rideHeightMm: number
): [number, number, number] {
  return [p.x, rideHeightMm + p.z, -p.y];
}

export function snapToNearestCageNode(
  hitScenePos: [number, number, number],
  nodes: CageNode[],
  unit: UnitSystem,
  rideHeightMm: number,
  snapToNodes: boolean,
  snapRadiusMm = 38
): MeasuredPoint3D {
  const unitScale = unit === 'in' ? MM_PER_INCH : 1;

  if (snapToNodes && nodes.length > 0) {
    let bestNode: CageNode | null = null;
    let bestDist = snapRadiusMm;
    let bestScenePos: [number, number, number] = hitScenePos;

    for (const node of nodes) {
      const sx = node.x * unitScale;
      const sy = rideHeightMm + node.z * unitScale;
      const sz = -node.y * unitScale;
      const d = Math.hypot(
        sx - hitScenePos[0],
        sy - hitScenePos[1],
        sz - hitScenePos[2]
      );
      if (d <= bestDist) {
        bestDist = d;
        bestNode = node;
        bestScenePos = [sx, sy, sz];
      }
    }

    if (bestNode) {
      return {
        pointMm: {
          x: bestNode.x * unitScale,
          y: bestNode.y * unitScale,
          z: bestNode.z * unitScale,
        },
        scenePos: bestScenePos,
        label: bestNode.id,
        snappedNodeId: bestNode.id,
      };
    }
  }

  return {
    pointMm: scenePointToVehicleMm(hitScenePos, rideHeightMm),
    scenePos: hitScenePos,
    label: 'Tube Pt',
  };
}

export function computeMeasurement3D(
  start: MeasuredPoint3D,
  end: MeasuredPoint3D,
  id = `m_${Date.now().toString(36)}`
): Measurement3D {
  const dxMm = end.pointMm.x - start.pointMm.x;
  const dyMm = end.pointMm.y - start.pointMm.y;
  const dzMm = end.pointMm.z - start.pointMm.z;
  const distanceMm = Math.hypot(dxMm, dyMm, dzMm);
  const horizontalMm = Math.hypot(dxMm, dyMm);
  return {
    id,
    start,
    end,
    dxMm,
    dyMm,
    dzMm,
    distanceMm,
    horizontalMm,
  };
}

export function formatMeasureLength(mm: number, unit: UnitSystem): string {
  if (unit === 'in') {
    return `${(mm / MM_PER_INCH).toFixed(2)}"`;
  }
  return `${mm.toFixed(1)} mm`;
}

export function formatSignedDelta(mm: number, unit: UnitSystem): string {
  const sign = mm >= 0 ? '+' : '-';
  const absVal = Math.abs(mm);
  if (unit === 'in') {
    return `${sign}${(absVal / MM_PER_INCH).toFixed(2)}"`;
  }
  return `${sign}${absVal.toFixed(1)}`;
}
