import * as THREE from 'three';
import { EscortGearboxType } from '../types/engineering';

export interface EscortLsFitmentContext {
  cageRoot: THREE.Group;
  rideHeightMm: number;
  frontAxleX: number;
  bulkheadX: number;
  hasFullExhaust?: boolean;
  gearboxOption?: EscortGearboxType;
  hasOctagonStrutBrace?: boolean;
  isSoftwareGl: boolean;
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
  matBracketSteel: THREE.Material;
  matBilletSilver: THREE.Material;
  matChrome: THREE.Material;
  matAxleCase: THREE.Material;
}

/**
 * Builds a dimensionally accurate 6.0L GM LS V8 (LQ4/LS2) mated to a BorgWarner/Tremec T5
 * 5-speed manual gearbox inside the Ford Escort Mk1/Mk2 Group 4 engine bay & tunnel,
 * complete with translucent red/amber clearance & interference envelopes highlighting
 * exact packaging conflicts (strut brace, firewall/bellhousing, T5 tunnel roof, RHD steering
 * & starter, frame rails/WCXM headers, and SG2 sump-guard rear cradle).
 */
export function buildEscortLsFitment3D(ctx: EscortLsFitmentContext): void {
  const {
    cageRoot,
    rideHeightMm,
    frontAxleX,
    bulkheadX,
    isSoftwareGl,
    disposableGeos,
    disposableMats,
    matBracketSteel,
    matBilletSilver,
    matChrome,
    matAxleCase,
  } = ctx;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // Distinct PBR materials for LS aluminum/iron block, composite intake, headers & T5 case
  const matLsBlock = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.72,
      roughness: 0.44,
    })
  );
  const matCastAlloy = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.78,
      roughness: 0.36,
    })
  );
  const matIntakeComposite = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.14,
      roughness: 0.72,
    })
  );
  const matHeaderStainless = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc29b61,
      metalness: 0.88,
      roughness: 0.24,
    })
  );
  const matRedBoot = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.1,
      roughness: 0.74,
    })
  );
  const matBeltRubber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.05,
      roughness: 0.88,
    })
  );
  const matT5Case = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa8b3c2,
      metalness: 0.76,
      roughness: 0.34,
    })
  );

  // Translucent interference highlight materials (depthWrite: false so engine geometry stays sharp)
  const matClashRed = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const matClashLineRed = trackMat(
    new THREE.LineBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.9,
    })
  );
  const matTightAmber = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const matClashLineAmber = trackMat(
    new THREE.LineBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.85,
    })
  );

  const floorY = rideHeightMm;
  const firewallX = bulkheadX + 45; // 1045
  const rearBlockX = frontAxleX - 285; // 1115 (straddles WCXM @ 1400; rear heads at ~1100 ahead of 1045 firewall)
  const blockLen = 555; // Front block deck at ~1670
  const frontBlockX = rearBlockX + blockLen; // 1670
  const crankY = floorY + 185; // Crank centerline sits cleanly above WCXM center cradle

  const lsGroup = new THREE.Group();
  cageRoot.add(lsGroup);

  const addMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = lsGroup) => {
    const mesh = new THREE.Mesh(trackGeo(geo), mat);
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = !isSoftwareGl;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. GM 6.0L LS V8 Engine Block, Deep Skirt, Timing Cover & Sump Pan
  // =========================================================================
  // Lower crankcase skirt
  const skirt = addMesh(new THREE.BoxGeometry(blockLen, 165, 250), matLsBlock);
  skirt.position.set(rearBlockX + blockLen * 0.5, crankY + 15, 0);

  // Upper V-valley spine
  const valley = addMesh(new THREE.BoxGeometry(blockLen - 16, 110, 175), matLsBlock);
  valley.position.set(rearBlockX + blockLen * 0.5, crankY + 125, 0);

  // Front timing cover & rear main seal housing
  const frontCover = addMesh(new THREE.BoxGeometry(34, 215, 240), matCastAlloy);
  frontCover.position.set(frontBlockX + 17, crankY + 35, 0);

  // LS-swap Rear-Sump Oil Pan: shallow front nose (clears WCXM @ x=1400), deep rear sump (x=1100..1340)
  const frontPan = addMesh(new THREE.BoxGeometry(285, 58, 224), matCastAlloy);
  frontPan.position.set(frontBlockX - 135, crankY - 56, 0); // bottom at crankY - 85 = floorY + 100

  const rearSump = addMesh(new THREE.BoxGeometry(240, 130, 232), matCastAlloy);
  rearSump.position.set(rearBlockX + 105, crankY - 130, 0); // bottom at crankY - 195 = floorY - 10 (clashes SG2 @ 1110!)

  // Fabricated LS-to-WCXM Steel Engine Mount Arms bridging block pads (x=1400) to WCXM towers (z=±245)
  for (const s of [1, -1] as const) {
    const pBlock = new THREE.Vector3(frontAxleX, crankY + 18, s * 124);
    const pTower = new THREE.Vector3(frontAxleX, floorY + 72, s * 245);
    const mv = pTower.clone().sub(pBlock);
    const arm = addMesh(new THREE.BoxGeometry(58, 28, mv.length()), matBracketSteel);
    arm.position.copy(pBlock).add(pTower).multiplyScalar(0.5);
    arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), mv.normalize());
  }

  // =========================================================================
  // 2. Angled 90° V8 Cylinder Banks, Valve Covers, Coil Packs & Spark Boots
  // =========================================================================
  const bankLen = 530;
  for (const sideSign of [1, -1] as const) {
    const bankGrp = new THREE.Group();
    bankGrp.position.set(rearBlockX + blockLen * 0.5 - 12, crankY + 88, sideSign * 64);
    bankGrp.rotation.x = sideSign * -(Math.PI * 0.25); // 45° outwards from vertical

    // Cylinder bank block deck
    const cylBank = addMesh(new THREE.BoxGeometry(bankLen, 115, 135), matLsBlock, bankGrp);
    cylBank.position.set(0, 62, 0);

    // Aluminum 317/243 Cylinder Head casting (overhangs slightly aft to ~1050)
    const head = addMesh(new THREE.BoxGeometry(bankLen + 26, 98, 152), matCastAlloy, bankGrp);
    head.position.set(-4, 158, 6);

    // Cast LS Valve Cover
    const valveCover = addMesh(new THREE.BoxGeometry(bankLen + 8, 52, 136), matCastAlloy, bankGrp);
    valveCover.position.set(-4, 228, 6);

    // Coil-Near-Plug Bracket + 4 LS Coils + Red Spark Plug Boots
    const coilBracket = addMesh(
      new THREE.BoxGeometry(bankLen - 26, 14, 48),
      matBracketSteel,
      bankGrp
    );
    coilBracket.position.set(-4, 260, 12);

    for (let i = 0; i < 4; i++) {
      const cx = -186 + i * 124;
      const coil = addMesh(new THREE.BoxGeometry(58, 34, 46), matIntakeComposite, bankGrp);
      coil.position.set(cx, 276, 14);

      const plugBoot = addMesh(new THREE.CylinderGeometry(8, 8, 42, 10), matRedBoot, bankGrp);
      plugBoot.position.set(cx, 172, 86);
      plugBoot.rotation.x = Math.PI * 0.38;
    }

    lsGroup.add(bankGrp);
  }

  // =========================================================================
  // 3. LS2 / LS6 Composite Intake Plenum, Fuel Rails & 90 mm Throttle Body
  // =========================================================================
  const plenumTopY = crankY + 445; // floorY + 630 (collides with SB1 @ floorY + 564)
  const intakeLower = addMesh(new THREE.BoxGeometry(455, 86, 205), matIntakeComposite);
  intakeLower.position.set(rearBlockX + blockLen * 0.5 - 6, crankY + 286, 0);

  const intakeUpper = addMesh(
    new THREE.CylinderGeometry(88, 104, 445, 16),
    matIntakeComposite
  );
  intakeUpper.rotation.z = Math.PI * 0.5;
  intakeUpper.scale.set(1, 1, 1.16);
  intakeUpper.position.set(rearBlockX + blockLen * 0.5 + 8, plenumTopY - 88, 0);

  // Ribbed intake runners (4 per side)
  const runnerGeo = trackGeo(new THREE.CylinderGeometry(20, 22, 118, 10));
  for (const sideSign of [1, -1] as const) {
    for (let i = 0; i < 4; i++) {
      const rx = rearBlockX + 92 + i * 120 + (sideSign > 0 ? 12 : -12);
      const runner = new THREE.Mesh(runnerGeo, matIntakeComposite);
      runner.position.set(rx, crankY + 325, sideSign * 105);
      runner.rotation.x = sideSign * 0.58;
      lsGroup.add(runner);
    }

    // Billet anodized fuel rail + 4 injectors
    const rail = addMesh(new THREE.BoxGeometry(440, 16, 18), matBilletSilver);
    rail.position.set(rearBlockX + blockLen * 0.5, crankY + 332, sideSign * 116);
  }

  // Front 90 mm Throttle Body + Airbox Inlet Snout
  const throttleBody = addMesh(new THREE.CylinderGeometry(48, 48, 68, 18), matBilletSilver);
  throttleBody.rotation.z = Math.PI * 0.5;
  throttleBody.position.set(frontBlockX + 42, crankY + 345, 0);

  const throttlePlate = addMesh(new THREE.BoxGeometry(16, 98, 110), matAxleCase);
  throttlePlate.position.set(frontBlockX + 12, crankY + 345, 0);

  // =========================================================================
  // 4. Front Accessory Drive (Harmonic Damper, Water Pump, Alternator & Belt)
  // =========================================================================
  const crankPulley = addMesh(new THREE.CylinderGeometry(94, 94, 46, 22), matAxleCase);
  crankPulley.rotation.z = Math.PI * 0.5;
  crankPulley.position.set(frontBlockX + 52, crankY, 0);

  const crankBolt = addMesh(new THREE.CylinderGeometry(18, 18, 54, 6), matChrome);
  crankBolt.rotation.z = Math.PI * 0.5;
  crankBolt.position.set(frontBlockX + 52, crankY, 0);

  // Water pump housing & pulley
  const wpHousing = addMesh(new THREE.BoxGeometry(64, 130, 220), matCastAlloy);
  wpHousing.position.set(frontBlockX + 44, crankY + 138, 0);

  const wpPulley = addMesh(new THREE.CylinderGeometry(72, 72, 34, 20), matAxleCase);
  wpPulley.rotation.z = Math.PI * 0.5;
  wpPulley.position.set(frontBlockX + 86, crankY + 145, 0);

  // High-mount LH (-Z) Alternator & Cast-Alloy Mounting Bracket
  const altBody = addMesh(new THREE.CylinderGeometry(64, 64, 112, 18), matCastAlloy);
  altBody.rotation.z = Math.PI * 0.5;
  altBody.position.set(frontBlockX + 18, crankY + 235, -195);

  const altBracket = addMesh(new THREE.BoxGeometry(62, 74, 128), matBilletSilver);
  altBracket.position.set(frontBlockX - 2, crankY + 210, -142);

  const altPulley = addMesh(new THREE.CylinderGeometry(32, 32, 24, 16), matBilletSilver);
  altPulley.rotation.z = Math.PI * 0.5;
  altPulley.position.set(frontBlockX + 86, crankY + 235, -195);

  // Upper LH Smooth Idler + RH Upper Idler + Spring-Loaded Automatic Belt Tensioner Assembly
  const upperIdler = addMesh(new THREE.CylinderGeometry(32, 32, 22, 16), matBilletSilver);
  upperIdler.rotation.z = Math.PI * 0.5;
  upperIdler.position.set(frontBlockX + 86, crankY + 216, -86);

  const idlerPulley = addMesh(new THREE.CylinderGeometry(38, 38, 22, 16), matBilletSilver);
  idlerPulley.rotation.z = Math.PI * 0.5;
  idlerPulley.position.set(frontBlockX + 86, crankY + 175, 145);

  // Spring-loaded LS Tensioner housing, arm & grooved pulley (lower RH)
  const tensBase = addMesh(new THREE.CylinderGeometry(32, 32, 34, 16), matCastAlloy);
  tensBase.rotation.z = Math.PI * 0.5;
  tensBase.position.set(frontBlockX + 54, crankY + 86, 138);
  const tensArm = addMesh(new THREE.BoxGeometry(18, 62, 24), matCastAlloy);
  tensArm.position.set(frontBlockX + 68, crankY + 62, 118);
  tensArm.rotation.x = 0.52;
  const tensPulley = addMesh(new THREE.CylinderGeometry(34, 34, 24, 16), matBilletSilver);
  tensPulley.rotation.z = Math.PI * 0.5;
  tensPulley.position.set(frontBlockX + 86, crankY + 42, 102);

  // External LS Pan-Rail Oil Cooler / Remote Filter Takeoff Block (-Z)
  const oilTakeoff = addMesh(new THREE.BoxGeometry(84, 46, 38), matBilletSilver);
  oilTakeoff.position.set(rearBlockX + 165, crankY - 46, -128);

  // 6-Rib Serpentine Belt Loop wrapping Crank -> Tensioner -> RH Idler -> Water Pump -> Upper Idler -> Alternator
  const beltPts = [
    new THREE.Vector3(frontBlockX + 86, crankY - 94, 0),
    new THREE.Vector3(frontBlockX + 86, crankY + 28, 128),
    new THREE.Vector3(frontBlockX + 86, crankY + 175, 182),
    new THREE.Vector3(frontBlockX + 86, crankY + 216, 0),
    new THREE.Vector3(frontBlockX + 86, crankY + 245, -86),
    new THREE.Vector3(frontBlockX + 86, crankY + 266, -195),
    new THREE.Vector3(frontBlockX + 86, crankY + 204, -222),
    new THREE.Vector3(frontBlockX + 86, crankY + 12, -92),
  ];
  const beltCurve = new THREE.CatmullRomCurve3(beltPts, true, 'catmullrom', 0.25);
  addMesh(new THREE.TubeGeometry(beltCurve, 56, 7, 6, true), matBeltRubber);

  // =========================================================================
  // 5. Tight-Tuck 4-into-1 Tubular Exhaust Headers (Both Banks)
  // =========================================================================
  for (const sideSign of [1, -1] as const) {
    const collectorPos = new THREE.Vector3(rearBlockX + 55, crankY - 68, sideSign * 342);
    for (let i = 0; i < 4; i++) {
      const portX = rearBlockX + 78 + i * 124;
      const pPort = new THREE.Vector3(portX, crankY + 132, sideSign * 242);
      const pMid1 = new THREE.Vector3(portX - 18, crankY + 86, sideSign * 356);
      const pMid2 = new THREE.Vector3(portX - 42, crankY - 12, sideSign * 350);
      const pEnd = collectorPos.clone().add(new THREE.Vector3(35, 18, sideSign * (i % 2 === 0 ? -12 : 12)));
      const tubeCurve = new THREE.CatmullRomCurve3([pPort, pMid1, pMid2, pEnd]);
      addMesh(new THREE.TubeGeometry(tubeCurve, 18, 21, 8, false), matHeaderStainless);
    }
    const collector = addMesh(new THREE.CylinderGeometry(32, 36, 130, 14), matHeaderStainless);
    collector.rotation.z = Math.PI * 0.5;
    collector.position.copy(collectorPos);
  }

  // =========================================================================
  // 6. LS-to-T5 Bellhousing, High-Torque Starter (+Z RHD) & Tremec T5 Gearbox
  // =========================================================================
  const bellFrontX = rearBlockX; // 1065
  const bellRearX = bellFrontX - 165; // 900
  const bellHousing = addMesh(
    new THREE.CylinderGeometry(198, 118, 165, 22),
    matT5Case
  );
  bellHousing.rotation.z = -Math.PI * 0.5;
  bellHousing.position.set((bellFrontX + bellRearX) * 0.5, crankY, 0);

  // Lower RH (+Z) High-Torque Starter Motor (directly in RHD steering shaft zone)
  const starterMotor = addMesh(new THREE.CylinderGeometry(42, 42, 168, 16), matAxleCase);
  starterMotor.rotation.z = Math.PI * 0.5;
  starterMotor.position.set(bellFrontX + 68, crankY - 68, 186);

  const starterSolenoid = addMesh(new THREE.CylinderGeometry(24, 24, 118, 12), matChrome);
  starterSolenoid.rotation.z = Math.PI * 0.5;
  starterSolenoid.position.set(bellFrontX + 58, crankY - 22, 206);

  // Tremec / BorgWarner T5 Main Gearbox Case (900 -> 660)
  const t5MainFrontX = bellRearX; // 900
  const t5MainRearX = t5MainFrontX - 240; // 660
  const t5MainCase = addMesh(new THREE.BoxGeometry(240, 215, 184), matT5Case);
  t5MainCase.position.set((t5MainFrontX + t5MainRearX) * 0.5, crankY + 12, 0);

  // T5 Ribbed Top Shift Cover (top at crankY + 135 = floorY + 320 -> pierces Group 4 tunnel roof)
  const t5TopCover = addMesh(new THREE.BoxGeometry(212, 34, 146), matCastAlloy);
  t5TopCover.position.set((t5MainFrontX + t5MainRearX) * 0.5, crankY + 120, 0);

  // T5 Extension Tailhousing (660 -> 295)
  const t5TailEndX = t5MainRearX - 365; // 295
  const t5Tail = addMesh(new THREE.CylinderGeometry(92, 52, 365, 16), matT5Case);
  t5Tail.rotation.z = -Math.PI * 0.5;
  t5Tail.position.set((t5MainRearX + t5TailEndX) * 0.5, crankY, 0);

  // T5 Shifter Turret Box (centered at x ≈ 410, inside Group 4 cutout 395..535)
  const t5Turret = addMesh(new THREE.BoxGeometry(88, 62, 74), matBilletSilver);
  t5Turret.position.set(t5TailEndX + 65, crankY + 62, 0);

  // Output Slip Yoke
  const slipYoke = addMesh(new THREE.CylinderGeometry(28, 28, 86, 14), matChrome);
  slipYoke.rotation.z = Math.PI * 0.5;
  slipYoke.position.set(t5TailEndX - 36, crankY, 0);

  // =========================================================================
  // 7. Translucent Interference & Clearance Callout Volumes (6 Key Conflicts)
  // =========================================================================
  const addHighlightZone = (
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    severity: 'red' | 'amber'
  ) => {
    const boxGeo = trackGeo(new THREE.BoxGeometry(sx, sy, sz));
    const fillMat = severity === 'red' ? matClashRed : matTightAmber;
    const edgeMat = severity === 'red' ? matClashLineRed : matClashLineAmber;
    const mesh = new THREE.Mesh(boxGeo, fillMat);
    mesh.position.set(cx, cy, cz);
    const edges = new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(boxGeo)), edgeMat);
    edges.position.set(cx, cy, cz);
    lsGroup.add(mesh, edges);
  };

  // Conflict 1: SB1 Straight Strut Brace (x=1400, y=floorY+577) vs LS2 Intake Plenum (top=floorY+630)
  // Cleared when the raised Octagon Strut Brace (bottom +643.3 mm) is installed.
  if (!ctx.hasOctagonStrutBrace) {
    addHighlightZone(frontAxleX, floorY + 592, 0, 128, 86, 228, 'red');
  }

  // Conflict 2: LS Bellhousing (width ±197, x=950..1115) vs Firewall (1045) & Gr.4 Tunnel Cheeks (±124)
  addHighlightZone(firewallX - 8, crankY + 12, 164, 185, 255, 86, 'red');
  addHighlightZone(firewallX - 8, crankY + 12, -164, 185, 255, 86, 'red');

  // Conflict 3: T5 Main Gearbox Top Cover (x=710..950, top=floorY+320) vs Gr.4 Tunnel Roof (floorY+235)
  addHighlightZone((t5MainFrontX + t5MainRearX) * 0.5, floorY + 275, 0, 256, 98, 178, 'red');

  // Conflict 4: RHD Steering Intermediate Shaft (1035, +390, +345 -> rack 1352, +132, +222) vs RH Header & Starter
  const steerStart = new THREE.Vector3(bulkheadX + 35, floorY + 390, 345);
  const steerRack = new THREE.Vector3(frontAxleX - 48, floorY + 132, 222);
  const steerCurve = new THREE.LineCurve3(steerStart, steerRack);
  const steerConflictShaft = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(steerCurve, 12, 18, 10, false)),
    matClashRed
  );
  lsGroup.add(steerConflictShaft);
  addHighlightZone(rearBlockX + 120, floorY + 252, 265, 255, 148, 138, 'red');

  // Conflict 5: Exhaust Header Primaries (±345..365) vs ±380 Front Chassis Rails (inner ±349) & WCXM Towers
  addHighlightZone(rearBlockX + 265, crankY + 18, 348, 395, 135, 68, 'amber');
  addHighlightZone(rearBlockX + 265, crankY + 18, -348, 395, 135, 68, 'amber');

  // Conflict 6: Rear-Sump Swap Pan (x=1100..1340, bot=floorY-10) vs Works Sump Guard Rear Cradle SG2 (x=1110)
  addHighlightZone(rearBlockX + 105, floorY + 28, 0, 248, 104, 256, 'red');
}
