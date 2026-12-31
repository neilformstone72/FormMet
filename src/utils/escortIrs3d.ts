import * as THREE from 'three';
import type { EscortIrsSpec, EscortRearTurretType } from '../types/engineering';
import { computeEscortIrsGeometry } from './escortIrsMath';

export interface EscortIrs3DContext {
  parent: THREE.Group;
  rearAxleX: number;
  rearAxleY: number; // rideHeightMm + 175 mm
  rideHeightMm: number;
  wheelHalfTrackMm: number;
  irsSpec?: Partial<EscortIrsSpec>;
  rearTurretType: EscortRearTurretType;
  isSoftwareGl: boolean;
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
  matBracketSteel: THREE.Material;
  matBilletSilver: THREE.Material;
  matChrome: THREE.Material;
  matGoldCad: THREE.Material;
  matAxleCase: THREE.Material;
}

/**
 * Builds the 3D Retropower-inspired Chapman-strut Independent Rear Suspension (IRS):
 *  - Bespoke tubular steel rear subframe cradle tied to the ±450 mm chassis rails
 *  - Ford Sierra 7-inch differential housing (178 mm crown wheel / ~182 mm ear width,
 *    single through-bolt upper mount & finned alloy Quaife-ATB rear cover)
 *  - Twin Mk1 Focus RS CV half-shafts with inner Lobro flanges & ribbed rubber boots
 *  - Land Rover Freelander-style rear uprights & bearings + machined Mk1 Mondeo hubs (4×108)
 *  - Custom smaller-diameter rear brake discs + Sierra sliding rear calipers with handbrake lever
 *  - Lotus-Elan-style wide tubular steel lower A-frame wishbones
 *  - Nitron 3-way adjustable coilover Chapman struts + rear toe-control links
 */
export function buildEscortIrs3D(ctx: EscortIrs3DContext): void {
  const {
    parent,
    rearAxleX,
    rearAxleY,
    rideHeightMm,
    wheelHalfTrackMm,
    irsSpec,
    rearTurretType,
    isSoftwareGl,
    disposableGeos,
    disposableMats,
    matBracketSteel,
    matBilletSilver,
    matChrome,
    matGoldCad,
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

  const geo = computeEscortIrsGeometry(irsSpec, wheelHalfTrackMm);
  const { spec } = geo;

  const matSubframe = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.36 })
  );
  const matAlloyCast = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa8b3c2, metalness: 0.84, roughness: 0.28 })
  );
  const matCvBoot = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x181b20, metalness: 0.08, roughness: 0.82 })
  );
  const matHalfshaft = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.34 })
  );
  const matNitronBody = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.24 })
  );
  const matNitronBlue = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.76, roughness: 0.26 })
  );
  const matNitronSpring = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.32, roughness: 0.4 })
  );
  const matDiscIron = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.24 })
  );
  const matCaliper = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3f4756, metalness: 0.76, roughness: 0.34 })
  );
  const matTurretTube = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.78,
      roughness: 0.34,
      side: THREE.DoubleSide,
    })
  );

  const root = new THREE.Group();
  root.name = 'escort-chapman-irs';
  root.userData.halfshaftLengthMm = geo.halfshaftLengthMm;
  root.userData.wishboneLengthMm = geo.wishboneLengthMm;
  root.userData.strutEyeToEyeMm = geo.strutEyeToEyeMm;
  root.userData.rearDiscOdMm = spec.rearDiscOdMm;
  root.userData.clears13InchWheel = geo.clears13InchWheel;
  parent.add(root);

  const addTubeBetween = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    radius: number,
    mat: THREE.Material,
    name?: string,
    target: THREE.Group = root
  ) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 1) return null;
    const mesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius, radius, len, 14)), mat);
    mesh.position.addVectors(a, b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = !isSoftwareGl;
    if (name) mesh.name = name;
    target.add(mesh);
    return mesh;
  };

  // -------------------------------------------------------------------------
  // 1. Bespoke Tubular Rear Subframe Cradle (mounts to ±450 mm chassis rails)
  // -------------------------------------------------------------------------
  const subGroup = new THREE.Group();
  subGroup.name = 'escort-irs-subframe';
  const subFrontX = rearAxleX + 205;
  const subRearX = rearAxleX - 210;
  const subTopY = rearAxleY + 72;
  const subLowY = rearAxleY + spec.lowerPivotOffsetZMm;
  const railZ = 450;
  const pivotZ = spec.inboardPivotHalfWidthMm;

  // Main upper side rails tying into chassis rails (±450 mm)
  for (const s of [-1, 1] as const) {
    addTubeBetween(
      new THREE.Vector3(subFrontX, subTopY, s * railZ),
      new THREE.Vector3(subRearX, subTopY, s * railZ),
      20,
      matSubframe,
      undefined,
      subGroup
    );
    // Vertical drop legs down to lower inboard A-frame pickup beam
    addTubeBetween(
      new THREE.Vector3(subFrontX, subTopY, s * railZ),
      new THREE.Vector3(subFrontX - 18, subLowY, s * pivotZ),
      17,
      matSubframe,
      undefined,
      subGroup
    );
    addTubeBetween(
      new THREE.Vector3(subRearX, subTopY, s * railZ),
      new THREE.Vector3(subRearX + 22, subLowY, s * pivotZ),
      17,
      matSubframe,
      undefined,
      subGroup
    );
    // Lower fore-aft pivot rail holding the A-frame inboard clevises
    addTubeBetween(
      new THREE.Vector3(subFrontX - 18, subLowY, s * pivotZ),
      new THREE.Vector3(subRearX + 22, subLowY, s * pivotZ),
      18,
      matSubframe,
      undefined,
      subGroup
    );
    // Chassis mount flange plate
    const flange = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(72, 10, 56)), matBracketSteel);
    flange.position.set(subFrontX, subTopY + 18, s * railZ);
    subGroup.add(flange);
    const flangeR = flange.clone();
    flangeR.position.set(subRearX, subTopY + 18, s * railZ);
    subGroup.add(flangeR);
  }
  // Upper front & rear crossmembers framing the Sierra 7" differential
  addTubeBetween(
    new THREE.Vector3(subFrontX, subTopY, -railZ),
    new THREE.Vector3(subFrontX, subTopY, railZ),
    20,
    matSubframe,
    undefined,
    subGroup
  );
  addTubeBetween(
    new THREE.Vector3(subRearX, subTopY + 20, -railZ),
    new THREE.Vector3(subRearX, subTopY + 20, railZ),
    20,
    matSubframe,
    undefined,
    subGroup
  );
  // Lower rear tie bar clearing beneath the Sierra 7" diff casing
  addTubeBetween(
    new THREE.Vector3(subRearX + 22, subLowY, -pivotZ),
    new THREE.Vector3(subRearX + 22, subLowY, pivotZ),
    15,
    matSubframe,
    undefined,
    subGroup
  );
  root.add(subGroup);

  // -------------------------------------------------------------------------
  // 2. Ford Sierra 7-inch Differential (178 mm crown wheel / ~182 mm ear width)
  // -------------------------------------------------------------------------
  const diffGroup = new THREE.Group();
  diffGroup.name = 'escort-irs-sierra-diff';
  diffGroup.position.set(rearAxleX, rearAxleY, 0);

  // Main iron housing (~178 mm crown wheel -> Ø194 mm exterior envelope)
  const diffBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(97, 92, 182, 20)),
    matAxleCase
  );
  diffBody.rotation.x = Math.PI * 0.5;
  diffBody.castShadow = !isSoftwareGl;
  diffGroup.add(diffBody);

  // Pinion snout facing forward (+X) meeting the propshaft companion flange
  const snout = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(46, 62, 145, 16)),
    matAxleCase
  );
  snout.rotation.z = -Math.PI * 0.5;
  snout.position.set(122, -4, 0);
  diffGroup.add(snout);

  const pinionFlange = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(52, 52, 14, 16)),
    matBilletSilver
  );
  pinionFlange.rotation.z = Math.PI * 0.5;
  pinionFlange.position.set(198, -4, 0);
  diffGroup.add(pinionFlange);

  // Finned alloy rear Quaife-ATB cover & single through-bolt upper mount ear (Sierra 7" hallmark)
  const rearCover = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(46, 178, 164)),
    matAlloyCast
  );
  rearCover.position.set(-96, 0, 0);
  diffGroup.add(rearCover);
  for (let i = -2; i <= 2; i++) {
    const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 148, 8)), matAlloyCast);
    fin.position.set(-121, 0, i * 28);
    diffGroup.add(fin);
  }
  const upperEar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(19, 19, 186, 14)), matAxleCase);
  upperEar.rotation.x = Math.PI * 0.5;
  upperEar.position.set(-88, 92, 0);
  diffGroup.add(upperEar);
  const topBolt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.5, 6.5, 224, 10)), matGoldCad);
  topBolt.rotation.x = Math.PI * 0.5;
  topBolt.position.set(-88, 92, 0);
  diffGroup.add(topBolt);

  // Side output flanges spanning diffFlangeWidthMm
  const flangeGeo = trackGeo(new THREE.CylinderGeometry(52, 52, 18, 18));
  flangeGeo.rotateX(Math.PI * 0.5);
  for (const s of [-1, 1] as const) {
    const stub = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(30, 34, Math.max(20, geo.innerCvHalfYMm - 88), 14)),
      matAxleCase
    );
    stub.rotation.x = Math.PI * 0.5;
    stub.position.set(0, 0, s * ((88 + geo.innerCvHalfYMm) * 0.5));
    diffGroup.add(stub);

    const outFlange = new THREE.Mesh(flangeGeo, matBracketSteel);
    outFlange.position.set(0, 0, s * geo.innerCvHalfYMm);
    diffGroup.add(outFlange);
  }
  root.add(diffGroup);

  // -------------------------------------------------------------------------
  // 3. Per-Side Chapman-Strut IRS Corners (L = -Z, R = +Z)
  // -------------------------------------------------------------------------
  const camberRad = (spec.staticCamberDeg * Math.PI) / 180;
  const discR = spec.rearDiscOdMm * 0.5;
  const isRoundTurrets = rearTurretType === 'round-turrets';
  const turretHeight = isRoundTurrets ? 392 : 390;

  for (const s of [-1, 1] as const) {
    const side = s < 0 ? 'left' : 'right';

    // A. Focus RS Mk1 CV Driveshaft (exact derived halfshaftLengthMm)
    const pInnerCv = new THREE.Vector3(rearAxleX, rearAxleY, s * geo.innerCvHalfYMm);
    const pOuterCv = new THREE.Vector3(rearAxleX, rearAxleY, s * geo.outerCvHalfYMm);
    addTubeBetween(pInnerCv, pOuterCv, 15, matHalfshaft, `escort-irs-halfshaft-${side}`);

    for (const cvZ of [geo.innerCvHalfYMm, geo.outerCvHalfYMm]) {
      const cvBody = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(48, 48, 38, 16)),
        matBracketSteel
      );
      cvBody.rotation.x = Math.PI * 0.5;
      cvBody.position.set(rearAxleX, rearAxleY, s * cvZ);
      root.add(cvBody);
      const bootShift = cvZ === geo.innerCvHalfYMm ? 34 : -34;
      const boot = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(24, 42, 46, 14)),
        matCvBoot
      );
      boot.rotation.x = s > 0 ? (cvZ === geo.innerCvHalfYMm ? Math.PI * 0.5 : -Math.PI * 0.5) : cvZ === geo.innerCvHalfYMm ? -Math.PI * 0.5 : Math.PI * 0.5;
      boot.position.set(rearAxleX, rearAxleY, s * (cvZ + bootShift));
      root.add(boot);
    }

    // B. Wide Lotus-Elan-style Lower Tubular A-Frame Wishbone
    const pLowerBj = new THREE.Vector3(
      rearAxleX,
      rearAxleY + spec.lowerPivotOffsetZMm,
      s * geo.lowerBallJointHalfYMm
    );
    const pInFwd = new THREE.Vector3(subFrontX - 18, subLowY, s * pivotZ);
    const pInRear = new THREE.Vector3(subRearX + 22, subLowY, s * pivotZ);

    const wishboneGrp = new THREE.Group();
    wishboneGrp.name = `escort-irs-wishbone-${side}`;
    addTubeBetween(pInFwd, pLowerBj, 14.3, matBracketSteel, undefined, wishboneGrp);
    addTubeBetween(pInRear, pLowerBj, 14.3, matBracketSteel, undefined, wishboneGrp);
    // Cross-brace tube near mid-span for torsional rigidity
    const midF = pInFwd.clone().lerp(pLowerBj, 0.45);
    const midR = pInRear.clone().lerp(pLowerBj, 0.45);
    addTubeBetween(midF, midR, 11, matBracketSteel, undefined, wishboneGrp);

    // Outer spherical ball-joint boss & inner polyurethane pivot sleeves
    const bjCup = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(22, 22, 30, 14)),
      matGoldCad
    );
    bjCup.position.copy(pLowerBj);
    wishboneGrp.add(bjCup);
    for (const pIn of [pInFwd, pInRear]) {
      const sleeve = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(19, 19, 44, 14)),
        matSubframe
      );
      sleeve.rotation.z = Math.PI * 0.5;
      sleeve.position.copy(pIn);
      wishboneGrp.add(sleeve);
    }
    root.add(wishboneGrp);

    // C. Toe-Control Tie-Rod Link (rear subframe ear -> upright trailing arm)
    const pToeIn = new THREE.Vector3(subRearX + 22, subLowY + 18, s * (pivotZ + 12));
    const pToeOut = new THREE.Vector3(
      rearAxleX - 96,
      rearAxleY - 22,
      s * (geo.lowerBallJointHalfYMm - 8)
    );
    addTubeBetween(pToeIn, pToeOut, 9, matGoldCad, `escort-irs-toe-link-${side}`);

    // D. Freelander-style Rear Upright + Machined Mk1 Mondeo Hub (tilted by staticCamberDeg)
    const hubGroup = new THREE.Group();
    hubGroup.name = `escort-irs-upright-${side}`;
    hubGroup.position.set(rearAxleX, rearAxleY, s * wheelHalfTrackMm);
    // Tilt top inward toward Z=0 for negative camber
    hubGroup.rotation.x = s * -camberRad;

    const uprightCore = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(64, 62, 56, 18)),
      matAlloyCast
    );
    uprightCore.rotation.x = Math.PI * 0.5;
    uprightCore.position.z = -s * 54;
    hubGroup.add(uprightCore);

    // Lower clevis arm meeting A-frame ball joint
    const lowerEar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(52, 82, 42)), matAlloyCast);
    lowerEar.position.set(0, -48, -s * 68);
    hubGroup.add(lowerEar);

    // Upper pinch-clamp neck accepting the Nitron Chapman strut
    const upperNeck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(28, 30, 68, 14)),
      matAlloyCast
    );
    upperNeck.position.set(0, 56, -s * 78);
    hubGroup.add(upperNeck);

    // Machined Mk1 Mondeo rear hub flange + 4×108 mm wheel studs
    const hubFlange = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(62, 62, 16, 18)),
      matBilletSilver
    );
    hubFlange.name = `escort-irs-hub-${side}`;
    hubFlange.rotation.x = Math.PI * 0.5;
    hubFlange.position.z = -s * 14;
    hubGroup.add(hubFlange);

    const studGeo = trackGeo(new THREE.CylinderGeometry(6, 6, 30, 10));
    studGeo.rotateX(Math.PI * 0.5);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      const stud = new THREE.Mesh(studGeo, matGoldCad);
      stud.position.set(Math.cos(a) * 54, Math.sin(a) * 54, -s * 2);
      hubGroup.add(stud);
    }

    // E. Custom Smaller Rear Brake Disc (exact rearDiscOdMm) + Sierra Rear Caliper
    const disc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(discR, discR, 10, 28)),
      matDiscIron
    );
    disc.name = `escort-irs-disc-${side}`;
    disc.userData.rearDiscOdMm = spec.rearDiscOdMm;
    disc.rotation.x = Math.PI * 0.5;
    disc.position.z = -s * 28;
    hubGroup.add(disc);

    const hat = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(68, 72, 22, 20)),
      matSubframe
    );
    hat.rotation.x = Math.PI * 0.5;
    hat.position.z = -s * 22;
    hubGroup.add(hat);

    // Ford Sierra sliding rear caliper (with integrated handbrake lever) at trailing rear quadrant
    const calGrp = new THREE.Group();
    calGrp.name = `escort-irs-caliper-${side}`;
    calGrp.position.set(-discR + 18, 22, -s * 28);
    const calBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(58, 92, 54)), matCaliper);
    const hbArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 46, 12)), matGoldCad);
    hbArm.position.set(-28, -28, -s * 22);
    hbArm.rotation.z = 0.4;
    calGrp.add(calBody, hbArm);
    hubGroup.add(calGrp);

    root.add(hubGroup);

    // F. Nitron 3-Way Adjustable Coilover Chapman Strut + Rear Turret Shell
    const pStrutBot = new THREE.Vector3(rearAxleX, rearAxleY + 35, s * (wheelHalfTrackMm - 80));
    const pStrutTop = new THREE.Vector3(
      rearAxleX,
      rearAxleY + geo.turretTopOffsetZMm,
      s * geo.strutTopHalfYMm
    );
    const strutAxis = new THREE.Vector3().subVectors(pStrutTop, pStrutBot);
    const strutLen = strutAxis.length();
    const strutQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      strutAxis.clone().normalize()
    );

    const strutGrp = new THREE.Group();
    strutGrp.name = `escort-irs-strut-${side}`;
    strutGrp.position.copy(pStrutBot);
    strutGrp.quaternion.copy(strutQuat);

    const body = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(23, 23, Math.min(235, strutLen * 0.62), 16)),
      matNitronBody
    );
    body.position.y = strutLen * 0.28;
    const rod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(9, 9, strutLen * 0.85, 12)),
      matChrome
    );
    rod.position.y = strutLen * 0.56;
    const lowerPerch = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(36, 36, 14, 16)),
      matNitronBlue
    );
    lowerPerch.position.y = strutLen * 0.22;
    const topCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(36, 34, 14, 16)),
      matNitronBlue
    );
    topCap.position.y = strutLen * 0.86;
    // Piggyback 3-way damping reservoir canister
    const reservoir = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(18, 18, 105, 14)),
      matNitronBlue
    );
    reservoir.position.set(36, strutLen * 0.42, 0);

    // Helical coil spring spanning lower perch -> top cap
    const springStart = strutLen * 0.24;
    const springLen = strutLen * 0.61;
    const helixPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 88; i++) {
      const t = i / 88;
      const a = t * 8 * Math.PI * 2;
      helixPts.push(new THREE.Vector3(Math.cos(a) * 32, springStart + t * springLen, Math.sin(a) * 32));
    }
    const spring = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 88, 5.2, 7, false)),
      matNitronSpring
    );
    strutGrp.add(body, rod, lowerPerch, topCap, reservoir, spring);
    root.add(strutGrp);

    // Rear turret shell framing the top mount (reuses round Ø120 vs square box selection)
    const turretGrp = new THREE.Group();
    turretGrp.name = `escort-irs-turret-${side}`;
    turretGrp.position.set(pStrutTop.x, rideHeightMm + 220, pStrutTop.z);
    if (isRoundTurrets) {
      const shell = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(60, 62, turretHeight, 24, 1, true)),
        matTurretTube
      );
      shell.position.y = turretHeight * 0.5;
      const cap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(62, 62, 6, 24)),
        matBracketSteel
      );
      cap.position.y = turretHeight;
      turretGrp.add(shell, cap);
    } else {
      const box = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(114, turretHeight, 114)),
        matTurretTube
      );
      box.position.y = turretHeight * 0.5;
      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(118, 6, 118)), matBracketSteel);
      cap.position.y = turretHeight;
      turretGrp.add(box, cap);
    }
    root.add(turretGrp);
  }
}
