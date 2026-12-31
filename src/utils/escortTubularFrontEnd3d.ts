import * as THREE from 'three';
import {
  ESCORT_MK2_SECTION_44_9,
  getEscortMk2DatumCoordinates,
  getEscortMk2StrutTowerGeometry,
} from '../data/escortMk2ChassisData';
import type { EscortArchFlareType, EscortEnginePreset } from '../types/engineering';

export type TubularFrontLayout = 'macpherson-strut' | 'double-wishbone';

export interface TubularFrontEndOptions {
  /** Suspension architecture: verified Section 44-9 MacPherson struts or blank-page double wishbones */
  layout: TubularFrontLayout;
  /** Toggle bolt-on removable front slam-panel & radiator carrier frame */
  showRemovableNose?: boolean;
  /** Active engine preset for header/bay clearance note */
  enginePreset?: EscortEnginePreset;
  /** Active arch flare so UK road-legal wheel coverage flag updates accurately */
  archFlare?: EscortArchFlareType;
  /** Whether active wheel/tyre outer sidewall pokes past the arch flare */
  wheelPokesOutsideArch?: boolean;
  /** Front axle X in mm (matches Escort Gr.4 template default = 1,400 mm) */
  frontAxleXMm?: number;
  /** Scale factor (1.0 in mm mode, 1/25.4 when viewport uses inches) */
  unitScale?: number;
  /** Height offset in mm from scene y = 0 floor to chassis floor underside (Escort Mk2 = 135 mm) */
  rideHeightMm?: number;
}

export interface TubularFrontCheckItem {
  id: string;
  label: string;
  status: 'pass' | 'warning' | 'track-only';
  detail: string;
}

export interface TubularFrontEndMetrics {
  layout: TubularFrontLayout;
  /** Clear internal width between primary lower longitudinal rails (mm) */
  clearBayWidthMm: number;
  /** Widest engine preset header envelope (6.0L LS V8 from escortLsFitment3d.ts = 754 mm) */
  lsHeaderOuterWidthMm: number;
  /** Clearance per side around 6.0L LS V8 headers (mm) */
  lsHeaderClearancePerSideMm: number;
  /** Clearance per side vs bare factory steel Escort Mk2 body width (1,595 mm) */
  bodyWidthMarginPerSideMm: number;
  /** Forward clearance behind bare steel Escort Mk2 nose (+1,975 mm) */
  noseMarginMm: number;
  /** Preserved wheelbase (mm) and delta vs Ford 2,400 mm spec */
  wheelbaseMm: number;
  wheelbaseDeltaMm: number;
  /** Track delta relative to existing Escort arch/hub baseline */
  trackDeltaMm: number;
  /** Total linear length of tubular steel members (m) */
  totalTubeLengthM: number;
  /** Estimated steel mass (kg) at rho = 7,850 kg/m³ for Ø38.1×2.0 primary / Ø25.4×1.6 secondary */
  estimatedSteelMassKg: number;
  /** Primary & secondary tube specs used for the concept estimate */
  primaryTubeSpec: string;
  secondaryTubeSpec: string;
  /** Overall road-legality / IVA classification */
  roadStatus: 'iva-review' | 'track-only';
  /** Actionable checks covering bodywork fit, cage tie-in, engine bay & UK DVLA/IVA */
  checks: TubularFrontCheckItem[];
}

export interface TubularFrontEndBuildResult {
  group: THREE.Group;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  metrics: TubularFrontEndMetrics;
}

/** Steel tube cross-section mass per metre (kg/m) using ρ = 7,850 kg/m³ */
function tubeMassKgPerM(odMm: number, wallMm: number): number {
  const outerR = (odMm * 0.5) / 1000;
  const innerR = outerR - wallMm / 1000;
  const areaM2 = Math.PI * (outerR * outerR - innerR * innerR);
  return areaM2 * 7850;
}

const STEEL_PRIMARY_OD_MM = 38.1; // 1.5" nominal CDS / T45 concept primary rails
const STEEL_PRIMARY_WALL_MM = 2.0;
const STEEL_SECONDARY_OD_MM = 25.4; // 1.0" nominal secondary triangulation & nose frame
const STEEL_SECONDARY_WALL_MM = 1.6;

/** Verified Escort Mk2 steel bodywork & widest LS V8 header reference envelopes (mm) */
const ESCORT_STEEL_NOSE_X_MM = 1975.0; // +575 mm ahead of +1,400 mm front axle (Dutkiewicz 1:15 blueprint)
const ESCORT_STEEL_HALF_WIDTH_MM = 797.5; // 1,595 mm factory Escort Mk2 steel body width
const LS_HEADER_OUTER_HALF_MM = 377.0; // 356 mm CL + 21 mm primary radius (escortLsFitment3d.ts)

/**
 * Single wide tubular bay geometry (mm from car centerline):
 * Inner face of lower longitudinal rail at ±410 mm (820 mm clear bay width)
 * -> clears widest 6.0L LS V8 headers (±377 mm) by 33.0 mm per side,
 * -> replaces narrow stock Section 44-9 rails (615.4 mm inner width, ±307.7 mm).
 */
const WIDE_BAY_CLEAR_HALF_MM = 410.0;
const WIDE_BAY_RAIL_CENTER_HALF_MM = WIDE_BAY_CLEAR_HALF_MM + STEEL_PRIMARY_OD_MM * 0.5; // 429.05 mm

/**
 * Builds the toggleable 3D Tubular Front-End Concept Overlay for Ford Escort Mk2.
 * Coordinate convention matches `cageTemplates.ts` / `vehicleWireframes.ts`:
 *   Engineering (+X forward, +Y left, +Z up from floor underside = 0)
 *   -> Three.js (+X forward, +Y up, -Z left)
 */
export function buildEscortTubularFrontEnd3d(
  options: TubularFrontEndOptions
): TubularFrontEndBuildResult {
  const {
    layout,
    showRemovableNose = true,
    enginePreset = 'none',
    archFlare = 'tarmac-1700',
    wheelPokesOutsideArch = false,
    frontAxleXMm = 1400,
    unitScale = 1,
    rideHeightMm = 135,
  } = options;

  const s44 = ESCORT_MK2_SECTION_44_9;
  const d = getEscortMk2DatumCoordinates(frontAxleXMm);
  const strutSpec = getEscortMk2StrutTowerGeometry();

  const group = new THREE.Group();
  group.name = 'escort-tubular-front-end-concept';
  group.userData.tubularLayout = layout;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Engineering (x fwd, z up from floor underside, y left) -> Three.js (x, rideHeight + z, -y)
  const pt = (xMm: number, zFloorMm: number, yLeftMm: number) =>
    new THREE.Vector3(
      xMm * unitScale,
      (rideHeightMm + zFloorMm) * unitScale,
      -yLeftMm * unitScale
    );

  // Distinct colour coding so overlay reads immediately against cyan Sec 44-9 rails & roll cage
  const matPrimary = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981, // emerald primary frame rails & towers
      metalness: 0.45,
      roughness: 0.32,
      emissive: 0x064e3b,
      emissiveIntensity: 0.22,
    })
  );
  const matSecondary = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399, // lighter emerald triangulation
      metalness: 0.42,
      roughness: 0.36,
      emissive: 0x065f46,
      emissiveIntensity: 0.14,
    })
  );
  const matNose = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b, // amber removable bolt-on nose / cooling frame
      metalness: 0.38,
      roughness: 0.38,
      emissive: 0x78350f,
      emissiveIntensity: 0.2,
    })
  );
  const matPickup = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee, // cyan verified suspension pickup collars
      metalness: 0.55,
      roughness: 0.28,
      emissive: 0x0e7490,
      emissiveIntensity: 0.25,
    })
  );
  const matWishbone = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf97316, // orange concept double-wishbone arms
      metalness: 0.48,
      roughness: 0.34,
    })
  );
  const matCoilover = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.85,
      roughness: 0.22,
    })
  );
  const matCoilSpring = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      metalness: 0.22,
      roughness: 0.44,
    })
  );
  const matLSBoxLine = trackMat(
    new THREE.LineBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.55,
    })
  );

  // Track exact linear tube lengths for real steel mass calculation
  let primaryLenMm = 0;
  let secondaryLenMm = 0;
  let maxAbsXMm = -Infinity;
  let maxAbsYMm = 0;

  const recordBounds = (p: [number, number, number], rMm: number) => {
    maxAbsXMm = Math.max(maxAbsXMm, p[0] + rMm);
    maxAbsYMm = Math.max(maxAbsYMm, Math.abs(p[2]) + rMm);
  };

  const addTube = (
    a: [number, number, number], // [x, zFloor, yLeft] mm
    b: [number, number, number],
    odMm: number,
    mat: THREE.Material,
    tier: 'primary' | 'secondary',
    name?: string
  ) => {
    const pA = pt(a[0], a[1], a[2]);
    const pB = pt(b[0], b[1], b[2]);
    const lenMm = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (lenMm < 1) return;

    if (tier === 'primary') primaryLenMm += lenMm;
    else secondaryLenMm += lenMm;

    recordBounds(a, odMm * 0.5);
    recordBounds(b, odMm * 0.5);

    const r = odMm * 0.5 * unitScale;
    const geo = trackGeo(new THREE.CylinderGeometry(r, r, lenMm * unitScale, 12));
    const mesh = new THREE.Mesh(geo, mat);
    if (name) mesh.name = name;
    mesh.userData.isTubularFrontConcept = true;
    mesh.position.copy(pA).add(pB).multiplyScalar(0.5);
    const dir = pB.clone().sub(pA).normalize();
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    group.add(mesh);
  };

  const addCollar = (
    pos: [number, number, number],
    radiusMm: number,
    heightMm: number,
    tiltXRad: number,
    mat: THREE.Material,
    name: string
  ) => {
    const geo = trackGeo(
      new THREE.CylinderGeometry(radiusMm * unitScale, radiusMm * unitScale, heightMm * unitScale, 18)
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.position.copy(pt(pos[0], pos[1], pos[2]));
    mesh.rotation.x = tiltXRad;
    group.add(mesh);
  };

  // ------------------------------------------------------------------
  // Exact shared anchor stations (mm) tied to Ford Section 44-9 & Gr.4 Cage
  // ------------------------------------------------------------------
  const xBulkheadMm = 945.0; // Escort Mk2 bulkhead / A-pillar lower tie-in station
  const xNoseSplitMm = 1790.0; // Bolt-on flange split just behind front panel
  const xNoseFrontMm = 1910.0; // 65 mm inside bare steel Escort nose (+1,975 mm)
  const xRackMm = frontAxleXMm - 115.0; // Front-steering-rack cross-tube (behind axle CL)

  const yRail = WIDE_BAY_RAIL_CENTER_HALF_MM; // 429.05 mm CL (820 mm clear bay width!)
  const zRailLow = 53.35; // Exact Ford Section 44-9 Datum O—O height above floor underside
  const zUpperBulkhead = 610.0; // A-pillar / dash cross-tube tie height
  const zCageFloorY = 635.0; // Wide lower bulkhead A-pillar foot outrigger (joins FL/FR area)

  // ------------------------------------------------------------------
  // 1. Primary Wide-Bay Longitudinal Frame Rails + Bulkhead Tie-Ins
  // ------------------------------------------------------------------
  for (const sign of [1, -1] as const) {
    const side = sign === 1 ? 'left' : 'right';

    // Lower main longitudinal chassis rail (replaces narrow stock Sec 44-9 rail)
    addTube(
      [xBulkheadMm, zRailLow, sign * yRail],
      [xNoseSplitMm, zRailLow, sign * yRail],
      STEEL_PRIMARY_OD_MM,
      matPrimary,
      'primary',
      `tubular-lower-rail-${side}`
    );

    // Bulkhead outrigger kick connecting wide-bay rail outward into A-pillar / cage foot
    addTube(
      [xBulkheadMm, zRailLow, sign * yRail],
      [xBulkheadMm, zRailLow, sign * zCageFloorY],
      STEEL_PRIMARY_OD_MM,
      matPrimary,
      'primary',
      `tubular-bulkhead-foot-${side}`
    );

    // Vertical bulkhead leg post rising along firewall into cage A-pillar node height
    addTube(
      [xBulkheadMm, zRailLow, sign * zCageFloorY],
      [xBulkheadMm, zUpperBulkhead, sign * zCageFloorY],
      STEEL_PRIMARY_OD_MM,
      matPrimary,
      'primary',
      `tubular-bulkhead-post-${side}`
    );

    // Firewall horizontal brace tying wide-bay rail inner root to outer bulkhead post
    addTube(
      [xBulkheadMm, zRailLow, sign * yRail],
      [xBulkheadMm, zUpperBulkhead, sign * zCageFloorY],
      STEEL_SECONDARY_OD_MM,
      matSecondary,
      'secondary',
      `tubular-bulkhead-diag-${side}`
    );

    // Bolt-on nose split flange collar
    addCollar(
      [xNoseSplitMm, zRailLow, sign * yRail],
      31,
      14,
      0,
      matNose,
      `tubular-nose-flange-low-${side}`
    );
    // Rotate flange collar axis along X (longitudinal)
    const lowFlange = group.getObjectByName(`tubular-nose-flange-low-${side}`);
    if (lowFlange) lowFlange.rotation.z = Math.PI * 0.5;
  }

  // Rear engine-bay cross-ties at bulkhead (upper cowl bar clears V8/tall I4 intakes)
  addTube(
    [xBulkheadMm, zUpperBulkhead, zCageFloorY],
    [xBulkheadMm, zUpperBulkhead, -zCageFloorY],
    STEEL_PRIMARY_OD_MM,
    matPrimary,
    'primary',
    'tubular-bulkhead-upper-crossbar'
  );

  // Lower front crossmember tie at axle centerline (low-slung under sump / engine cradle)
  addTube(
    [frontAxleXMm, zRailLow - 18, yRail],
    [frontAxleXMm, zRailLow - 18, -yRail],
    STEEL_PRIMARY_OD_MM,
    matPrimary,
    'primary',
    'tubular-front-crossmember'
  );
  // Drop stubs tying crossmember ends cleanly up to primary rails
  for (const sign of [1, -1] as const) {
    addTube(
      [frontAxleXMm, zRailLow - 18, sign * yRail],
      [frontAxleXMm, zRailLow, sign * yRail],
      STEEL_PRIMARY_OD_MM,
      matPrimary,
      'primary'
    );
  }

  // Steering rack mount rail (positioned cleanly behind front axle CL)
  addTube(
    [xRackMm, zRailLow + 35, yRail],
    [xRackMm, zRailLow + 35, -yRail],
    STEEL_SECONDARY_OD_MM,
    matPickup,
    'secondary',
    'tubular-steering-rack-rail'
  );

  // Subtle translucent purple reference box showing widest 6.0L LS V8 header envelope (±377 mm)
  const lsBoxGeo = trackGeo(new THREE.BoxGeometry(560 * unitScale, 310 * unitScale, LS_HEADER_OUTER_HALF_MM * 2 * unitScale));
  const lsEdgesGeo = trackGeo(new THREE.EdgesGeometry(lsBoxGeo));
  const lsBox = new THREE.LineSegments(lsEdgesGeo, matLSBoxLine);
  lsBox.name = 'tubular-ls-clearance-envelope';
  lsBox.position.copy(pt(frontAxleXMm - 35, 290, 0));
  group.add(lsBox);

  // ------------------------------------------------------------------
  // 2. Suspension-Specific Tubular Towers & Pickups
  // ------------------------------------------------------------------
  const xTowerCenter = frontAxleXMm;
  const xTowerFore = frontAxleXMm + 165;
  const xTowerAft = frontAxleXMm - 165;

  if (layout === 'macpherson-strut') {
    // EXACT Ford Workshop Manual Section 44-9 MacPherson strut-top coordinates:
    //   910.0 mm C-to-C (±455.0 mm), +565.80 mm above floor underside (+512.45 mm above Datum O), 9°15' tilt
    const yTop = strutSpec.topHalfWidthMm; // 455.0 mm
    const zTop = d.zStrutTopFromFloorMm; // 565.80 mm
    const tiltRad = (strutSpec.inclinationDeg * Math.PI) / 180;

    for (const sign of [1, -1] as const) {
      const side = sign === 1 ? 'left' : 'right';

      // Triangulated A-frame strut tower legs rising from wide-bay rail up to exact Sec 44-9 turret ring
      addTube(
        [xTowerFore, zRailLow, sign * yRail],
        [xTowerCenter, zTop, sign * yTop],
        STEEL_PRIMARY_OD_MM,
        matPrimary,
        'primary',
        `tubular-strut-leg-fore-${side}`
      );
      addTube(
        [xTowerAft, zRailLow, sign * yRail],
        [xTowerCenter, zTop, sign * yTop],
        STEEL_PRIMARY_OD_MM,
        matPrimary,
        'primary',
        `tubular-strut-leg-aft-${side}`
      );

      // Rear upper compression bar tying strut top straight into bulkhead / A-pillar cage leg
      addTube(
        [xTowerCenter, zTop, sign * yTop],
        [xBulkheadMm, zUpperBulkhead, sign * zCageFloorY],
        STEEL_PRIMARY_OD_MM,
        matPrimary,
        'primary',
        `tubular-strut-to-cage-${side}`
      );

      // Lower triangulation diagonal from strut base toward bulkhead post
      addTube(
        [xTowerAft, zRailLow + 220, sign * (yRail + 12)],
        [xBulkheadMm, zRailLow + 18, sign * yRail],
        STEEL_SECONDARY_OD_MM,
        matSecondary,
        'secondary'
      );

      // Forward upper rail from strut turret ring to bolt-on nose split flange
      addTube(
        [xTowerCenter, zTop, sign * yTop],
        [xNoseSplitMm, zUpperBulkhead - 95, sign * (yRail + 40)],
        STEEL_SECONDARY_OD_MM,
        matSecondary,
        'secondary',
        `tubular-upper-nose-rail-${side}`
      );

      // Forward diagonal down to lower nose rail corner
      addTube(
        [xTowerCenter, zTop, sign * yTop],
        [xNoseSplitMm, zRailLow, sign * yRail],
        STEEL_SECONDARY_OD_MM,
        matSecondary,
        'secondary'
      );

      // Verified Section 44-9 strut-top pickup turret ring (tilted exactly 9°15' inward)
      addCollar(
        [xTowerCenter, zTop, sign * yTop],
        58,
        24,
        sign === 1 ? -tiltRad : tiltRad,
        matPickup,
        `tubular-strut-top-ring-${side}`
      );

      // Bolt-on upper nose split flange collar
      addCollar(
        [xNoseSplitMm, zUpperBulkhead - 95, sign * (yRail + 40)],
        24,
        14,
        0,
        matNose,
        `tubular-nose-flange-up-${side}`
      );
      const upFlange = group.getObjectByName(`tubular-nose-flange-up-${side}`);
      if (upFlange) upFlange.rotation.z = Math.PI * 0.5;
    }

    // Removable/curved style twin-tower brace reference tie (sits high at 910 mm span)
    addTube(
      [xTowerCenter, zTop, yTop],
      [xTowerCenter, zTop, -yTop],
      STEEL_SECONDARY_OD_MM,
      matSecondary,
      'secondary',
      'tubular-strut-brace'
    );
  } else {
    // ------------------------------------------------------------------
    // Blank-page Double-Wishbone Tubular Front-End Concept
    // Preserves exact 2,400 mm wheelbase & existing wing/track envelope
    // ------------------------------------------------------------------
    const yLowerPivot = yRail + 22; // 451.05 mm outboard clevis on wide rail
    const yUpperPivot = yRail + 36; // 465.05 mm inboard upper-arm rail
    const zLowerPivot = 78.0; // level with static wheel hub Z = 165 -> slight roll-centre height
    const zUpperPivot = 296.0; // SLA short-long-arm height for progressive camber gain
    const zShockTop = 490.0; // Lower packaging under bonnet (76 mm lower than MacPherson strut top!)
    const yShockTop = 472.0;

    // Concept outboard upright balljoint stations matching existing wheel track envelope
    const yLowerBalljoint = 668.0;
    const zLowerBalljoint = 64.0;
    const yUpperBalljoint = 635.0;
    const zUpperBalljoint = 285.0;

    for (const sign of [1, -1] as const) {
      const side = sign === 1 ? 'left' : 'right';

      // Longitudinal upper rail carrying SLA upper wishbone pivots (parallel to lower rail)
      addTube(
        [xBulkheadMm, zUpperBulkhead - 120, sign * zCageFloorY],
        [xTowerAft, zUpperPivot, sign * yUpperPivot],
        STEEL_PRIMARY_OD_MM,
        matPrimary,
        'primary',
        `tubular-dw-upper-rear-${side}`
      );
      addTube(
        [xTowerAft, zUpperPivot, sign * yUpperPivot],
        [xTowerFore, zUpperPivot, sign * yUpperPivot],
        STEEL_PRIMARY_OD_MM,
        matPrimary,
        'primary',
        `tubular-dw-upper-pivot-rail-${side}`
      );
      addTube(
        [xTowerFore, zUpperPivot, sign * yUpperPivot],
        [xNoseSplitMm, zUpperBulkhead - 115, sign * (yRail + 40)],
        STEEL_SECONDARY_OD_MM,
        matSecondary,
        'secondary',
        `tubular-dw-upper-nose-rail-${side}`
      );

      // Vertical & diagonal truss struts linking lower wide-bay rail to upper pivot rail
      addTube(
        [xTowerFore, zRailLow, sign * yRail],
        [xTowerFore, zUpperPivot, sign * yUpperPivot],
        STEEL_PRIMARY_OD_MM,
        matPrimary,
        'primary'
      );
      addTube(
        [xTowerAft, zRailLow, sign * yRail],
        [xTowerAft, zUpperPivot, sign * yUpperPivot],
        STEEL_PRIMARY_OD_MM,
        matPrimary,
        'primary'
      );
      addTube(
        [xTowerCenter, zRailLow, sign * yRail],
        [xTowerFore, zUpperPivot, sign * yUpperPivot],
        STEEL_SECONDARY_OD_MM,
        matSecondary,
        'secondary'
      );
      addTube(
        [xTowerCenter, zRailLow, sign * yRail],
        [xTowerAft, zUpperPivot, sign * yUpperPivot],
        STEEL_SECONDARY_OD_MM,
        matSecondary,
        'secondary'
      );

      // Compact low-profile coilover shock hoop (clears flat Escort bonnet easily)
      addTube(
        [xTowerFore, zUpperPivot, sign * yUpperPivot],
        [xTowerCenter, zShockTop, sign * yShockTop],
        STEEL_PRIMARY_OD_MM,
        matPrimary,
        'primary',
        `tubular-dw-shock-hoop-f-${side}`
      );
      addTube(
        [xTowerAft, zUpperPivot, sign * yUpperPivot],
        [xTowerCenter, zShockTop, sign * yShockTop],
        STEEL_PRIMARY_OD_MM,
        matPrimary,
        'primary',
        `tubular-dw-shock-hoop-r-${side}`
      );
      addTube(
        [xTowerCenter, zShockTop, sign * yShockTop],
        [xBulkheadMm, zUpperBulkhead, sign * zCageFloorY],
        STEEL_SECONDARY_OD_MM,
        matSecondary,
        'secondary',
        `tubular-dw-shock-to-cage-${side}`
      );
      addTube(
        [xTowerCenter, zShockTop, sign * yShockTop],
        [xNoseSplitMm, zRailLow, sign * yRail],
        STEEL_SECONDARY_OD_MM,
        matSecondary,
        'secondary'
      );

      // Concept Upper & Lower Tubular A-Arms (orange — kinematic geometry preview)
      const lbj: [number, number, number] = [xTowerCenter, zLowerBalljoint, sign * yLowerBalljoint];
      const ubj: [number, number, number] = [xTowerCenter, zUpperBalljoint, sign * yUpperBalljoint];

      addTube([xTowerFore - 20, zLowerPivot, sign * yLowerPivot], lbj, 24, matWishbone, 'secondary', `concept-lower-arm-f-${side}`);
      addTube([xTowerAft + 20, zLowerPivot, sign * yLowerPivot], lbj, 24, matWishbone, 'secondary', `concept-lower-arm-r-${side}`);
      addTube([xTowerFore - 32, zUpperPivot, sign * yUpperPivot], ubj, 21, matWishbone, 'secondary', `concept-upper-arm-f-${side}`);
      addTube([xTowerAft + 32, zUpperPivot, sign * yUpperPivot], ubj, 21, matWishbone, 'secondary', `concept-upper-arm-r-${side}`);

      // Upright link & coilover shock/spring unit (visual concept)
      addTube(lbj, ubj, 26, matPickup, 'secondary', `concept-upright-${side}`);
      const shockLow: [number, number, number] = [xTowerCenter, zLowerBalljoint + 22, sign * (yLowerBalljoint - 62)];
      const shockHigh: [number, number, number] = [xTowerCenter, zShockTop - 12, sign * yShockTop];
      addTube(shockLow, shockHigh, 16, matCoilover, 'secondary', `concept-coilover-damper-${side}`);
      const sMidA: [number, number, number] = [
        shockLow[0],
        shockLow[1] + (shockHigh[1] - shockLow[1]) * 0.25,
        shockLow[2] + (shockHigh[2] - shockLow[2]) * 0.25,
      ];
      const sMidB: [number, number, number] = [
        shockLow[0],
        shockLow[1] + (shockHigh[1] - shockLow[1]) * 0.78,
        shockLow[2] + (shockHigh[2] - shockLow[2]) * 0.78,
      ];
      addTube(sMidA, sMidB, 56, matCoilSpring, 'secondary', `concept-coilover-spring-${side}`);

      // Bolt-on upper nose split flange collar
      addCollar(
        [xNoseSplitMm, zUpperBulkhead - 115, sign * (yRail + 40)],
        24,
        14,
        0,
        matNose,
        `tubular-nose-flange-up-${side}`
      );
      const upFlange = group.getObjectByName(`tubular-nose-flange-up-${side}`);
      if (upFlange) upFlange.rotation.z = Math.PI * 0.5;
    }
  }

  // ------------------------------------------------------------------
  // 3. Bolt-On Removable Tubular Slam-Panel & Cooling Frame
  //    (Sits strictly inside bare Escort Mk2 steel nose +1,975 mm)
  // ------------------------------------------------------------------
  if (showRemovableNose) {
    const zNoseUp = layout === 'macpherson-strut' ? zUpperBulkhead - 95 : zUpperBulkhead - 115;
    const yNoseUp = yRail + 40;

    for (const sign of [1, -1] as const) {
      const side = sign === 1 ? 'left' : 'right';
      // Forward lower & upper nose stubs
      addTube(
        [xNoseSplitMm, zRailLow, sign * yRail],
        [xNoseFrontMm, zRailLow, sign * yRail],
        STEEL_SECONDARY_OD_MM,
        matNose,
        'secondary',
        `tubular-nose-low-${side}`
      );
      addTube(
        [xNoseSplitMm, zNoseUp, sign * yNoseUp],
        [xNoseFrontMm, zNoseUp, sign * yNoseUp],
        STEEL_SECONDARY_OD_MM,
        matNose,
        'secondary',
        `tubular-nose-up-${side}`
      );
      // Vertical radiator/intercooler carrier upright
      addTube(
        [xNoseFrontMm, zRailLow, sign * yRail],
        [xNoseFrontMm, zNoseUp, sign * yNoseUp],
        STEEL_SECONDARY_OD_MM,
        matNose,
        'secondary',
        `tubular-nose-upright-${side}`
      );
    }
    // Lower front cross-bar & upper slam-panel bar
    addTube(
      [xNoseFrontMm, zRailLow, yRail],
      [xNoseFrontMm, zRailLow, -yRail],
      STEEL_SECONDARY_OD_MM,
      matNose,
      'secondary',
      'tubular-nose-lower-bar'
    );
    addTube(
      [xNoseFrontMm, zNoseUp, yNoseUp],
      [xNoseFrontMm, zNoseUp, -yNoseUp],
      STEEL_SECONDARY_OD_MM,
      matNose,
      'secondary',
      'tubular-nose-slam-bar'
    );
    // Twin vertical core-support struts framing radiator/oil cooler bay
    for (const sign of [1, -1] as const) {
      addTube(
        [xNoseFrontMm, zRailLow, sign * 290],
        [xNoseFrontMm, zNoseUp, sign * 290],
        19,
        matNose,
        'secondary'
      );
    }
  }

  // ------------------------------------------------------------------
  // 4. Exact Geometry Verification & UK Road-Legal / IVA Flags
  // ------------------------------------------------------------------
  const clearBayWidthMm = WIDE_BAY_CLEAR_HALF_MM * 2;
  const lsHeaderOuterWidthMm = LS_HEADER_OUTER_HALF_MM * 2;
  const lsHeaderClearancePerSideMm = WIDE_BAY_CLEAR_HALF_MM - LS_HEADER_OUTER_HALF_MM;
  const noseMarginMm = Number((ESCORT_STEEL_NOSE_X_MM - maxAbsXMm).toFixed(1));
  const bodyWidthMarginPerSideMm = Number((ESCORT_STEEL_HALF_WIDTH_MM - maxAbsYMm).toFixed(1));

  const primaryM = primaryLenMm / 1000;
  const secondaryM = secondaryLenMm / 1000;
  const totalTubeLengthM = Number((primaryM + secondaryM).toFixed(2));
  const estimatedSteelMassKg = Number(
    (
      primaryM * tubeMassKgPerM(STEEL_PRIMARY_OD_MM, STEEL_PRIMARY_WALL_MM) +
      secondaryM * tubeMassKgPerM(STEEL_SECONDARY_OD_MM, STEEL_SECONDARY_WALL_MM)
    ).toFixed(1)
  );

  const checks: TubularFrontCheckItem[] = [
    {
      id: 'body-envelope',
      label: 'Bodywork Envelope Fit',
      status: noseMarginMm >= 0 && bodyWidthMarginPerSideMm >= 0 ? 'pass' : 'track-only',
      detail: `Clears steel nose by ${noseMarginMm.toFixed(1)} mm and bare wing width by ${bodyWidthMarginPerSideMm.toFixed(1)} mm/side (WB ${s44.wheelbaseNominalMm} mm, Δ0.0 mm).`,
    },
    {
      id: 'wide-bay-clearance',
      label: 'Single Wide Engine Bay',
      status: lsHeaderClearancePerSideMm > 15 ? 'pass' : 'warning',
      detail: `${clearBayWidthMm.toFixed(0)} mm clear inner width (+${(clearBayWidthMm - s44.frontInnerRailWidthMm).toFixed(1)} mm vs stock Sec 44-9) — clears 6.0L LS V8 headers by ${lsHeaderClearancePerSideMm.toFixed(1)} mm/side${enginePreset !== 'none' ? ` (active: ${enginePreset})` : ''}.`,
    },
    {
      id: 'dvla-iva',
      label: 'UK DVLA 8-Point Rule / IVA',
      status: 'warning',
      detail:
        'Removing factory monocoque front rails & integrating a spaceframe clip affects original bodyshell identity points — expect DVLA radically altered assessment and likely IVA inspection (or Track-Only / Q-plate).',
    },
    {
      id: 'cage-tie-in',
      label: 'Full Cage / Spaceframe Tie-In',
      status: 'pass',
      detail:
        'Upper compression tubes and bulkhead outriggers tie straight back to the A-pillar / main rollcage nodes — required; standalone tubular front ends without a full cage are unsafe.',
    },
    {
      id: 'wheel-coverage',
      label: 'UK Road Arch & Tyre Coverage',
      status: wheelPokesOutsideArch ? 'track-only' : 'pass',
      detail: wheelPokesOutsideArch
        ? `Selected tyre protrudes past the ${archFlare} arch — TRACK ONLY until wider arches or deeper offset are fitted.`
        : `Fits within active ${archFlare} arch envelope; re-verify full-lock clearance & IVA 30°F/50°R tread coverage on physical mock-up.`,
    },
    {
      id: 'iva-projections-steering',
      label: 'IVA Edge Radii, Lamps & Steering',
      status: 'warning',
      detail:
        'Confirm collapsible steering column, exhaust heat shielding, lamp height/aim post-swap, and pedestrian-safe edge radii on removable nose brackets & tow eyes.',
    },
  ];

  const hasTrackOnly = checks.some((c) => c.status === 'track-only');

  return {
    group,
    geometries,
    materials,
    metrics: {
      layout,
      clearBayWidthMm,
      lsHeaderOuterWidthMm,
      lsHeaderClearancePerSideMm,
      bodyWidthMarginPerSideMm,
      noseMarginMm,
      wheelbaseMm: s44.wheelbaseNominalMm,
      wheelbaseDeltaMm: 0,
      trackDeltaMm: 0,
      totalTubeLengthM,
      estimatedSteelMassKg,
      primaryTubeSpec: `Ø${STEEL_PRIMARY_OD_MM} × ${STEEL_PRIMARY_WALL_MM} mm`,
      secondaryTubeSpec: `Ø${STEEL_SECONDARY_OD_MM} × ${STEEL_SECONDARY_WALL_MM} mm`,
      roadStatus: hasTrackOnly ? 'track-only' : 'iva-review',
      checks,
    },
  };
}
