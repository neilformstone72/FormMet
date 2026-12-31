import * as THREE from 'three';

export interface EscortBrakes3DContext {
  cageRoot: THREE.Group;
  rearAxleParent?: THREE.Group;
  frontLeftParent?: THREE.Group;
  frontRightParent?: THREE.Group;
  frontAxleX: number;
  rearAxleX: number;
  hubY: number; // rideHeightMm + 175 mm (310 mm rolling center)
  isSoftwareGl: boolean;
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
  matBracketSteel: THREE.Material;
  matGoldCad: THREE.Material;
  matBilletSilver: THREE.Material;
  matChrome: THREE.Material;
  /** Half-track Z position of rear brake rotor centerline (default 700 mm for fixed Gr.4 Atlas) */
  rearDiscZMm?: number;
  /** Half-track Z position of rear weld-on caliper bracket (default 676 mm) */
  rearCaliperBracketZMm?: number;
  /** Skip rear Atlas disc/caliper assembly when Chapman-strut IRS renders its own custom rear brakes. */
  skipRear?: boolean;
}

/**
 * Builds Ford Escort Group 4 Rally Preparation Manual (Sec 7) Brakes:
 *  - Front: Ø267 × 21 mm vented cast-iron discs (dual friction faces + internal cooling vanes),
 *    machined alloy mounting bells with 12× cap bobbins, 4×108 mm wheel studs,
 *    AP Racing CP2361 4-pot calipers (hard-anodized body, 4× machined pistons, bridge bolts & AP logo bar),
 *    and billet alloy caliper brackets bolted to the Bilstein McPherson strut forging.
 *  - Rear: Ø240 × 10 mm solid Atlas axle discs with alloy hats & 4×108 mm studs,
 *    AP Racing CP2383 2-pot rear calipers, and 8 mm weld-on Atlas axle caliper mounting brackets.
 */
export function buildEscortBrakes3D(ctx: EscortBrakes3DContext): void {
  const {
    cageRoot,
    rearAxleParent = cageRoot,
    frontLeftParent = cageRoot,
    frontRightParent = cageRoot,
    frontAxleX,
    rearAxleX,
    hubY,
    isSoftwareGl,
    disposableGeos,
    disposableMats,
    matBracketSteel,
    matGoldCad,
    matBilletSilver,
    matChrome,
    rearDiscZMm = 700,
    rearCaliperBracketZMm = 676,
    skipRear = false,
  } = ctx;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };

  const matRotorIron = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.88,
    roughness: 0.24,
  });
  const matRotorVane = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.48,
  });
  const matBellAnodized = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.78,
    roughness: 0.3,
  });
  const matApBody = new THREE.MeshStandardMaterial({
    color: 0x263244,
    metalness: 0.74,
    roughness: 0.32,
  });
  const matApBadgeYellow = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.25,
    roughness: 0.42,
  });
  const matApBadgeRed = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.25,
    roughness: 0.42,
  });

  disposableMats.push(
    matRotorIron,
    matRotorVane,
    matBellAnodized,
    matApBody,
    matApBadgeYellow,
    matApBadgeRed
  );

  // =========================================================================
  // 1. FRONT BRAKES: Ø267 × 21 mm Vented Discs + Alloy Bell + AP CP2361 4-Pot
  // =========================================================================
  const fDiscR = 133.5; // 267 mm OD (10.5" Forest spec for 13" Minilite barrel)
  const fCheekGeo = trackGeo(new THREE.CylinderGeometry(fDiscR, fDiscR, 6.5, 32));
  fCheekGeo.rotateX(Math.PI * 0.5);
  const fVaneRingGeo = trackGeo(new THREE.CylinderGeometry(fDiscR - 2, fDiscR - 2, 8.0, 32));
  fVaneRingGeo.rotateX(Math.PI * 0.5);
  const fVaneFinGeo = trackGeo(new THREE.BoxGeometry(36, 4.5, 8.2));
  const fBellGeo = trackGeo(new THREE.CylinderGeometry(78, 84, 24, 24));
  fBellGeo.rotateX(Math.PI * 0.5);
  const fHubBossGeo = trackGeo(new THREE.CylinderGeometry(34, 34, 30, 18));
  fHubBossGeo.rotateX(Math.PI * 0.5);

  const bobbinGeo = trackGeo(new THREE.CylinderGeometry(3.8, 3.8, 12, 8));
  bobbinGeo.rotateX(Math.PI * 0.5);
  const wheelStudGeo = trackGeo(new THREE.CylinderGeometry(6, 6, 26, 8));
  wheelStudGeo.rotateX(Math.PI * 0.5);
  const slotGrooveGeo = trackGeo(new THREE.BoxGeometry(46, 2.5, 22));

  // AP Racing CP2361 4-Pot Caliper Arc Body (arc centered at rotor radius ~112 mm)
  const ap4BodyGeo = trackGeo(new THREE.BoxGeometry(62, 134, 68));
  const ap4BridgeGeo = trackGeo(new THREE.BoxGeometry(68, 114, 18));
  const ap4PistonGeo = trackGeo(new THREE.CylinderGeometry(20.6, 20.6, 74, 18)); // Ø41.3 mm pistons
  ap4PistonGeo.rotateX(Math.PI * 0.5);
  const ap4BoltGeo = trackGeo(new THREE.CylinderGeometry(4.5, 4.5, 76, 8));
  ap4BoltGeo.rotateX(Math.PI * 0.5);
  const ap4BracketGeo = trackGeo(new THREE.BoxGeometry(58, 108, 12));
  const apBadgeGeo = trackGeo(new THREE.BoxGeometry(10, 42, 4));
  const bleedGeo = trackGeo(new THREE.CylinderGeometry(3.5, 4.5, 16, 8));

  const frontDiscZ = 698; // Inboard of 715 mm wheel mounting flange, clear of 675 mm strut leg

  for (const sign of [1, -1]) {
    const discZ = sign * frontDiscZ;

    // A. 2-Piece Vented Disc + Radial Cooling Vanes + 8 Slots + Alloy Bell + 4x108 Studs
    const discGrp = new THREE.Group();
    discGrp.position.set(frontAxleX, hubY, discZ);

    const cheekOut = new THREE.Mesh(fCheekGeo, matRotorIron);
    cheekOut.position.z = sign * 7.25;
    const cheekIn = new THREE.Mesh(fCheekGeo, matRotorIron);
    cheekIn.position.z = -sign * 7.25;
    const vaneCore = new THREE.Mesh(fVaneRingGeo, matRotorVane);
    discGrp.add(cheekOut, cheekIn, vaneCore);

    // 18 radial cooling vane tips & 8 radial pad-cleaning slots
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const fin = new THREE.Mesh(fVaneFinGeo, matRotorIron);
      fin.position.set(Math.cos(a) * (fDiscR - 20), Math.sin(a) * (fDiscR - 20), 0);
      fin.rotation.z = a;
      discGrp.add(fin);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const slot = new THREE.Mesh(slotGrooveGeo, matRotorVane);
      slot.position.set(Math.cos(a) * 106, Math.sin(a) * 106, 0);
      slot.rotation.z = a + 0.25;
      discGrp.add(slot);
    }

    // Alloy Bell protruding outward to wheel mounting face (715 mm)
    const bell = new THREE.Mesh(fBellGeo, matBellAnodized);
    bell.position.z = sign * 11;
    const spigot = new THREE.Mesh(fHubBossGeo, matBilletSilver);
    spigot.position.z = sign * 16;
    discGrp.add(bell, spigot);

    // 12× Bobbin bolts around bell outer ring (140 mm PCD)
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const bob = new THREE.Mesh(bobbinGeo, matGoldCad);
      bob.position.set(Math.cos(a) * 70, Math.sin(a) * 70, sign * 16);
      discGrp.add(bob);
    }

    // 4× Ford 108 mm PCD Wheel Studs
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
      const stud = new THREE.Mesh(wheelStudGeo, matChrome);
      stud.position.set(Math.cos(a) * 54, Math.sin(a) * 54, sign * 24);
      discGrp.add(stud);
    }

    const frontParent = sign < 0 ? frontLeftParent : frontRightParent;
    frontParent.add(discGrp);

    // B. AP Racing CP2361 4-Pot Caliper (mounted trailing at ~9:30 / -0.35 rad aft of strut)
    const calGrp = new THREE.Group();
    const mountAng = Math.PI - 0.34; // Trailing behind hub center (+X forward -> -X rearward)
    const calR = 104;
    calGrp.position.set(
      frontAxleX + Math.cos(mountAng) * calR,
      hubY + Math.sin(mountAng) * calR,
      discZ
    );
    calGrp.rotation.z = mountAng;

    const cBody = new THREE.Mesh(ap4BodyGeo, matApBody);
    cBody.castShadow = !isSoftwareGl;
    const cBridge = new THREE.Mesh(ap4BridgeGeo, matApBody);
    cBridge.position.x = 12;
    calGrp.add(cBody, cBridge);

    // 4× Opposing Piston Caps (upper & lower pairs) + 4× bridge bolts
    for (const py of [-32, 32]) {
      const pis = new THREE.Mesh(ap4PistonGeo, matBilletSilver);
      pis.position.set(-4, py, 0);
      calGrp.add(pis);
    }
    for (const py of [-54, -14, 14, 54]) {
      const blt = new THREE.Mesh(ap4BoltGeo, matGoldCad);
      blt.position.set(16, py, 0);
      calGrp.add(blt);
    }

    // AP Racing Yellow/Red Badge on outer caliper face
    const badgeY = new THREE.Mesh(apBadgeGeo, matApBadgeYellow);
    badgeY.position.set(16, 0, sign * 35);
    const badgeR = new THREE.Mesh(apBadgeGeo, matApBadgeRed);
    badgeR.scale.set(1, 0.35, 1);
    badgeR.position.set(22, 0, sign * 35);
    const bleed = new THREE.Mesh(bleedGeo, matGoldCad);
    bleed.position.set(26, 56, -sign * 18);
    calGrp.add(badgeY, badgeR, bleed);

    // Billet radial caliper adapter bracket tying inner caliper lugs to Bilstein strut leg (675 mm)
    const brk = new THREE.Mesh(ap4BracketGeo, matBilletSilver);
    brk.position.set(-28, 0, -sign * 22);
    calGrp.add(brk);

    frontParent.add(calGrp);
  }

  // =========================================================================
  // 2. REAR BRAKES: Ø240 × 10 mm Atlas Discs + AP Racing CP2383 2-Pot Calipers
  // =========================================================================
  if (skipRear) return;
  const rDiscR = 120; // 240 mm OD (9.45" Gr.4 Atlas solid rear disc)
  const rRotorGeo = trackGeo(new THREE.CylinderGeometry(rDiscR, rDiscR, 10, 32));
  rRotorGeo.rotateX(Math.PI * 0.5);
  const rHatGeo = trackGeo(new THREE.CylinderGeometry(72, 78, 22, 24));
  rHatGeo.rotateX(Math.PI * 0.5);
  const rSpigotGeo = trackGeo(new THREE.CylinderGeometry(32, 32, 28, 16));
  rSpigotGeo.rotateX(Math.PI * 0.5);

  const ap2BodyGeo = trackGeo(new THREE.BoxGeometry(50, 96, 58));
  const ap2PistonGeo = trackGeo(new THREE.CylinderGeometry(19.05, 19.05, 64, 16)); // Ø38.1 mm twin-pot
  ap2PistonGeo.rotateX(Math.PI * 0.5);
  const ap2BoltGeo = trackGeo(new THREE.CylinderGeometry(4.2, 4.2, 66, 8));
  ap2BoltGeo.rotateX(Math.PI * 0.5);
  const rCalBracketShape = new THREE.Shape();
  rCalBracketShape.moveTo(0, -34);
  rCalBracketShape.absarc(0, 0, 34, -Math.PI * 0.5, Math.PI * 0.5, true);
  rCalBracketShape.lineTo(86, 48);
  rCalBracketShape.lineTo(98, 20);
  rCalBracketShape.lineTo(98, -32);
  rCalBracketShape.closePath();
  const rCalBracketGeo = trackGeo(
    new THREE.ExtrudeGeometry(rCalBracketShape, { depth: 8, bevelEnabled: false })
  );

  const rearDiscZ = rearDiscZMm;

  for (const sign of [1, -1]) {
    const discZ = sign * rearDiscZ;

    // A. Solid/Grooved Rear Rotor + Alloy Hat + 4x108 Wheel Studs
    const rDiscGrp = new THREE.Group();
    rDiscGrp.name = sign === -1 ? 'rear-brake-disc-left' : 'rear-brake-disc-right';
    rDiscGrp.position.set(rearAxleX, hubY, discZ);

    const rRotor = new THREE.Mesh(rRotorGeo, matRotorIron);
    const rHat = new THREE.Mesh(rHatGeo, matBellAnodized);
    rHat.position.z = sign * 9;
    const rSpig = new THREE.Mesh(rSpigotGeo, matBilletSilver);
    rSpig.position.z = sign * 14;
    rDiscGrp.add(rRotor, rHat, rSpig);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const slot = new THREE.Mesh(slotGrooveGeo, matRotorVane);
      slot.scale.set(0.85, 1, 0.56);
      slot.position.set(Math.cos(a) * 96, Math.sin(a) * 96, 0);
      slot.rotation.z = a + 0.2;
      rDiscGrp.add(slot);
    }

    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const stud = new THREE.Mesh(wheelStudGeo, matChrome);
      stud.position.set(Math.cos(a) * 54, Math.sin(a) * 54, sign * 22);
      rDiscGrp.add(stud);
    }
    rearAxleParent.add(rDiscGrp);

    // B. AP Racing CP2383 2-Pot Caliper (clocked forward-up at +0.52 rad / 2 o'clock clear of rear coilovers)
    const rAng = 0.52;
    const rCalR = 94;
    const rCalGrp = new THREE.Group();
    rCalGrp.position.set(
      rearAxleX + Math.cos(rAng) * rCalR,
      hubY + Math.sin(rAng) * rCalR,
      discZ
    );
    rCalGrp.rotation.z = rAng;

    const rBody = new THREE.Mesh(ap2BodyGeo, matApBody);
    rBody.castShadow = !isSoftwareGl;
    const rPis = new THREE.Mesh(ap2PistonGeo, matBilletSilver);
    rPis.position.x = -2;
    rCalGrp.add(rBody, rPis);

    for (const py of [-34, 34]) {
      const blt = new THREE.Mesh(ap2BoltGeo, matGoldCad);
      blt.position.set(12, py, 0);
      rCalGrp.add(blt);
    }
    const rBadge = new THREE.Mesh(apBadgeGeo, matApBadgeYellow);
    rBadge.scale.set(0.85, 0.72, 1);
    rBadge.position.set(14, 0, sign * 30);
    const rBleed = new THREE.Mesh(bleedGeo, matGoldCad);
    rBleed.position.set(20, 42, -sign * 14);
    rCalGrp.add(rBadge, rBleed);
    rearAxleParent.add(rCalGrp);

    // 8 mm Weld-On Atlas Axle Caliper Mounting Bracket wrapping axle casing
    const rBrk = new THREE.Mesh(rCalBracketGeo, matBracketSteel);
    rBrk.name = sign === -1 ? 'rear-caliper-bracket-left' : 'rear-caliper-bracket-right';
    rBrk.position.set(rearAxleX, hubY, sign * rearCaliperBracketZMm - 4);
    rBrk.rotation.z = rAng;
    rearAxleParent.add(rBrk);
  }
}
