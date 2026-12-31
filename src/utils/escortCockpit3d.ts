import * as THREE from 'three';
import {
  CageNode,
  EscortBrakeSystemType,
  EscortPedalBoxType,
} from '../types/engineering';

export interface EscortPedalBoxInfo {
  id: EscortPedalBoxType;
  label: string;
  shortLabel: string;
  summary: string;
}

export const ESCORT_PEDAL_BOX_OPTIONS: EscortPedalBoxInfo[] = [
  {
    id: 'floor-bias',
    label: 'Floor-Mounted Pedal Box',
    shortLabel: 'Floor Pedals',
    summary:
      'Standing floor-mounted steel cradle at driver footwell (x=925 mm) with bottom pivots & heel-toe pad spacing.',
  },
  {
    id: 'bulkhead-hanging',
    label: 'Bulkhead Hanging Pedal Box',
    shortLabel: 'Bulkhead Hanging',
    summary:
      'Top-hung folded-alloy pedal box bolted directly to vertical steel firewall (x=1045 mm) clearing the RHD steering shaft.',
  },
];

export interface EscortBrakeSystemInfo {
  id: EscortBrakeSystemType;
  label: string;
  shortLabel: string;
  cylindersSpec: string;
  summary: string;
}

export const ESCORT_BRAKE_SYSTEM_OPTIONS: EscortBrakeSystemInfo[] = [
  {
    id: 'twin-bias-cylinders',
    label: 'Twin Bias Master Cylinders + Balance Bar',
    shortLabel: 'Twin Bias M/Cs',
    cylindersSpec: '0.625" Front / 0.70" Rear + 0.75" Clutch + Remote Cable',
    summary:
      'Individual front/rear hydraulic cylinders linked via spherical balance bar, remote dash bias adjuster & triple bulkhead reservoirs.',
  },
  {
    id: 'tandem-mc-no-servo',
    label: 'Non-Servo Dual-Circuit Tandem M/C',
    shortLabel: 'Tandem M/C (No Servo)',
    cylindersSpec: '0.812" / 20.6 mm Dual-Circuit Tandem + Integral Reservoir',
    summary:
      'Compact cast-alloy non-servo tandem master cylinder clearing RH Weber 40/45 DCOE trumpets & plenum installations.',
  },
  {
    id: 'vacuum-servo-tandem',
    label: 'Standard 8" Vacuum Servo + Tandem M/C',
    shortLabel: 'Vacuum Servo + M/C',
    cylindersSpec: '8" (196 mm) Spun Booster Drum + Tandem M/C & Check Valve',
    summary:
      'Factory Mk2 / RS2000-style 8" vacuum brake booster & tandem cylinder protruding ~300 mm forward from bulkhead.',
  },
];

export interface EscortCockpit3DContext {
  cageRoot: THREE.Group;
  nodeById: Map<string, CageNode>;
  unitScale: number;
  rideHeightMm: number;
  pedalBoxType?: EscortPedalBoxType;
  brakeSystemType?: EscortBrakeSystemType;
  isSoftwareGl: boolean;
  toSceneVec: (p: { x: number; y: number; z: number }, unitScale: number, yLift?: number) => THREE.Vector3;
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
  matBracketSteel: THREE.Material;
  matAxleCase: THREE.Material;
  matChrome: THREE.Material;
  matGoldCad: THREE.Material;
  matBilletSilver: THREE.Material;
}

/**
 * Verified FIA Appendix J Art. 253.6 / FIA 8853-2016 & Motorsport UK NCR Ch. 7 App. 7
 * Escort Mk2 cockpit harness mounting coordinates (mm, vehicle sill datum z = 0).
 * Shared between 3D cockpit geometry and unit-test compliance verification.
 */
export const ESCORT_HARNESS_ANCHOR_SPEC = {
  driverSeatBaseX: 230,
  coDriverSeatBaseX: 235,
  seatBaseAboveFloorMm: 28,
  seatFrontBarX: 415,
  seatRearBarX: 145,
  seatCrossbarWidthMm: 35,
  // Shoulder straps (Main Hoop M2 harness bar at x = -26.72, z = 665)
  shoulderSlotOffsetX: -165, // local to seatBaseX -> x = 65 (driver)
  shoulderSlotHeightAboveSeatBase: 655, // z = 683 above floor
  shoulderSlotHalfSpacingMm: 72, // 144 mm C-to-C at seat slots
  shoulderBarHalfSpacingMm: 54, // 108 mm C-to-C at M2 bar -> 20.1° total FHR/HANS convergence
  // Lap belts (tunnel wall & inner sill independent ≥40 cm² × 5 mm counterplates, collinear 49.8°)
  lapAnchorOffsetX: -28, // x = 202 (driver), clears rear seat crossbar doubler (z = 0..63)
  lapAnchorHeightAboveFloorMm: 95,
  lapHipSlotOffsetX: -4, // x = 226 (driver), collinear between anchor (202,95) and buckle (262,166)
  lapHipSlotHeightAboveSeatBase: 95.4, // z = 123.4 above floor
  lapPlateSizeMm: 64, // 64 × 64 mm = 40.96 cm² (≥ 40 cm² FIA/MSUK min)
  lapPlateThickMm: 5, // ≥ 3 mm FIA/MSUK min
  // 6-Point twin anti-submarine crotch straps (independent bodyshell floorpan plates on +43 mm floorpan, NEVER seat rails)
  crotchSlotOffsetX: 36, // x = 266 (driver), centered in bucket shell trough (local x = 35)
  crotchSlotHeightAboveSeatBase: 44, // z = 72 above sill datum
  crotchFloorAnchorOffsetX: 9, // x = 239 (driver), 44 mm clear of rear rail, 16.75° rearward from buckle
  crotchFloorAnchorHalfSpacingMm: 52, // 104 mm C-to-C twin FIA 8853-2016 floorpan eyebolts
  crotchFloorAnchorEyeHeightMm: 51, // 43 mm floorpan top + 8 mm eyebolt center height
  crotchPlateSizeMm: 65, // 65 × 65 mm = 42.25 cm² each (≥ 40 cm² FIA/MSUK min)
  crotchPlateThickMm: 5, // ≥ 3 mm FIA/MSUK min
  // Rotary camlock buckle
  buckleOffsetX: 32, // x = 262 (driver)
  buckleHeightAboveSeatBase: 138, // z = 166 above floor
} as const;

/**
 * Builds the Ford Escort Mk1/Mk2 Group 4 rally cockpit interior:
 *  - Central Group 4 transmission tunnel with rectangular gear-shift cutout, gaiter bezel & shifter/handbrake
 *  - FIA Art. 253.16 transverse seat mounting crossmembers, sill/tunnel doublers & 2.5" L-rail side mounts
 *  - Contoured twin winged rally bucket seats with headrest & shoulder/lap/crotch harness pass-through slots
 *  - FIA 8853-2016 6-point rally harnesses (FHR-converged shoulder wrap on HML-HMR, collinear 49.8° tunnel/sill lap belts,
 *    independent bodyshell floorpan twin crotch anchors angled rearward) & forged 7/16" UNF eyebolts on ≥40 cm² × 5 mm plates
 *  - RHD collapsible steering column, 350 mm deep-dish rally wheel with 12-o'clock marker, Group 4 dash binnacle,
 *    3-pedal bias box, and co-driver alloy footrest (Sec 2.6).
 */
export function buildEscortCockpit3D(ctx: EscortCockpit3DContext): void {
  const {
    cageRoot,
    nodeById,
    unitScale,
    rideHeightMm,
    pedalBoxType = 'floor-bias',
    brakeSystemType = 'twin-bias-cylinders',
    isSoftwareGl,
    toSceneVec,
    disposableGeos,
    disposableMats,
    matBracketSteel,
    matAxleCase,
    matChrome,
    matGoldCad,
    matBilletSilver,
  } = ctx;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };

  // Materials specific to cockpit trim, tunnel steel, harnesses & suede wheel
  const matTunnelSteel = new THREE.MeshStandardMaterial({
    color: 0x3b4859,
    metalness: 0.64,
    roughness: 0.44,
    transparent: true,
    opacity: 0.86,
  });
  const matSeatShell = new THREE.MeshStandardMaterial({
    color: 0x111827,
    metalness: 0.25,
    roughness: 0.62,
  });
  const matSeatCushion = new THREE.MeshStandardMaterial({
    color: 0x1f2937,
    metalness: 0.08,
    roughness: 0.88,
  });
  const matHarnessRed = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.12,
    roughness: 0.68,
  });
  const matMarkerYellow = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.15,
    roughness: 0.55,
  });
  const matDashPanel = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.35,
    roughness: 0.58,
    transparent: true,
    opacity: 0.9,
  });
  const matBulkheadPanel = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.55,
    roughness: 0.52,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const matFluidReservoir = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.05,
    roughness: 0.28,
    transparent: true,
    opacity: 0.82,
  });
  const matAnodizedBlue = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    metalness: 0.72,
    roughness: 0.3,
  });
  const matBrassFitting = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.84,
    roughness: 0.28,
  });

  disposableMats.push(
    matTunnelSteel,
    matSeatShell,
    matSeatCushion,
    matHarnessRed,
    matMarkerYellow,
    matDashPanel,
    matBulkheadPanel,
    matFluidReservoir,
    matAnodizedBlue,
    matBrassFitting
  );

  // Reference datums from active Escort cage nodes (bulkheadX anchored to factory +1,000 mm datum, not FL footplate)
  const stLNode = nodeById.get('STL');
  const mlNode = nodeById.get('ML');
  const hmlNode = nodeById.get('HML');
  const hmrNode = nodeById.get('HMR');

  const bulkheadX = stLNode ? toSceneVec(stLNode, unitScale, rideHeightMm).x - 400 : 1000;
  const mainHoopX = mlNode ? toSceneVec(mlNode, unitScale, rideHeightMm).x : 0;
  const floorY = rideHeightMm; // Sill datum plane (vehicle z = 0)

  const addOrientedSpan = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    geoFactory: (len: number) => THREE.BufferGeometry,
    mat: THREE.Material
  ) => {
    const vec = b.clone().sub(a);
    const len = vec.length();
    if (len < 1) return;
    const mesh = new THREE.Mesh(trackGeo(geoFactory(len)), mat);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vec.normalize());
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = !isSoftwareGl;
    cageRoot.add(mesh);
  };

  // =========================================================================
  // 9. Central Group 4 Transmission Tunnel + Gear-Shift Cut-Out Aperture
  // =========================================================================
  const tunnelStartX = bulkheadX + 45; // 1045 (bulkhead bellhousing flange)
  const bellEndX = bulkheadX - 310; // 690 (rear of gearbox casing)
  const shifterFrontX = 535; // Forward edge of gear-lever aperture
  const shifterRearX = 395; // Aft edge of gear-lever aperture (140 mm long opening)
  const propshaftEndX = mainHoopX - 280; // -280 (rear heel-board transition)
  const diffTunnelEndX = mainHoopX - 580; // -580 (blends over rear axle nose)

  // A. Raised Group 4 Bellhousing Section (1045 -> 690, 268 mm base -> 196 mm crown, 250 mm tall)
  const bellLen = tunnelStartX - bellEndX;
  const bellShape = new THREE.Shape();
  bellShape.moveTo(-134, 0);
  bellShape.lineTo(-104, 212);
  bellShape.quadraticCurveTo(0, 268, 104, 212);
  bellShape.lineTo(134, 0);
  bellShape.lineTo(124, 0);
  bellShape.lineTo(96, 204);
  bellShape.quadraticCurveTo(0, 256, -96, 204);
  bellShape.lineTo(-124, 0);
  bellShape.closePath();

  const bellGeo = trackGeo(
    new THREE.ExtrudeGeometry(bellShape, { depth: bellLen, bevelEnabled: false })
  );
  bellGeo.rotateY(Math.PI * 0.5);
  const bellMesh = new THREE.Mesh(bellGeo, matTunnelSteel);
  bellMesh.position.set(bellEndX, floorY - 6, 0);
  cageRoot.add(bellMesh);

  // B. Tapered Transition Section (690 -> 535) down to main propshaft tunnel height
  const transLen = bellEndX - shifterFrontX;
  const transGeo = trackGeo(new THREE.BoxGeometry(transLen + 10, 224, 198));
  const transMesh = new THREE.Mesh(transGeo, matTunnelSteel);
  transMesh.position.set((bellEndX + shifterFrontX) * 0.5, floorY + 106, 0);
  transMesh.rotation.z = -0.14;
  cageRoot.add(transMesh);

  // C. Gear-Shift Cut-Out Zone (535 -> 395): open center aperture framed by LH/RH tunnel cheeks + bolted bezel
  const cutoutLen = shifterFrontX - shifterRearX;
  const sideWallGeo = trackGeo(new THREE.BoxGeometry(cutoutLen + 8, 196, 18));
  const crownShoulderGeo = trackGeo(new THREE.BoxGeometry(cutoutLen + 8, 14, 44));
  for (const sign of [1, -1]) {
    const wall = new THREE.Mesh(sideWallGeo, matTunnelSteel);
    wall.position.set((shifterFrontX + shifterRearX) * 0.5, floorY + 94, sign * 91);
    wall.rotation.x = sign * -0.12;
    const lip = new THREE.Mesh(crownShoulderGeo, matTunnelSteel);
    lip.position.set((shifterFrontX + shifterRearX) * 0.5, floorY + 194, sign * 62);
    cageRoot.add(wall, lip);
  }
  // Cut-out interior dark recess + silver bolted alloy gaiter bezel surrounding the 136×88 mm shifter hole
  const recessRimGeo = trackGeo(new THREE.BoxGeometry(cutoutLen + 18, 6, 128));
  const recessRim = new THREE.Mesh(recessRimGeo, matBilletSilver);
  recessRim.position.set((shifterFrontX + shifterRearX) * 0.5, floorY + 202, 0);
  // Carve visible dark cutout pit inside bezel
  const pitGeo = trackGeo(new THREE.BoxGeometry(cutoutLen - 16, 12, 82));
  const pit = new THREE.Mesh(pitGeo, matAxleCase);
  pit.position.set((shifterFrontX + shifterRearX) * 0.5, floorY + 199, 0);
  cageRoot.add(recessRim, pit);

  const bezelScrewGeo = trackGeo(new THREE.CylinderGeometry(3.2, 3.2, 10, 6));
  for (const sx of [shifterRearX + 6, (shifterRearX + shifterFrontX) * 0.5, shifterFrontX - 6]) {
    for (const sz of [-54, 54]) {
      const screw = new THREE.Mesh(bezelScrewGeo, matGoldCad);
      screw.position.set(sx, floorY + 205, sz);
      cageRoot.add(screw);
    }
  }

  // D. Aft Propshaft Tunnel (395 -> -280) + Rear Diff Nose Tunnel Flare (-280 -> -580)
  const aftLen = shifterRearX - propshaftEndX;
  const propShape = new THREE.Shape();
  propShape.moveTo(-102, 0);
  propShape.lineTo(-78, 166);
  propShape.quadraticCurveTo(0, 212, 78, 166);
  propShape.lineTo(102, 0);
  propShape.lineTo(92, 0);
  propShape.lineTo(70, 158);
  propShape.quadraticCurveTo(0, 200, -70, 158);
  propShape.lineTo(-92, 0);
  propShape.closePath();

  const propGeo = trackGeo(
    new THREE.ExtrudeGeometry(propShape, { depth: aftLen, bevelEnabled: false })
  );
  propGeo.rotateY(Math.PI * 0.5);
  const propMesh = new THREE.Mesh(propGeo, matTunnelSteel);
  propMesh.position.set(propshaftEndX, floorY - 6, 0);
  cageRoot.add(propMesh);

  const rearHumpLen = propshaftEndX - diffTunnelEndX;
  const rearHumpGeo = trackGeo(new THREE.BoxGeometry(rearHumpLen + 14, 215, 224));
  const rearHump = new THREE.Mesh(rearHumpGeo, matTunnelSteel);
  rearHump.position.set((propshaftEndX + diffTunnelEndX) * 0.5, floorY + 135, 0);
  rearHump.rotation.z = -0.26;
  cageRoot.add(rearHump);

  // E. Quick-Shift Gear Lever rising from the tunnel cutout + Fly-Off Hydraulic Handbrake
  const shifterBase = new THREE.Vector3((shifterFrontX + shifterRearX) * 0.5, floorY + 185, 0);
  const shifterTop = new THREE.Vector3(shifterBase.x - 52, floorY + 465, 22); // Cranked slightly aft & toward RHD driver
  addOrientedSpan(
    shifterBase,
    shifterTop,
    (len) => new THREE.CylinderGeometry(7.5, 9, len, 12),
    matChrome
  );
  const shifterCollarGeo = trackGeo(new THREE.CylinderGeometry(16, 16, 36, 14));
  const shifterCollar = new THREE.Mesh(shifterCollarGeo, matBilletSilver);
  shifterCollar.position.copy(shifterBase).lerp(shifterTop, 0.25);
  shifterCollar.rotation.z = 0.22;
  const gearKnobGeo = trackGeo(new THREE.SphereGeometry(22, 16, 12));
  const gearKnob = new THREE.Mesh(gearKnobGeo, matSeatShell);
  gearKnob.position.copy(shifterTop);
  cageRoot.add(shifterCollar, gearKnob);

  // Tunnel-mounted vertical rally hydraulic handbrake beside driver thigh (offset toward RHD driver)
  const hbBase = new THREE.Vector3(360, floorY + 200, 68);
  const hbTop = new THREE.Vector3(328, floorY + 485, 68);
  const hbBracketGeo = trackGeo(new THREE.BoxGeometry(110, 42, 42));
  const hbBracket = new THREE.Mesh(hbBracketGeo, matBracketSteel);
  hbBracket.position.set(370, floorY + 206, 68);
  addOrientedSpan(
    hbBase,
    hbTop,
    (len) => new THREE.CylinderGeometry(8, 10, len, 12),
    matBilletSilver
  );
  const hbGripGeo = trackGeo(new THREE.CylinderGeometry(13, 13, 105, 12));
  const hbGrip = new THREE.Mesh(hbGripGeo, matSeatShell);
  hbGrip.position.copy(hbTop).lerp(hbBase, 0.16);
  hbGrip.rotation.z = 0.12;
  cageRoot.add(hbBracket, hbGrip);

  // =========================================================================
  // 10. FIA Seat Mounting Crossmembers, Sill/Tunnel Doublers & Side Brackets
  // Positioned so both seat backs & headrests sit cleanly forward of Main Hoop (M1),
  // Harness Bar (M2 at x=-18.5) and Main Hoop Diagonal (M3), while clearing Door Bars (M9/M10)
  // =========================================================================
  const seatFrontBarX = 415;
  const seatRearBarX = 145;
  const seatCenterOffset = 345; // ±345 mm clear between tunnel (±102 mm) and door bars (±580 mm)
  const barInnerZ = 100; // Welded into tunnel side plate
  const barOuterZ = 605; // Welded into inner sill doubler plate
  const barY = floorY + 22; // Seat-mount datum (keeps seatBaseY = +28 mm for FIA harness angles)
  const floorPanBottomY = floorY + 29; // Exact Mk1/Mk2 cabin floorpan underside (z = +29..+43 mm)
  const floorPanTopY = floorY + 43;

  // Low-profile 35×16 mm crossmember spanning z = +29..+45 mm (flush with floorpan underside)
  const crossBarGeo = trackGeo(new THREE.BoxGeometry(35, 16, barOuterZ - barInnerZ));
  const crotchPlateGeo = trackGeo(
    new THREE.BoxGeometry(
      ESCORT_HARNESS_ANCHOR_SPEC.crotchPlateSizeMm,
      ESCORT_HARNESS_ANCHOR_SPEC.crotchPlateThickMm,
      ESCORT_HARNESS_ANCHOR_SPEC.crotchPlateSizeMm
    )
  );
  // Sill & tunnel doublers span z = +29..+63 mm (flush with underside, top clears lap belt plates at z = +63 mm)
  const sillDoublerGeo = trackGeo(new THREE.BoxGeometry(82, 34, 6));
  const tunnelDoublerGeo = trackGeo(new THREE.BoxGeometry(82, 34, 6));
  const railLGeo = trackGeo(new THREE.BoxGeometry(360, 28, 63)); // Sec 2.6 2½"×1" longitudinal L-rail base

  // Billet alloy multi-hole FIA side-mount bracket profile (with lower hole pattern active for 6'2" driver)
  const sideMountShape = new THREE.Shape();
  sideMountShape.moveTo(-185, 0);
  sideMountShape.lineTo(185, 0);
  sideMountShape.lineTo(175, 118);
  sideMountShape.lineTo(105, 126);
  sideMountShape.lineTo(-95, 96);
  sideMountShape.lineTo(-175, 92);
  sideMountShape.closePath();
  const sideMountGeo = trackGeo(
    new THREE.ExtrudeGeometry(sideMountShape, { depth: 5, bevelEnabled: false })
  );
  const seatBoltGeo = trackGeo(new THREE.CylinderGeometry(5.5, 5.5, 22, 8));
  seatBoltGeo.rotateX(Math.PI * 0.5);

  // =========================================================================
  // 11. Full-Height Modern Competition Bucket Seats + 12. 5-Point FIA Harnesses
  // =========================================================================
  // Modern competition bucket seat profile (900 mm tall FIA standard back silhouette with tapered headrest, NO wrap-around HANS ears)
  const bucketCenterShape = new THREE.Shape();
  bucketCenterShape.moveTo(-175, 12); // Lower rear pan corner
  bucketCenterShape.lineTo(215, 6); // Under-thigh bottom pan
  bucketCenterShape.lineTo(285, 95); // Front knee ramp lip
  bucketCenterShape.lineTo(260, 142); // Front thigh cushion crest
  bucketCenterShape.lineTo(105, 78); // Forward seat pan (in front of crotch slot)
  bucketCenterShape.lineTo(35, 42); // Central anti-sub crotch slot trough
  bucketCenterShape.lineTo(-75, 48); // Deep pelvis pocket
  bucketCenterShape.lineTo(-140, 185); // Lumbar transition
  bucketCenterShape.lineTo(-168, 420); // Mid-backrest
  bucketCenterShape.lineTo(-200, 645); // Shoulder wing harness zone
  bucketCenterShape.lineTo(-218, 755); // Neck recess
  bucketCenterShape.lineTo(-224, 875); // Headrest rear
  bucketCenterShape.lineTo(-165, 902); // Headrest crown (top peak)
  bucketCenterShape.lineTo(-125, 875); // Headrest top front
  bucketCenterShape.lineTo(-140, 755); // Headrest front chin
  bucketCenterShape.lineTo(-120, 650); // Upper chest/shoulder front face
  bucketCenterShape.lineTo(-85, 425); // Mid-back front face
  bucketCenterShape.lineTo(-65, 190); // Lumbar front face
  bucketCenterShape.lineTo(-130, 48); // Rear bucket pocket corner
  bucketCenterShape.lineTo(-175, 12);
  bucketCenterShape.closePath();

  const mainShellGeo = trackGeo(
    new THREE.ExtrudeGeometry(bucketCenterShape, { depth: 340, bevelEnabled: false })
  );
  mainShellGeo.translate(0, 0, -170);

  // Sculpted lateral thigh & rib/shoulder bolsters
  const sideWingShape = new THREE.Shape();
  sideWingShape.moveTo(-165, 18);
  sideWingShape.lineTo(220, 12);
  sideWingShape.lineTo(265, 175); // High lateral thigh bolster crest
  sideWingShape.lineTo(75, 145);
  sideWingShape.lineTo(-30, 130);
  sideWingShape.lineTo(-85, 380); // Lateral rib bolster
  sideWingShape.lineTo(-155, 610); // Shoulder flare
  sideWingShape.lineTo(-212, 635);
  sideWingShape.lineTo(-185, 440);
  sideWingShape.lineTo(-155, 230);
  sideWingShape.closePath();

  const sideWingGeo = trackGeo(
    new THREE.ExtrudeGeometry(sideWingShape, { depth: 42, bevelEnabled: false })
  );
  sideWingGeo.translate(0, 0, -21);

  // Padded fabric cushion inserts (lumbar, mid-back, headrest and split-thigh cushions)
  const lumbarPadGeo = trackGeo(new THREE.BoxGeometry(32, 190, 240));
  const midBackPadGeo = trackGeo(new THREE.BoxGeometry(26, 215, 250));
  const headrestPadGeo = trackGeo(new THREE.BoxGeometry(28, 125, 185));
  const splitThighPadGeo = trackGeo(new THREE.BoxGeometry(150, 42, 108));

  // 5-Point Harness provisions: molded bezels for shoulder, lap, and central anti-sub crotch slot
  const bezelSlotGeo = trackGeo(new THREE.BoxGeometry(16, 52, 78));
  const lapBezelSlotGeo = trackGeo(new THREE.BoxGeometry(58, 24, 18));
  const crotchBezelGeo = trackGeo(new THREE.BoxGeometry(54, 14, 38));

  // 5-Point rotary camlock buckle with circular release knob
  const camlockGeo = trackGeo(new THREE.CylinderGeometry(34, 34, 18, 18));
  const camlockKnobGeo = trackGeo(new THREE.CylinderGeometry(20, 20, 22, 16));
  const eyeboltPlateGeo = trackGeo(new THREE.BoxGeometry(64, 64, 5));
  const eyeboltRingGeo = trackGeo(new THREE.TorusGeometry(13, 4.2, 8, 16));
  const strapHGeo = (len: number) => new THREE.BoxGeometry(50, 9, len);
  const strapLapGeo = (len: number) => new THREE.BoxGeometry(64, 9, len);

  const pHml = hmlNode ? toSceneVec(hmlNode, unitScale, rideHeightMm) : new THREE.Vector3(-27, floorY + 665, -574);
  const pHmr = hmrNode ? toSceneVec(hmrNode, unitScale, rideHeightMm) : new THREE.Vector3(-27, floorY + 665, 574);
  const harnessCollarGeo = trackGeo(new THREE.CylinderGeometry(26, 26, 10, 16));
  harnessCollarGeo.rotateX(Math.PI * 0.5);

  for (const sideSign of [1, -1]) {
    const isDriver = sideSign === 1; // +345 RHD Driver, -345 LHD Co-Driver
    const seatZ = sideSign * seatCenterOffset;
    const barMidZ = sideSign * ((barInnerZ + barOuterZ) * 0.5);

    // 10a. Twin FIA Transverse Seat Crossmembers + Sill/Tunnel Spreader Plates (seated >= +29 mm floorpan underside)
    const sideLabel = isDriver ? 'right' : 'left';
    for (const bx of [seatFrontBarX, seatRearBarX]) {
      const cBar = new THREE.Mesh(crossBarGeo, matBracketSteel);
      cBar.name = `escort-seat-crossbar-${sideLabel}-${bx}`;
      cBar.position.set(bx, floorPanBottomY + 8, barMidZ);
      cBar.castShadow = !isSoftwareGl;
      cageRoot.add(cBar);

      const sillPlate = new THREE.Mesh(sillDoublerGeo, matBracketSteel);
      sillPlate.name = `escort-seat-sill-doubler-${sideLabel}-${bx}`;
      sillPlate.position.set(bx, floorPanBottomY + 17, sideSign * (barOuterZ + 3));
      const tunPlate = new THREE.Mesh(tunnelDoublerGeo, matBracketSteel);
      tunPlate.name = `escort-seat-tunnel-doubler-${sideLabel}-${bx}`;
      tunPlate.position.set(bx, floorPanBottomY + 17, sideSign * (barInnerZ - 2));
      cageRoot.add(sillPlate, tunPlate);
    }

    // Note: Per FIA Appendix J Art. 253.6.2 & Motorsport UK NCR Ch. 7 App. 7,
    // harness straps are NEVER anchored to the seats or seat crossmember supports;
    // the twin 6-point anti-sub crotch plates bolt independently to the bodyshell floorpan below.

    // 10b. Longitudinal Sec 2.6 L-Rail Mounts & Alloy Side-Mount Brackets
    for (const offsetZ of [-184, 184]) {
      const mountZ = seatZ + offsetZ;
      const lRail = new THREE.Mesh(railLGeo, matBracketSteel);
      lRail.position.set((seatFrontBarX + seatRearBarX) * 0.5, barY + 31, mountZ);
      const sMount = new THREE.Mesh(sideMountGeo, matBilletSilver);
      sMount.position.set((seatFrontBarX + seatRearBarX) * 0.5, barY + 45, mountZ - 2.5);
      cageRoot.add(lRail, sMount);

      // Low mounting holes active for 6'2" driver (lowest hole setting on alloy bracket)
      for (const [bx, by] of [
        [125, 76],
        [-115, 58],
      ]) {
        const bolt = new THREE.Mesh(seatBoltGeo, matGoldCad);
        bolt.position.set((seatFrontBarX + seatRearBarX) * 0.5 + bx, barY + 38 + by, mountZ);
        cageRoot.add(bolt);
      }
    }

    // 11. Modern Full-Height Competition Bucket Seat Shell + Bolsters + Cushions
    // Positioned forward of Main Hoop (M1), Harness Bar (M2) & Diagonal (M3) for zero tube interference
    const seatBaseX = isDriver ? 230 : 235;
    const seatBaseY = barY + 6; // Seated low inside side-mount brackets (~28 mm above sill floor pan)

    const shell = new THREE.Mesh(mainShellGeo, matSeatShell);
    shell.position.set(seatBaseX, seatBaseY, seatZ);
    shell.castShadow = !isSoftwareGl;
    shell.receiveShadow = !isSoftwareGl;
    cageRoot.add(shell);

    // Lateral bolsters
    for (const wingOff of [-182, 182]) {
      const wing = new THREE.Mesh(sideWingGeo, matSeatCushion);
      wing.position.set(seatBaseX, seatBaseY, seatZ + wingOff);
      wing.castShadow = !isSoftwareGl;
      cageRoot.add(wing);
    }

    // Cushion inserts (lumbar, mid-back, headrest)
    const lumbarPad = new THREE.Mesh(lumbarPadGeo, matSeatCushion);
    lumbarPad.position.set(seatBaseX - 58, seatBaseY + 235, seatZ);
    lumbarPad.rotation.z = -0.16;

    const midBackPad = new THREE.Mesh(midBackPadGeo, matSeatCushion);
    midBackPad.position.set(seatBaseX - 98, seatBaseY + 445, seatZ);
    midBackPad.rotation.z = -0.16;

    const headrestPad = new THREE.Mesh(headrestPadGeo, matSeatCushion);
    headrestPad.position.set(seatBaseX - 132, seatBaseY + 815, seatZ);
    headrestPad.rotation.z = -0.12;

    // Split dual-thigh cushions leaving central 5-point anti-submarine harness channel
    for (const thighZ of [-78, 78]) {
      const tPad = new THREE.Mesh(splitThighPadGeo, matSeatCushion);
      tPad.position.set(seatBaseX + 165, seatBaseY + 98, seatZ + thighZ);
      tPad.rotation.z = -0.22;
      cageRoot.add(tPad);
    }
    cageRoot.add(lumbarPad, midBackPad, headrestPad);

    // 6-Point FIA 8853-2016 Harness Provisions (Molded Bezels):
    // A. Twin Upper Shoulder-Belt Bezels
    const slotY = seatBaseY + ESCORT_HARNESS_ANCHOR_SPEC.shoulderSlotHeightAboveSeatBase;
    const slotX = seatBaseX + ESCORT_HARNESS_ANCHOR_SPEC.shoulderSlotOffsetX;
    for (const sOff of [
      -ESCORT_HARNESS_ANCHOR_SPEC.shoulderSlotHalfSpacingMm,
      ESCORT_HARNESS_ANCHOR_SPEC.shoulderSlotHalfSpacingMm,
    ]) {
      const bez = new THREE.Mesh(bezelSlotGeo, matBilletSilver);
      bez.position.set(slotX, slotY, seatZ + sOff);
      bez.rotation.z = 0.24;
      cageRoot.add(bez);
    }

    // B. Twin Lateral Lap-Belt Bezels (aligned collinearly at 49.8° between eyebolts & camlock)
    const lapHipX = seatBaseX + ESCORT_HARNESS_ANCHOR_SPEC.lapHipSlotOffsetX;
    const lapHipY = seatBaseY + ESCORT_HARNESS_ANCHOR_SPEC.lapHipSlotHeightAboveSeatBase;
    for (const sOff of [-184, 184]) {
      const lBez = new THREE.Mesh(lapBezelSlotGeo, matBilletSilver);
      lBez.position.set(lapHipX, lapHipY, seatZ + sOff);
      lBez.rotation.z = 0.45;
      cageRoot.add(lBez);
    }

    // C. Center Anti-Submarine Crotch Strap Slot Bezel (centered in seat pan trough at local x = +36)
    const crotchSlotX = seatBaseX + ESCORT_HARNESS_ANCHOR_SPEC.crotchSlotOffsetX;
    const crotchSlotY = seatBaseY + ESCORT_HARNESS_ANCHOR_SPEC.crotchSlotHeightAboveSeatBase;
    const crotchBez = new THREE.Mesh(crotchBezelGeo, matBilletSilver);
    crotchBez.position.set(crotchSlotX, crotchSlotY, seatZ);
    crotchBez.rotation.z = -0.18;
    cageRoot.add(crotchBez);

    // 12. FIA 8853-2016 6-Point Rally Harness Straps & Rotary Camlock Buckle
    const bucklePos = new THREE.Vector3(
      seatBaseX + ESCORT_HARNESS_ANCHOR_SPEC.buckleOffsetX,
      seatBaseY + ESCORT_HARNESS_ANCHOR_SPEC.buckleHeightAboveSeatBase,
      seatZ
    );
    const camlock = new THREE.Mesh(camlockGeo, matBilletSilver);
    camlock.position.copy(bucklePos);
    camlock.rotation.z = -0.32;
    const camlockKnob = new THREE.Mesh(camlockKnobGeo, matMarkerYellow);
    camlockKnob.position.copy(bucklePos);
    camlockKnob.rotation.z = -0.32;
    cageRoot.add(camlock, camlockKnob);

    // 1 & 2: Shoulder straps wrapping around HML–HMR harness bar with 20.1° FHR/HANS inward convergence
    for (const sSign of [-1, 1]) {
      const slotOff = sSign * ESCORT_HARNESS_ANCHOR_SPEC.shoulderSlotHalfSpacingMm;
      const barOff = sSign * ESCORT_HARNESS_ANCHOR_SPEC.shoulderBarHalfSpacingMm;
      const barZ = seatZ + barOff;
      const tBar = THREE.MathUtils.clamp((barZ - pHml.z) / Math.max(1, pHmr.z - pHml.z), 0, 1);
      const barAnchor = new THREE.Vector3(
        THREE.MathUtils.lerp(pHml.x, pHmr.x, tBar),
        THREE.MathUtils.lerp(pHml.y, pHmr.y, tBar),
        barZ
      );
      const slotPos = new THREE.Vector3(slotX + 10, slotY, seatZ + slotOff);
      const chestMid = new THREE.Vector3(seatBaseX - 105, seatBaseY + 395, seatZ + slotOff * 0.72);
      const buckleTop = new THREE.Vector3(bucklePos.x - 12, bucklePos.y + 14, seatZ + slotOff * 0.32);

      // Wrap collar around harness bar + flanking billet anti-slip locator shaft collars
      const wrapRing = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(23, 23, 50, 14)),
        matHarnessRed
      );
      wrapRing.rotation.x = Math.PI * 0.5;
      wrapRing.position.copy(barAnchor);
      cageRoot.add(wrapRing);

      for (const collarOff of [-30, 30]) {
        const collar = new THREE.Mesh(harnessCollarGeo, matBilletSilver);
        collar.position.set(barAnchor.x, barAnchor.y, barAnchor.z + collarOff);
        cageRoot.add(collar);
      }

      addOrientedSpan(barAnchor, slotPos, (len) => strapHGeo(len), matHarnessRed);
      addOrientedSpan(slotPos, chestMid, (len) => strapHGeo(len), matHarnessRed);
      addOrientedSpan(chestMid, buckleTop, (len) => strapHGeo(len), matHarnessRed);
    }

    // 3 & 4: Lap Belts + FIA 7/16" UNF Forged Eyebolts on 64×64×5 mm (40.96 cm²) tunnel & inner-sill plates
    // Positioned at x = seatBaseX - 28, z = +95 mm above floor -> collinear 49.8° straight through hip slots
    const lapAnchorX = seatBaseX + ESCORT_HARNESS_ANCHOR_SPEC.lapAnchorOffsetX;
    const lapAnchorY = floorY + ESCORT_HARNESS_ANCHOR_SPEC.lapAnchorHeightAboveFloorMm;
    const inAnchor = new THREE.Vector3(lapAnchorX, lapAnchorY, sideSign * 92);
    const outAnchor = new THREE.Vector3(lapAnchorX, lapAnchorY, sideSign * 610);
    for (const anchor of [inAnchor, outAnchor]) {
      const plate = new THREE.Mesh(eyeboltPlateGeo, matBracketSteel);
      plate.position.copy(anchor);
      plate.rotation.y = Math.PI * 0.5;
      const eye = new THREE.Mesh(eyeboltRingGeo, matGoldCad);
      eye.position.set(anchor.x, anchor.y + 4, anchor.z + (anchor.z > seatZ ? -14 : 14));
      cageRoot.add(plate, eye);

      const bSide = new THREE.Vector3(
        bucklePos.x,
        bucklePos.y,
        bucklePos.z + (anchor.z > seatZ ? 28 : -28)
      );
      const hipPos = new THREE.Vector3(
        lapHipX,
        lapHipY,
        seatZ + (anchor.z > seatZ ? 180 : -180)
      );
      addOrientedSpan(anchor, hipPos, (len) => strapLapGeo(len), matHarnessRed);
      addOrientedSpan(hipPos, bSide, (len) => strapLapGeo(len), matHarnessRed);
    }

    // 5 & 6: Twin FIA 8853-2016 Anti-Submarine Crotch Straps (6-point harness)
    // Bolted independently on top of the +43 mm bodyshell floorpan via twin 65×65×5 mm (42.25 cm²) steel counterplates
    // + 7/16" UNF eyebolts (NEVER anchored to seat rails), angled 16.75° rearward from the rotary buckle
    const crotchFloorX = seatBaseX + ESCORT_HARNESS_ANCHOR_SPEC.crotchFloorAnchorOffsetX;
    const crotchPlateY = floorPanTopY + ESCORT_HARNESS_ANCHOR_SPEC.crotchPlateThickMm * 0.5;
    const crotchEyeY = floorY + ESCORT_HARNESS_ANCHOR_SPEC.crotchFloorAnchorEyeHeightMm;
    for (const cSign of [-1, 1]) {
      const cOff = cSign * ESCORT_HARNESS_ANCHOR_SPEC.crotchFloorAnchorHalfSpacingMm;
      const flAnchor = new THREE.Vector3(crotchFloorX, crotchEyeY, seatZ + cOff);
      const fPlate = new THREE.Mesh(crotchPlateGeo, matBracketSteel);
      fPlate.name = `escort-crotch-plate-${sideLabel}-${cSign > 0 ? 'outer' : 'inner'}`;
      fPlate.position.set(crotchFloorX, crotchPlateY, seatZ + cOff);
      const fEye = new THREE.Mesh(eyeboltRingGeo, matGoldCad);
      fEye.position.set(flAnchor.x, flAnchor.y + 8, flAnchor.z);
      cageRoot.add(fPlate, fEye);

      const slotCrotchPoint = new THREE.Vector3(crotchSlotX, crotchSlotY, seatZ + cSign * 14);
      const buckleBottom = new THREE.Vector3(bucklePos.x + 8, bucklePos.y - 12, seatZ + cSign * 12);

      addOrientedSpan(flAnchor, slotCrotchPoint, (len) => strapHGeo(len), matHarnessRed);
      addOrientedSpan(slotCrotchPoint, buckleBottom, (len) => strapHGeo(len), matHarnessRed);
    }
  }

  // =========================================================================
  // 13. RHD Rally Steering Wheel & Column, Dash Binnacle, 3-Pedal Box & Footrest
  // Calibrated for 6ft 2in driver reach: steering column at 22.5° rake, 350 mm deep-dish wheel,
  // and forward-mounted bias pedal box giving 960 mm buttock-to-pedal leg extension
  // =========================================================================
  const driverZ = seatCenterOffset; // +345 (UK Boreham RHD driver side)
  const coDriverZ = -seatCenterOffset; // -345 (Left-hand co-driver side)

  // A. Minimalist Escort Mk2 Group 4 Alloy Dash Binnacle + 6-Gauge Instrument Panel
  const dashWidth = 1170;
  const dashTopGeo = trackGeo(new THREE.BoxGeometry(155, 16, dashWidth));
  const dashFaceGeo = trackGeo(new THREE.BoxGeometry(14, 155, dashWidth));
  const dashTop = new THREE.Mesh(dashTopGeo, matDashPanel);
  dashTop.position.set(bulkheadX - 95, floorY + 662, 0);
  const dashFace = new THREE.Mesh(dashFaceGeo, matDashPanel);
  dashFace.position.set(bulkheadX - 160, floorY + 585, 0);
  dashFace.rotation.z = -0.14;
  cageRoot.add(dashTop, dashFace);

  const gaugeBezelGeo = trackGeo(new THREE.CylinderGeometry(40, 40, 14, 18));
  gaugeBezelGeo.rotateZ(Math.PI * 0.5);
  const gaugeFaceGeo = trackGeo(new THREE.CylinderGeometry(34, 34, 16, 18));
  gaugeFaceGeo.rotateZ(Math.PI * 0.5);
  for (const gz of [driverZ - 75, driverZ, driverZ + 75, driverZ + 150, -40, 55]) {
    const bez = new THREE.Mesh(gaugeBezelGeo, matChrome);
    bez.position.set(bulkheadX - 166, floorY + 592, gz);
    const face = new THREE.Mesh(gaugeFaceGeo, matSeatShell);
    face.position.set(bulkheadX - 167, floorY + 592, gz);
    cageRoot.add(bez, face);
  }

  // B. Collapsible Rally Steering Column + 350 mm Deep-Dish 3-Spoke Wheel
  // Positioned for 6'2" driver: wheel center at bulkheadX - 475 (525 mm from bulkhead), height floorY + 595 mm
  // giving 535 mm reach from shoulders for optimal 105° rally elbow bend
  const colFirewall = new THREE.Vector3(bulkheadX + 35, floorY + 390, driverZ);
  const wheelCenter = new THREE.Vector3(bulkheadX - 475, floorY + 595, driverZ);
  const wheelDir = wheelCenter.clone().sub(colFirewall).normalize();
  const bossPos = wheelCenter.clone().addScaledVector(wheelDir, -70);

  // Outer column jacket + inner shaft + bulkhead rubber boot
  addOrientedSpan(
    colFirewall,
    bossPos,
    (len) => new THREE.CylinderGeometry(20, 22, len, 14),
    matAxleCase
  );
  addOrientedSpan(
    bossPos,
    wheelCenter,
    (len) => new THREE.CylinderGeometry(28, 34, len, 14),
    matSeatShell
  );

  // Build 350 mm dished steering wheel oriented cleanly perpendicular to steering column axis
  const wheelGrp = new THREE.Group();
  wheelGrp.position.copy(wheelCenter);
  wheelGrp.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), wheelDir);

  const rimGeo = trackGeo(new THREE.TorusGeometry(172, 16, 14, 32));
  rimGeo.rotateY(Math.PI * 0.5);
  const rim = new THREE.Mesh(rimGeo, matSeatShell);
  wheelGrp.add(rim);

  // Yellow 12-o'clock top-dead-center rally tape band
  const markerGeo = trackGeo(new THREE.CylinderGeometry(18.5, 18.5, 32, 14));
  markerGeo.rotateX(Math.PI * 0.5);
  const marker = new THREE.Mesh(markerGeo, matMarkerYellow);
  marker.position.set(0, 172, 0);
  wheelGrp.add(marker);

  // 3 Dished Brushed-Alloy Spokes (9 o'clock, 3 o'clock, 6 o'clock) with lightening speed holes + center hub
  const hubGeo = trackGeo(new THREE.CylinderGeometry(36, 36, 20, 16));
  hubGeo.rotateZ(Math.PI * 0.5);
  const hub = new THREE.Mesh(hubGeo, matBilletSilver);
  hub.position.set(-28, 0, 0);
  wheelGrp.add(hub);

  const holeGeo = trackGeo(new THREE.CylinderGeometry(5, 5, 8, 10));
  holeGeo.rotateZ(Math.PI * 0.5);

  for (const ang of [0, Math.PI, -Math.PI * 0.5]) {
    const pInner = new THREE.Vector3(-26, Math.sin(ang) * 32, Math.cos(ang) * 32);
    const pOuter = new THREE.Vector3(0, Math.sin(ang) * 165, Math.cos(ang) * 165);
    const sVec = pOuter.clone().sub(pInner);
    const spokeGeo = trackGeo(new THREE.BoxGeometry(6, 28, sVec.length()));
    const spoke = new THREE.Mesh(spokeGeo, matBilletSilver);
    spoke.position.copy(pInner).add(pOuter).multiplyScalar(0.5);
    spoke.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), sVec.normalize());
    wheelGrp.add(spoke);

    // Drilled speed holes in spokes
    for (const hFrac of [0.38, 0.65]) {
      const hPos = pInner.clone().lerp(pOuter, hFrac);
      const hMesh = new THREE.Mesh(holeGeo, matAxleCase);
      hMesh.position.copy(hPos);
      wheelGrp.add(hMesh);
    }
  }
  cageRoot.add(wheelGrp);

  // C. RHD Pedal Box (Floor-Mounted Standing vs Bulkhead Top-Hung) & Brake Hydraulic System
  // RHD lateral layout (facing +X): Clutch inboard near tunnel (-Z), Brake center, Throttle outboard (+Z)
  const firewallX = bulkheadX + 45; // 1045 (matches bellhousing flange & engine-bay firewall face)
  const zClutch = driverZ - 82; // +263 (inboard next to Gr.4 tunnel)
  const zBrake = driverZ; // +345 (center)
  const zThrottle = driverZ + 78; // +423 (outboard by RH footwell sill)

  const pedalPadGeo = trackGeo(new THREE.BoxGeometry(10, 62, 46));
  const throttlePadGeo = trackGeo(new THREE.BoxGeometry(10, 96, 36));
  const boltGeo = trackGeo(new THREE.CylinderGeometry(5, 5, 10, 6));
  boltGeo.rotateZ(Math.PI * 0.5);

  const addMasterCylinder = (
    baseX: number,
    cy: number,
    cz: number,
    len: number,
    radius: number,
    isTandem: boolean
  ) => {
    const flange = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(10, isTandem ? 64 : 48, isTandem ? 76 : 42)),
      matBilletSilver
    );
    flange.position.set(baseX + 5, cy, cz);
    cageRoot.add(flange);

    const body = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius, radius + 2, len, 14)),
      matBilletSilver
    );
    body.rotation.z = -Math.PI * 0.5; // +radius -> +X front, +2 rear flange against bulkhead
    body.position.set(baseX + 10 + len * 0.5, cy, cz);
    cageRoot.add(body);

    const noseCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, 12, 12)),
      matBrassFitting
    );
    noseCap.rotation.z = Math.PI * 0.5;
    noseCap.position.set(baseX + 10 + len + 6, cy, cz);
    cageRoot.add(noseCap);

    // M10 / AN-3 brass outlet fittings
    const portCount = isTandem ? 2 : 1;
    for (let p = 0; p < portCount; p++) {
      const portX = baseX + 36 + p * 54;
      const union = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(5, 5, 16, 6)),
        matBrassFitting
      );
      if (isTandem) {
        union.rotation.x = Math.PI * 0.5;
        union.position.set(portX, cy, cz + radius + 6);
      } else {
        union.position.set(portX, cy + radius + 6, cz);
      }
      cageRoot.add(union);
    }
  };

  if (pedalBoxType === 'bulkhead-hanging') {
    // 1. Top-Hung Bulkhead Pedal Cradle bolted directly to upper vertical firewall (clear below steering column)
    const pivotX = firewallX - 76; // 969
    const pivotY = floorY + 344; // 54 mm below steering column center at x=1035 (floorY+390)

    const backPlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(8, 124, 232)),
      matBracketSteel
    );
    backPlate.position.set(firewallX - 4, floorY + 332, driverZ - 2);
    cageRoot.add(backPlate);

    for (const bz of [driverZ - 98, driverZ + 94]) {
      for (const by of [floorY + 284, floorY + 382]) {
        const bolt = new THREE.Mesh(boltGeo, matGoldCad);
        bolt.position.set(firewallX + 4, by, bz);
        cageRoot.add(bolt);
      }
      const cheek = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(92, 108, 8)),
        matBracketSteel
      );
      cheek.position.set(firewallX - 46, floorY + 334, bz);
      cageRoot.add(cheek);
    }

    // Upper cross-shaft & hanging pedals
    const pivotShaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(8, 8, 224, 12)),
      matChrome
    );
    pivotShaft.rotation.x = Math.PI * 0.5;
    pivotShaft.position.set(pivotX, pivotY, driverZ - 2);
    cageRoot.add(pivotShaft);

    for (const [pz, isThrottle] of [
      [zClutch, false],
      [zBrake, false],
      [zThrottle, true],
    ] as const) {
      const pPivot = new THREE.Vector3(pivotX, pivotY, pz);
      const pKnee = new THREE.Vector3(pivotX - 18, floorY + 235, pz);
      const pPadPos = new THREE.Vector3(
        bulkheadX - (isThrottle ? 108 : 92),
        floorY + (isThrottle ? 132 : 152),
        pz
      );
      addOrientedSpan(
        pPivot,
        pKnee,
        (len) => new THREE.BoxGeometry(16, len, 10),
        matBilletSilver
      );
      addOrientedSpan(
        pKnee,
        pPadPos,
        (len) => new THREE.BoxGeometry(14, len, 10),
        matBilletSilver
      );
      const pad = new THREE.Mesh(isThrottle ? throttlePadGeo : pedalPadGeo, matChrome);
      pad.position.copy(pPadPos);
      pad.rotation.z = -0.24;
      cageRoot.add(pad);
    }
  } else {
    // 2. Floor-Mounted Standing Pedal Box seated cleanly on flat driver footwell floor
    const pedalFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(136, 48, 245)),
      matBracketSteel
    );
    pedalFrame.position.set(bulkheadX - 75, floorY + 26, driverZ - 2);
    cageRoot.add(pedalFrame);

    for (const gz of [driverZ - 118, driverZ + 114]) {
      const sideRib = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(126, 74, 8)),
        matBracketSteel
      );
      sideRib.position.set(bulkheadX - 75, floorY + 46, gz);
      cageRoot.add(sideRib);
    }

    const floorShaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(8, 8, 232, 12)),
      matChrome
    );
    floorShaft.rotation.x = Math.PI * 0.5;
    floorShaft.position.set(bulkheadX - 58, floorY + 42, driverZ - 2);
    cageRoot.add(floorShaft);

    for (const [pz, isThrottle] of [
      [zClutch, false],
      [zBrake, false],
      [zThrottle, true],
    ] as const) {
      const pPivot = new THREE.Vector3(bulkheadX - 58, floorY + 42, pz);
      const pPadPos = new THREE.Vector3(
        bulkheadX - (isThrottle ? 108 : 92),
        floorY + (isThrottle ? 160 : 190),
        pz
      );
      addOrientedSpan(
        pPivot,
        pPadPos,
        (len) => new THREE.BoxGeometry(14, len, 10),
        matBilletSilver
      );
      const pad = new THREE.Mesh(isThrottle ? throttlePadGeo : pedalPadGeo, matChrome);
      pad.position.copy(pPadPos);
      pad.rotation.z = -0.22;
      cageRoot.add(pad);
    }
  }

  // Hydraulic Brake Master Cylinder / Bias Bar / Vacuum Servo Package
  const cylY = pedalBoxType === 'bulkhead-hanging' ? floorY + 336 : floorY + 82;
  const cylStartX = pedalBoxType === 'bulkhead-hanging' ? firewallX : bulkheadX - 10;

  if (brakeSystemType === 'twin-bias-cylinders') {
    // Spherical balance bar + pushrods
    const barX = pedalBoxType === 'bulkhead-hanging' ? firewallX - 42 : bulkheadX - 42;
    const balanceBar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5.5, 5.5, 86, 10)),
      matGoldCad
    );
    balanceBar.rotation.x = Math.PI * 0.5;
    balanceBar.position.set(barX, cylY, zBrake);
    cageRoot.add(balanceBar);

    const knob = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(16, 16, 22, 14)),
      matAnodizedBlue
    );
    knob.rotation.z = Math.PI * 0.5;
    knob.position.set(bulkheadX - 172, floorY + 518, driverZ - 145);
    cageRoot.add(knob);

    const biasCableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(barX, cylY, zBrake - 42),
      new THREE.Vector3(barX - 45, cylY + 120, driverZ - 95),
      new THREE.Vector3(bulkheadX - 135, floorY + 420, driverZ - 135),
      new THREE.Vector3(bulkheadX - 166, floorY + 518, driverZ - 145),
    ]);
    cageRoot.add(
      new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(biasCableCurve, 20, 4.5, 6, false)),
        matSeatShell
      )
    );

    // Individual Front Brake, Rear Brake, and Hydraulic Clutch Master Cylinders
    addMasterCylinder(cylStartX, cylY, zBrake - 26, 114, 15, false);
    addMasterCylinder(cylStartX, cylY, zBrake + 26, 114, 15, false);
    addMasterCylinder(cylStartX, cylY, zClutch, 110, 14.5, false);

    for (const cz of [zClutch, zBrake - 26, zBrake + 26]) {
      const pushrod = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4, 4, 48, 8)),
        matChrome
      );
      pushrod.rotation.z = Math.PI * 0.5;
      pushrod.position.set(cylStartX - 22, cylY, cz);
      cageRoot.add(pushrod);
    }

    // Triple bulkhead remote fluid reservoirs + anodized blue caps
    const resShelf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(58, 6, 174)),
      matBracketSteel
    );
    resShelf.position.set(firewallX + 32, floorY + 468, driverZ - 26);
    cageRoot.add(resShelf);

    for (const rz of [driverZ - 82, driverZ - 26, driverZ + 30]) {
      const pot = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(18, 17, 56, 14)),
        matFluidReservoir
      );
      pot.position.set(firewallX + 34, floorY + 499, rz);
      const cap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(19, 19, 11, 14)),
        matAnodizedBlue
      );
      cap.position.set(firewallX + 34, floorY + 530, rz);
      cageRoot.add(pot, cap);
    }
  } else if (brakeSystemType === 'tandem-mc-no-servo') {
    // Billet firewall/toe-board spacer block + single pushrod clevis + dual-circuit tandem M/C
    const spacer = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(22, 68, 80)),
      matBracketSteel
    );
    spacer.position.set(cylStartX + 11, cylY, zBrake);
    cageRoot.add(spacer);

    addMasterCylinder(cylStartX + 22, cylY, zBrake, 148, 21, true);

    const tandemPushrod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5, 5, 54, 8)),
      matChrome
    );
    tandemPushrod.rotation.z = Math.PI * 0.5;
    tandemPushrod.position.set(cylStartX - 24, cylY, zBrake);
    cageRoot.add(tandemPushrod);

    // Top-mounted twin-chamber translucent reservoir on the tandem M/C
    const resBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(92, 42, 44)),
      matFluidReservoir
    );
    resBody.position.set(cylStartX + 104, cylY + 40, zBrake);
    cageRoot.add(resBody);
    for (const cx of [cylStartX + 78, cylStartX + 130]) {
      const cap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(14, 14, 9, 12)),
        matSeatShell
      );
      cap.position.set(cx, cylY + 64, zBrake);
      cageRoot.add(cap);
    }

    // Companion clutch master cylinder
    addMasterCylinder(cylStartX, cylY, zClutch, 108, 14.5, false);
  } else {
    // Standard 8" (196 mm) Bulkhead Vacuum Brake Servo + Tandem Master Cylinder
    const servoY = floorY + 346;
    const servoZ = driverZ - 26; // +319
    const towerLen = 58;

    const servoTower = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(towerLen, 96, 108)),
      matBracketSteel
    );
    servoTower.position.set(firewallX + towerLen * 0.5, servoY, servoZ);
    cageRoot.add(servoTower);

    // If paired with floor pedals, show Escort Mk2 relay bellcrank rod rising to bulkhead servo tower
    if (pedalBoxType === 'floor-bias') {
      addOrientedSpan(
        new THREE.Vector3(bulkheadX - 52, floorY + 125, zBrake),
        new THREE.Vector3(firewallX - 6, servoY, servoZ),
        (len) => new THREE.CylinderGeometry(5.5, 5.5, len, 8),
        matChrome
      );
    }

    // 8" Matte-Black Vacuum Booster Drum + crimped center bead + tapered front dish
    const drumX = firewallX + towerLen + 43;
    const drum = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(96, 96, 86, 24)),
      matSeatShell
    );
    drum.rotation.z = Math.PI * 0.5;
    drum.position.set(drumX, servoY, servoZ);
    cageRoot.add(drum);

    const crimpRing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(99, 99, 8, 24)),
      matAxleCase
    );
    crimpRing.rotation.z = Math.PI * 0.5;
    crimpRing.position.set(drumX, servoY, servoZ);
    cageRoot.add(crimpRing);

    const frontDish = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(58, 96, 16, 24)),
      matSeatShell
    );
    frontDish.rotation.z = -Math.PI * 0.5; // 58 faces +X front, 96 mates drum -X
    frontDish.position.set(firewallX + towerLen + 86 + 8, servoY, servoZ);
    cageRoot.add(frontDish);

    // Vacuum check valve & hose toward engine bay
    const checkValve = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(9, 9, 24, 10)),
      matFluidReservoir
    );
    checkValve.position.set(drumX + 26, servoY + 62, servoZ - 58);
    checkValve.rotation.z = -0.38;
    cageRoot.add(checkValve);

    const vacHoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(drumX + 28, servoY + 74, servoZ - 58),
      new THREE.Vector3(drumX + 42, servoY + 112, servoZ - 95),
      new THREE.Vector3(drumX + 95, servoY + 95, servoZ - 145),
    ]);
    cageRoot.add(
      new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(vacHoseCurve, 14, 6, 8, false)),
        matSeatShell
      )
    );

    // Tandem Master Cylinder bolted to front of 8" servo drum (reaches x ≈ 1345 mm)
    const mcBaseX = firewallX + towerLen + 102;
    addMasterCylinder(mcBaseX, servoY, servoZ, 136, 21, true);

    const servoRes = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(90, 42, 44)),
      matFluidReservoir
    );
    servoRes.position.set(mcBaseX + 78, servoY + 40, servoZ);
    cageRoot.add(servoRes);
    for (const cx of [mcBaseX + 54, mcBaseX + 102]) {
      const cap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(14, 14, 9, 12)),
        matSeatShell
      );
      cap.position.set(cx, servoY + 64, servoZ);
      cageRoot.add(cap);
    }

    // Mechanical clutch cable bulkhead grommet & ferrule at zClutch
    const clutchCableGrommet = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(13, 16, 26, 12)),
      matSeatShell
    );
    clutchCableGrommet.rotation.z = -Math.PI * 0.5;
    clutchCableGrommet.position.set(firewallX + 12, floorY + 265, zClutch);
    cageRoot.add(clutchCableGrommet);
  }

  // D. Sec 2.6 Folded Alloy Co-Driver Footrest Brace (Left-hand floor well, clear of toe-board)
  const footRestGeo = trackGeo(new THREE.BoxGeometry(16, 185, 290));
  const footRest = new THREE.Mesh(footRestGeo, matBilletSilver);
  footRest.position.set(bulkheadX - 105, floorY + 86, coDriverZ);
  footRest.rotation.z = -0.62;
  cageRoot.add(footRest);

  // =========================================================================
  // 14. Bulkhead Firewall, Sloped Toe-Board & Scuttle Plenum Shelf
  // Ties the chassis rail drop (bulkheadX - 15 -> bulkheadX + 70), bellhousing arch,
  // bias pedal box/master cylinders, steering column pass-through, and scuttle cowl together
  // =========================================================================
  const toeRearX = bulkheadX - 15; // 985 (clear ahead of pedal box & co-driver footrest)
  const toeHeight = 230;
  const toeLen = Math.hypot(firewallX - toeRearX, toeHeight);
  const toeAngle = Math.atan2(toeHeight, firewallX - toeRearX);

  // LH & RH Sloped Footwell Toe-Boards (clear of ±134 mm central tunnel)
  const toeBoardGeo = trackGeo(new THREE.BoxGeometry(toeLen, 4, 495));
  for (const sideSign of [1, -1]) {
    const toeMesh = new THREE.Mesh(toeBoardGeo, matBulkheadPanel);
    toeMesh.position.set((firewallX + toeRearX) * 0.5, floorY + toeHeight * 0.5, sideSign * 384);
    toeMesh.rotation.z = toeAngle;
    cageRoot.add(toeMesh);
  }

  // Vertical Steel Firewall Bulkhead (y = 225 -> 668 outer / 696 crowned center, notched cleanly around bellhousing arch)
  const firewallShape = new THREE.Shape();
  firewallShape.moveTo(-635, 225);
  firewallShape.lineTo(-108, 225);
  firewallShape.quadraticCurveTo(0, 276, 108, 225);
  firewallShape.lineTo(635, 225);
  firewallShape.lineTo(635, 668);
  firewallShape.quadraticCurveTo(0, 712, -635, 668);
  firewallShape.closePath();

  const firewallGeo = trackGeo(
    new THREE.ExtrudeGeometry(firewallShape, { depth: 5, bevelEnabled: false })
  );
  firewallGeo.rotateY(Math.PI * 0.5);
  const firewallMesh = new THREE.Mesh(firewallGeo, matBulkheadPanel);
  firewallMesh.position.set(firewallX - 2.5, floorY, 0);
  cageRoot.add(firewallMesh);

  // Steering Column Firewall Rubber Boot / Grommet Flange
  const bootGeo = trackGeo(new THREE.CylinderGeometry(28, 34, 24, 16));
  const bootMesh = new THREE.Mesh(bootGeo, matSeatShell);
  bootMesh.position.copy(colFirewall);
  bootMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), wheelDir);
  cageRoot.add(bootMesh);

  // Upper Scuttle / Wiper Plenum Tray bridging firewall top (1045 -> 1095) back to windscreen cowl (990) & dash (982)
  const scuttleShape = new THREE.Shape();
  scuttleShape.moveTo(-745, 668);
  scuttleShape.quadraticCurveTo(0, 714, 745, 668);
  scuttleShape.lineTo(745, 675);
  scuttleShape.quadraticCurveTo(0, 721, -745, 675);
  scuttleShape.closePath();

  const scuttleGeo = trackGeo(
    new THREE.ExtrudeGeometry(scuttleShape, { depth: 105, bevelEnabled: false })
  );
  scuttleGeo.rotateY(Math.PI * 0.5);
  const scuttleMesh = new THREE.Mesh(scuttleGeo, matBulkheadPanel);
  scuttleMesh.position.set(bulkheadX - 10, floorY, 0);
  cageRoot.add(scuttleMesh);
}
