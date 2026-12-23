import * as THREE from 'three';
import {
  EscortEnginePreset,
  EscortExhaustMufflerType,
  EscortExhaustPlacementType,
  EscortExhaustRouteType,
} from '../types/engineering';

export interface EscortExhaustRouteInfo {
  id: EscortExhaustRouteType;
  label: string;
  shortLabel: string;
  summary: string;
}

export const ESCORT_EXHAUST_ROUTE_OPTIONS: EscortExhaustRouteInfo[] = [
  {
    id: 'over-axle-lh',
    label: 'Over-Axle LH Rear Exit',
    shortLabel: 'Over-Axle Rear',
    summary:
      'Classic Group 4 underfloor channel (z=-225 mm) with swan-neck arch over Atlas axle between diff & LH 4-link.',
  },
  {
    id: 'under-axle-lh',
    label: 'Under-Axle Straight Race',
    shortLabel: 'Under-Axle',
    summary:
      'Low-drag straight mandrel pipe passing beneath Atlas axle tube; watch bump/speed-bump ground clearance.',
  },
  {
    id: 'side-exit-lh',
    label: 'Side-Exit Sill (Pre-Rear Arch)',
    shortLabel: 'Side-Exit Sill',
    summary:
      'Competition side-exit sweeping under LH sill ahead of rear wheel arch (x=-460 mm), bypassing axle/Watts/Panhard.',
  },
  {
    id: 'dual-over-axle',
    label: 'Twin Pipe Dual Over-Axle',
    shortLabel: 'Twin Dual Rear',
    summary:
      'True dual underfloor runs (z=±225 mm) with twin over-axle swan necks & dual tailboxes (ideal for LS V8 swaps).',
  },
  {
    id: 'none',
    label: 'No Exhaust Routing',
    shortLabel: 'No Exhaust',
    summary: 'Hides full underbody exhaust mockup; leaves header collector stubs only.',
  },
];

export interface EscortExhaustMufflerInfo {
  id: EscortExhaustMufflerType;
  label: string;
  shortLabel: string;
  spec: string;
  summary: string;
}

export const ESCORT_EXHAUST_MUFFLER_OPTIONS: EscortExhaustMufflerInfo[] = [
  {
    id: 'resonator-plus-rear',
    label: 'Mid Resonator + Rear Silencer',
    shortLabel: 'Resonator + Box',
    spec: '300 mm Oval Mid-Resonator + 340 mm Absorption Rear Box (~96-98 dBA)',
    summary:
      'Trackday/MSA rally compliant dual-stage system with tucked floor resonator and full rear silencer.',
  },
  {
    id: 'rear-silencer-only',
    label: 'Single Competition Rear Box',
    shortLabel: 'Rear Box Only',
    spec: 'Straight Mid-Pipe + 340 mm Group 4 Straight-Through Box (~102-104 dBA)',
    summary:
      'Classic Boreham Group 4 layout with V-band mid-pipe and single straight-through rear silencer.',
  },
  {
    id: 'twin-bullet-resonators',
    label: 'Twin Inline Bullet Resonators',
    shortLabel: 'Bullet Resonators',
    spec: '2× Ø100×220 mm Perforated Stainless Glasspack Bullets',
    summary:
      'High-ground-clearance twin inline round resonators tucked cleanly inside the underfloor channel.',
  },
  {
    id: 'straight-pipe',
    label: 'Unsilenced Straight Pipe',
    shortLabel: 'Straight Pipe',
    spec: 'Mandrel Stainless Tubing + V-Band / Slip-Joint Couplers Only',
    summary:
      'Minimum weight/bulk baseline routing for checking floor, 4-link, Panhard/Watts & axle bump clearance.',
  },
];

export interface EscortExhaustPlacementInfo {
  id: EscortExhaustPlacementType;
  label: string;
  shortLabel: string;
  summary: string;
}

export const ESCORT_EXHAUST_PLACEMENT_OPTIONS: EscortExhaustPlacementInfo[] = [
  {
    id: 'boot-recess-lh',
    label: 'Rear Boot Valance (Longitudinal)',
    shortLabel: 'Rear Valance',
    summary:
      'Longitudinal rear box slung under LH boot recess (z=-240 mm), inboard of -450 mm rear frame rail.',
  },
  {
    id: 'transverse-rear',
    label: 'Transverse Rear Cross-Flow Box',
    shortLabel: 'Transverse Rear',
    summary:
      'RS2000/Rally transverse silencer across rear valance (x=-1535 mm) aft of Panhard/Watts linkage.',
  },
  {
    id: 'mid-floor-shifted',
    label: 'Shifted Forward (Mid-Floor Belly)',
    shortLabel: 'Mid-Floor Shifted',
    summary:
      'Main silencer shifted forward into underfloor channel (x=-40 mm) with heatshield, keeping rear valance clear.',
  },
];

export interface EscortExhaust3DContext {
  cageRoot: THREE.Group;
  rideHeightMm: number;
  frontAxleX: number;
  rearAxleX: number;
  bulkheadX: number;
  enginePreset: EscortEnginePreset;
  exhaustRoute: EscortExhaustRouteType;
  exhaustMuffler: EscortExhaustMufflerType;
  exhaustPlacement: EscortExhaustPlacementType;
  isWattsLinkage: boolean;
  isSoftwareGl: boolean;
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
  matBracketSteel: THREE.Material;
  matBilletSilver: THREE.Material;
  matChrome: THREE.Material;
}

function makeOvalCrossSection(width: number, height: number): THREE.Shape {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(hh * 0.85, hw * 0.45);
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, 0);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, 0);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  s.closePath();
  return s;
}

export function buildEscortExhaust3D(ctx: EscortExhaust3DContext): void {
  const {
    cageRoot,
    rideHeightMm,
    frontAxleX,
    rearAxleX,
    bulkheadX,
    enginePreset,
    exhaustRoute,
    exhaustMuffler,
    exhaustPlacement,
    isWattsLinkage,
    isSoftwareGl,
    disposableGeos,
    disposableMats,
    matBracketSteel,
    matBilletSilver,
    matChrome,
  } = ctx;

  if (exhaustRoute === 'none') return;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  const matStainlessPipe = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.86,
      roughness: 0.26,
    })
  );
  const matMufflerCan = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.82,
      roughness: 0.22,
    })
  );
  const matHeatTint = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc29b61,
      metalness: 0.88,
      roughness: 0.24,
    })
  );
  const matPolyHanger = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.14,
      roughness: 0.56,
    })
  );
  const matHeatShield = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.72,
      roughness: 0.42,
      side: THREE.DoubleSide,
    })
  );
  const matTightAmber = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const matAmberLine = trackMat(
    new THREE.LineBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.85,
    })
  );

  const floorY = rideHeightMm;
  const crankY = floorY + 185;
  const firewallX = bulkheadX + 45; // 1045

  const group = new THREE.Group();
  cageRoot.add(group);

  const addMesh = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const m = new THREE.Mesh(trackGeo(geo), mat);
    m.castShadow = !isSoftwareGl;
    m.receiveShadow = !isSoftwareGl;
    group.add(m);
    return m;
  };

  const addTube = (pts: THREE.Vector3[], radius: number, mat: THREE.Material, segs = 40) => {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.28);
    return addMesh(new THREE.TubeGeometry(curve, segs, radius, 14, false), mat);
  };

  // Stainless V-Band Clamp Collar along X or oriented tangent
  const addVBand = (pos: THREE.Vector3, radius: number, dir?: THREE.Vector3) => {
    const band = addMesh(
      new THREE.CylinderGeometry(radius + 6.5, radius + 6.5, 22, 16),
      matBilletSilver
    );
    band.position.copy(pos);
    if (dir) {
      band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    } else {
      band.rotation.z = Math.PI * 0.5;
    }
    const clampNut = addMesh(new THREE.BoxGeometry(10, 12, 14), matChrome);
    clampNut.position.set(pos.x, pos.y + radius + 8, pos.z);
  };

  // Tri-bolt Collector Flange
  const addTriFlange = (pos: THREE.Vector3, radius: number) => {
    const plate = addMesh(
      new THREE.CylinderGeometry(radius + 14, radius + 14, 10, 3),
      matBracketSteel
    );
    plate.rotation.z = Math.PI * 0.5;
    plate.position.copy(pos);
  };

  // Polyurethane Exhaust Hanger Bobbin + Weld-on Floor/Boot Hook
  const addHangerBobbin = (pipeCenter: THREE.Vector3, pipeR: number) => {
    const bobPos = new THREE.Vector3(pipeCenter.x, pipeCenter.y + pipeR + 18, pipeCenter.z);
    const poly = addMesh(new THREE.BoxGeometry(22, 34, 16), matPolyHanger);
    poly.position.copy(bobPos);

    const lowerPin = addMesh(new THREE.CylinderGeometry(4, 4, 24, 8), matChrome);
    lowerPin.rotation.x = Math.PI * 0.5;
    lowerPin.position.set(pipeCenter.x, pipeCenter.y + pipeR + 8, pipeCenter.z);

    const floorBrk = addMesh(new THREE.BoxGeometry(28, 18, 22), matBracketSteel);
    floorBrk.position.set(pipeCenter.x, bobPos.y + 18, pipeCenter.z);
  };

  // Oval Stainless Silencer / Resonator Box oriented along X (or Z for transverse)
  const addOvalCanister = (
    center: THREE.Vector3,
    len: number,
    width: number,
    height: number,
    transverse = false
  ) => {
    const shape = makeOvalCrossSection(width, height);
    const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
    bodyGeo.translate(0, 0, -len * 0.5);
    if (!transverse) {
      bodyGeo.rotateY(Math.PI * 0.5);
    }
    const body = addMesh(bodyGeo, matMufflerCan);
    body.position.copy(center);

    // Rolled end seam collars
    const ringGeo = new THREE.ExtrudeGeometry(makeOvalCrossSection(width + 6, height + 6), {
      depth: 10,
      bevelEnabled: false,
    });
    ringGeo.translate(0, 0, -5);
    if (!transverse) {
      ringGeo.rotateY(Math.PI * 0.5);
    }
    for (const s of [-1, 1] as const) {
      const collar = addMesh(ringGeo.clone(), matBilletSilver);
      collar.position.copy(center);
      if (transverse) {
        collar.position.z += s * (len * 0.5 - 4);
      } else {
        collar.position.x += s * (len * 0.5 - 4);
      }
    }
  };

  // Compact Round Bullet Glasspack Resonator with Tapered Cones
  const addBulletResonator = (center: THREE.Vector3, len: number, shellR: number, pipeR: number) => {
    const coneLen = 36;
    const barrelLen = Math.max(80, len - coneLen * 2);

    const barrel = addMesh(
      new THREE.CylinderGeometry(shellR, shellR, barrelLen, 18),
      matMufflerCan
    );
    barrel.rotation.z = Math.PI * 0.5;
    barrel.position.copy(center);

    const frontCone = addMesh(
      new THREE.CylinderGeometry(pipeR + 1, shellR, coneLen, 16),
      matHeatTint
    );
    frontCone.rotation.z = -Math.PI * 0.5;
    frontCone.position.set(center.x + barrelLen * 0.5 + coneLen * 0.5, center.y, center.z);

    const rearCone = addMesh(
      new THREE.CylinderGeometry(shellR, pipeR + 1, coneLen, 16),
      matHeatTint
    );
    rearCone.rotation.z = -Math.PI * 0.5;
    rearCone.position.set(center.x - barrelLen * 0.5 - coneLen * 0.5, center.y, center.z);

    // Embossed seam rings
    for (const s of [-1, 1] as const) {
      const seam = addMesh(
        new THREE.CylinderGeometry(shellR + 2.5, shellR + 2.5, 8, 18),
        matBilletSilver
      );
      seam.rotation.z = Math.PI * 0.5;
      seam.position.set(center.x + s * (barrelLen * 0.5 - 3), center.y, center.z);
    }
  };

  // Rolled Slash-Cut Tailpipe Tip
  const addTailTip = (exitPos: THREE.Vector3, tipR: number, rotY = 0) => {
    const tipGrp = new THREE.Group();
    tipGrp.position.copy(exitPos);
    tipGrp.rotation.y = rotY;
    const pipe = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(tipR, tipR - 2, 95, 18)),
      matChrome
    );
    pipe.rotation.z = -Math.PI * 0.5;
    const lip = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(tipR, 3, 10, 20)),
      matChrome
    );
    lip.rotation.y = Math.PI * 0.5;
    lip.position.x = -47;
    tipGrp.add(pipe, lip);
    group.add(tipGrp);
  };

  // -------------------------------------------------------------------------
  // 1. Engine Collector Tie-In Points & Pipe Sizing per Powertrain
  // -------------------------------------------------------------------------
  const isDualRoute = exhaustRoute === 'dual-over-axle';
  const zFloorLH = -225;
  const zFloorRH = 225;
  const underFloorY = floorY - 36; // Tucked neatly inside channel beside ±380 rail bottom (floorY-51)

  let pipeRadius = 28.5; // 57 mm (2.25") clubman/rally standard
  if (enginePreset === 'ford-xflow-rocket') pipeRadius = 25.5; // 51 mm (2.0")
  if (
    enginePreset === 'ford-duratec-nc6' ||
    enginePreset === 'ford-millington-qbe60g' ||
    enginePreset === 'rover-k19-vhpd-t9'
  ) {
    pipeRadius = 31.75; // 63.5 mm (2.5") competition rally/track system
  }
  if (enginePreset === 'ford-yb-t5' || enginePreset === 'ford-ecoboost-23-i4') pipeRadius = 34; // 68 mm (~2.75") turbo
  if (enginePreset === 'gm-ls-60-t5') pipeRadius = isDualRoute ? 31.75 : 36; // Twin 2.5" or Single 3.0"

  // Track primary feed point(s) entering the underfloor system around x = 440..500
  const floorFeedPoints: Array<{ zChannel: number; feedX: number }> = [];

  if (enginePreset === 'none') {
    const startX = firewallX - 165; // 880
    addVBand(new THREE.Vector3(startX, underFloorY, zFloorLH), pipeRadius);
    addTube(
      [
        new THREE.Vector3(startX, underFloorY, zFloorLH),
        new THREE.Vector3(startX - 180, underFloorY, zFloorLH),
        new THREE.Vector3(460, underFloorY, zFloorLH),
      ],
      pipeRadius,
      matStainlessPipe,
      18
    );
    floorFeedPoints.push({ zChannel: zFloorLH, feedX: 460 });
    if (isDualRoute) {
      addVBand(new THREE.Vector3(startX, underFloorY, zFloorRH), pipeRadius);
      addTube(
        [
          new THREE.Vector3(startX, underFloorY, zFloorRH),
          new THREE.Vector3(startX - 180, underFloorY, zFloorRH),
          new THREE.Vector3(460, underFloorY, zFloorRH),
        ],
        pipeRadius,
        matStainlessPipe,
        18
      );
      floorFeedPoints.push({ zChannel: zFloorRH, feedX: 460 });
    }
  } else if (enginePreset === 'ford-yb-t5' || enginePreset === 'ford-ecoboost-10-i3') {
    // YB 2.75"/3" or 1.0L EcoBoost 2.25" LH (-Z) turbo downpipe drops beneath sloped toe-board at (firewallX-60, underFloorY, -225)
    const turboJoin = new THREE.Vector3(firewallX - 60, underFloorY, zFloorLH);
    addVBand(turboJoin, pipeRadius);
    addTube(
      [
        turboJoin,
        new THREE.Vector3(740, underFloorY, zFloorLH),
        new THREE.Vector3(460, underFloorY, zFloorLH),
      ],
      pipeRadius,
      matHeatTint,
      24
    );
    floorFeedPoints.push({ zChannel: zFloorLH, feedX: 460 });
    if (isDualRoute) {
      // Split Y-branch behind gearbox mount to feed twin rear runs
      addTube(
        [
          new THREE.Vector3(580, underFloorY, zFloorLH),
          new THREE.Vector3(500, floorY - 50, 0),
          new THREE.Vector3(420, underFloorY, zFloorRH),
        ],
        pipeRadius * 0.82,
        matStainlessPipe,
        22
      );
      addVBand(new THREE.Vector3(580, underFloorY, zFloorLH), pipeRadius);
      floorFeedPoints.push({ zChannel: zFloorRH, feedX: 420 });
    }
  } else if (enginePreset === 'ford-ecoboost-23-i4') {
    // 2.3L EcoBoost (Mustang RWD layout) RH (+Z) turbo downpipe joins under toe-board then crosses to LH channel (single) or stays RH (dual)
    const turboJoinRh = new THREE.Vector3(firewallX - 60, underFloorY, zFloorRH);
    addVBand(turboJoinRh, pipeRadius);
    if (isDualRoute) {
      addTube(
        [
          turboJoinRh,
          new THREE.Vector3(740, underFloorY, zFloorRH),
          new THREE.Vector3(460, underFloorY, zFloorRH),
        ],
        pipeRadius,
        matHeatTint,
        24
      );
      addTube(
        [
          new THREE.Vector3(580, underFloorY, zFloorRH),
          new THREE.Vector3(500, floorY - 50, 0),
          new THREE.Vector3(420, underFloorY, zFloorLH),
        ],
        pipeRadius * 0.82,
        matStainlessPipe,
        22
      );
      addVBand(new THREE.Vector3(580, underFloorY, zFloorRH), pipeRadius);
      floorFeedPoints.push({ zChannel: zFloorLH, feedX: 420 });
      floorFeedPoints.push({ zChannel: zFloorRH, feedX: 460 });
    } else {
      addTube(
        [
          turboJoinRh,
          new THREE.Vector3(740, underFloorY, 210),
          new THREE.Vector3(585, floorY - 52, 0),
          new THREE.Vector3(460, underFloorY, zFloorLH),
        ],
        pipeRadius,
        matHeatTint,
        28
      );
      addVBand(new THREE.Vector3(460, underFloorY, zFloorLH), pipeRadius);
      floorFeedPoints.push({ zChannel: zFloorLH, feedX: 460 });
    }
  } else if (
    enginePreset === 'ford-pinto-t9' ||
    enginePreset === 'ford-zetec-t9' ||
    enginePreset === 'ford-st170-t9'
  ) {
    // Pinto / Zetec / ST170 4-2-1 collector is on RH (+Z)
    const isZetecFam =
      enginePreset === 'ford-zetec-t9' || enginePreset === 'ford-st170-t9';
    const rearOffset = isZetecFam ? 242 : 245;
    const startOffset = isZetecFam ? 14 : 16;
    const rhZ =
      enginePreset === 'ford-st170-t9'
        ? 224
        : enginePreset === 'ford-zetec-t9'
          ? 220
          : 225;
    const pFlange = new THREE.Vector3(
      frontAxleX - rearOffset + startOffset - 45 - 65,
      crankY - 52,
      rhZ
    );
    addTriFlange(pFlange, pipeRadius);
    if (isDualRoute) {
      addTube(
        [
          pFlange,
          new THREE.Vector3(1005, floorY + 10, 222),
          new THREE.Vector3(945, underFloorY, zFloorRH),
          new THREE.Vector3(460, underFloorY, zFloorRH),
        ],
        pipeRadius,
        matHeatTint,
        24
      );
      addTube(
        [
          new THREE.Vector3(620, underFloorY, zFloorRH),
          new THREE.Vector3(530, floorY - 50, 0),
          new THREE.Vector3(440, underFloorY, zFloorLH),
        ],
        pipeRadius * 0.85,
        matStainlessPipe,
        22
      );
      floorFeedPoints.push({ zChannel: zFloorLH, feedX: 440 });
      floorFeedPoints.push({ zChannel: zFloorRH, feedX: 460 });
    } else {
      // Authentic RHD Escort Pinto downpipe dropping beneath toe-board on RH then crossing under propshaft tunnel into LH channel
      addTube(
        [
          pFlange,
          new THREE.Vector3(1005, floorY + 10, 222),
          new THREE.Vector3(945, underFloorY, 218),
          new THREE.Vector3(720, underFloorY, 200),
          new THREE.Vector3(575, floorY - 52, 0),
          new THREE.Vector3(455, underFloorY, zFloorLH),
        ],
        pipeRadius,
        matHeatTint,
        32
      );
      addVBand(new THREE.Vector3(455, underFloorY, zFloorLH), pipeRadius);
      floorFeedPoints.push({ zChannel: zFloorLH, feedX: 455 });
    }
  } else if (enginePreset === 'gm-ls-60-t5') {
    // Twin LS V8 collectors at (rearBlockX+55 = 1120, crankY-68 = floorY+117, ±342), rear flange x = 1055
    const lsFlangeX = frontAxleX - 335 + 55 - 65; // 1055
    const lsFlangeY = crankY - 68;
    const bankRadius = 31.75; // 2.5" per bank
    const pFlangeL = new THREE.Vector3(lsFlangeX, lsFlangeY, -342);
    const pFlangeR = new THREE.Vector3(lsFlangeX, lsFlangeY, 342);
    addTriFlange(pFlangeL, bankRadius);
    addTriFlange(pFlangeR, bankRadius);

    if (isDualRoute) {
      addTube(
        [
          pFlangeL,
          new THREE.Vector3(1005, floorY + 6, -295),
          new THREE.Vector3(940, underFloorY, zFloorLH),
          new THREE.Vector3(460, underFloorY, zFloorLH),
        ],
        bankRadius,
        matHeatTint,
        24
      );
      addTube(
        [
          pFlangeR,
          new THREE.Vector3(1005, floorY + 6, 295),
          new THREE.Vector3(940, underFloorY, zFloorRH),
          new THREE.Vector3(460, underFloorY, zFloorRH),
        ],
        bankRadius,
        matHeatTint,
        24
      );
      // Balance H-pipe crossover behind T5 crossmember
      const hPipe = addMesh(
        new THREE.CylinderGeometry(22, 22, zFloorRH - zFloorLH, 12),
        matStainlessPipe
      );
      hPipe.rotation.x = Math.PI * 0.5;
      hPipe.position.set(535, underFloorY - 2, 0);
      floorFeedPoints.push({ zChannel: zFloorLH, feedX: 460 });
      floorFeedPoints.push({ zChannel: zFloorRH, feedX: 460 });
    } else {
      // Both banks tuck beneath toe-board into underfloor channels, RH crosses behind T5 crossmember into 2-into-1 Y-pipe @ x=450, z=-225
      const yMerge = new THREE.Vector3(450, underFloorY, zFloorLH);
      addTube(
        [
          pFlangeL,
          new THREE.Vector3(1005, floorY + 6, -290),
          new THREE.Vector3(940, underFloorY, zFloorLH),
          yMerge,
        ],
        bankRadius,
        matHeatTint,
        24
      );
      addTube(
        [
          pFlangeR,
          new THREE.Vector3(1005, floorY + 6, 290),
          new THREE.Vector3(940, underFloorY, 215),
          new THREE.Vector3(620, floorY - 52, 0),
          yMerge,
        ],
        bankRadius,
        matHeatTint,
        28
      );
      // Stepped stainless 2-into-1 merge cone
      const yCone = addMesh(
        new THREE.CylinderGeometry(pipeRadius, bankRadius + 4, 72, 16),
        matHeatTint
      );
      yCone.rotation.z = Math.PI * 0.5;
      yCone.position.set(yMerge.x - 15, underFloorY, zFloorLH);
      addVBand(new THREE.Vector3(yMerge.x - 52, underFloorY, zFloorLH), pipeRadius);
      floorFeedPoints.push({ zChannel: zFloorLH, feedX: yMerge.x - 52 });
    }
  } else {
    // X-Flow, BDA, C20XE, Duratec HE, Millington Diamond, Rover K-Series (LH -Z 4-into-1 / 4-2-1 collector)
    const rearBlockX =
      enginePreset === 'vauxhall-c20xe-t9'
        ? frontAxleX - 255
        : enginePreset === 'rover-k18-t9' || enginePreset === 'rover-k19-vhpd-t9'
          ? frontAxleX - 225
          : frontAxleX - 235;
    const startOffset =
      enginePreset === 'ford-bda-zf' || enginePreset === 'ford-millington-qbe60g'
        ? 12
        : enginePreset === 'vauxhall-c20xe-t9' ||
            enginePreset === 'ford-duratec-nc6' ||
            enginePreset === 'rover-k18-t9' ||
            enginePreset === 'rover-k19-vhpd-t9'
          ? 10
          : 0;
    const cZ = enginePreset === 'ford-xflow-rocket' ? -195 : -205;
    const flangeX = rearBlockX + startOffset - 45 - 65;
    const pFlange = new THREE.Vector3(flangeX, crankY - 52, cZ);
    addTriFlange(pFlange, pipeRadius);

    addTube(
      [
        pFlange,
        new THREE.Vector3(1005, floorY + 10, -214),
        new THREE.Vector3(940, underFloorY, zFloorLH),
        new THREE.Vector3(460, underFloorY, zFloorLH),
      ],
      pipeRadius,
      matHeatTint,
      24
    );
    addVBand(new THREE.Vector3(460, underFloorY, zFloorLH), pipeRadius);
    floorFeedPoints.push({ zChannel: zFloorLH, feedX: 460 });

    if (isDualRoute) {
      addTube(
        [
          new THREE.Vector3(620, underFloorY, zFloorLH),
          new THREE.Vector3(530, floorY - 50, 0),
          new THREE.Vector3(430, underFloorY, zFloorRH),
        ],
        pipeRadius * 0.85,
        matStainlessPipe,
        22
      );
      floorFeedPoints.push({ zChannel: zFloorRH, feedX: 430 });
    }
  }

  // -------------------------------------------------------------------------
  // 2. Dimpled Alloy Floor & Tank Heatshields
  // -------------------------------------------------------------------------
  for (const feed of floorFeedPoints) {
    const midShield = addMesh(
      new THREE.BoxGeometry(580, 4, 155),
      matHeatShield
    );
    midShield.position.set(120, floorY - 3, feed.zChannel);

    const fwdShield = addMesh(
      new THREE.BoxGeometry(420, 4, 165),
      matHeatShield
    );
    fwdShield.position.set(775, floorY - 3, feed.zChannel);
  }

  if (exhaustRoute !== 'side-exit-lh') {
    if (exhaustPlacement === 'transverse-rear') {
      const bootShield = addMesh(new THREE.BoxGeometry(220, 4, 520), matHeatShield);
      bootShield.position.set(rearAxleX - 535, floorY + 286, 0);
    } else {
      for (const feed of floorFeedPoints) {
        const bootShield = addMesh(new THREE.BoxGeometry(460, 4, 210), matHeatShield);
        bootShield.position.set(rearAxleX - 480, floorY + 286, feed.zChannel);
      }
    }
  }

  // -------------------------------------------------------------------------
  // 3. Underfloor Channel, Resonator(s), Axle Crossing, Rear Silencer & Tailpipe
  // -------------------------------------------------------------------------
  const transverseCanBuilt = { done: false };

  for (let idx = 0; idx < floorFeedPoints.length; idx++) {
    const { zChannel, feedX } = floorFeedPoints[idx];
    const zSign = zChannel < 0 ? -1 : 1;

    if (exhaustRoute === 'side-exit-lh') {
      // Sweep cleanly down floor channel then exit outboard beneath LH sill ahead of rear wheel arch (x = -460)
      const sideExitTip = new THREE.Vector3(-460, floorY - 36, zSign * 692);
      const pts = [
        new THREE.Vector3(feedX, underFloorY, zChannel),
        new THREE.Vector3(240, underFloorY, zChannel),
        new THREE.Vector3(-40, underFloorY, zChannel),
        new THREE.Vector3(-250, underFloorY - 2, zSign * 310),
        new THREE.Vector3(-375, underFloorY - 2, zSign * 535),
        sideExitTip,
      ];
      addTube(pts, pipeRadius, matStainlessPipe, 38);
      addTailTip(sideExitTip, pipeRadius + 3, zSign * 0.65);
      addHangerBobbin(new THREE.Vector3(280, underFloorY, zChannel), pipeRadius);
      addHangerBobbin(new THREE.Vector3(-230, underFloorY, zSign * 300), pipeRadius);

      // Muffler / Resonator choices adapted cleanly to side-exit underfloor span
      if (exhaustMuffler === 'twin-bullet-resonators') {
        addBulletResonator(new THREE.Vector3(230, underFloorY, zChannel), 210, 48, pipeRadius);
        addBulletResonator(new THREE.Vector3(-40, underFloorY, zChannel), 210, 48, pipeRadius);
      } else if (exhaustMuffler === 'resonator-plus-rear') {
        addBulletResonator(new THREE.Vector3(240, underFloorY, zChannel), 220, 48, pipeRadius);
        addOvalCanister(new THREE.Vector3(-35, floorY - 28, zChannel), 265, 138, 76, false);
      } else if (exhaustMuffler === 'rear-silencer-only') {
        addOvalCanister(new THREE.Vector3(60, floorY - 28, zChannel), 285, 142, 78, false);
      } else {
        addVBand(new THREE.Vector3(80, underFloorY, zChannel), pipeRadius);
      }
      continue;
    }

    // Rear-exit paths (over-axle, under-axle, dual-over-axle)
    const zAxleLine = zSign * 235;
    const isUnderAxle = exhaustRoute === 'under-axle-lh';

    // A. Underfloor Mid-Section (feedX -> -480)
    const midEndX = -480;
    addTube(
      [
        new THREE.Vector3(feedX, underFloorY, zChannel),
        new THREE.Vector3(180, underFloorY, zChannel),
        new THREE.Vector3(-120, underFloorY, zChannel),
        new THREE.Vector3(midEndX, underFloorY, zAxleLine),
      ],
      pipeRadius,
      matStainlessPipe,
      28
    );
    addHangerBobbin(new THREE.Vector3(260, underFloorY, zChannel), pipeRadius);
    addHangerBobbin(new THREE.Vector3(-250, underFloorY, zChannel), pipeRadius);

    // Mid-Floor Resonator / Shifted Primary Silencer Placement
    if (exhaustMuffler === 'twin-bullet-resonators') {
      addBulletResonator(new THREE.Vector3(220, underFloorY, zChannel), 220, 50, pipeRadius);
      addBulletResonator(new THREE.Vector3(-55, underFloorY, zChannel), 220, 50, pipeRadius);
    } else if (exhaustMuffler === 'resonator-plus-rear') {
      if (exhaustPlacement === 'mid-floor-shifted') {
        // Oversized oval belly silencer shifted forward + optional bullet front resonator
        addBulletResonator(new THREE.Vector3(250, underFloorY, zChannel), 185, 45, pipeRadius);
        addOvalCanister(new THREE.Vector3(-35, floorY - 26, zChannel), 310, 146, 78, false);
      } else {
        addOvalCanister(new THREE.Vector3(110, floorY - 26, zChannel), 280, 136, 74, false);
      }
    } else if (
      exhaustMuffler === 'rear-silencer-only' &&
      exhaustPlacement === 'mid-floor-shifted'
    ) {
      addOvalCanister(new THREE.Vector3(-20, floorY - 26, zChannel), 320, 146, 78, false);
    } else {
      addVBand(new THREE.Vector3(110, underFloorY, zChannel), pipeRadius);
    }

    // B. Axle Crossing Segment (-480 -> rearAxleX - 340 = -1340)
    const postAxleX = rearAxleX - 340; // -1340
    addVBand(new THREE.Vector3(midEndX, underFloorY, zAxleLine), pipeRadius);

    if (isUnderAxle) {
      // Straight tarmac race sweep passing cleanly beneath Atlas axle tube (y = floorY + 76)
      addTube(
        [
          new THREE.Vector3(midEndX, underFloorY, zAxleLine),
          new THREE.Vector3(rearAxleX + 260, floorY + 12, zAxleLine),
          new THREE.Vector3(rearAxleX, floorY + 76, zAxleLine),
          new THREE.Vector3(rearAxleX - 200, floorY + 135, zAxleLine),
          new THREE.Vector3(postAxleX, floorY + 188, zAxleLine),
        ],
        pipeRadius,
        matStainlessPipe,
        34
      );
    } else {
      // High Over-Axle Swan-Neck Arch (peaking at floorY + 305 to clear Atlas tube @ +207 AND Watts upper rod WL1 @ +256)
      addTube(
        [
          new THREE.Vector3(midEndX, underFloorY, zAxleLine),
          new THREE.Vector3(rearAxleX + 320, floorY + 145, zAxleLine),
          new THREE.Vector3(rearAxleX + 120, floorY + 292, zAxleLine),
          new THREE.Vector3(rearAxleX, floorY + 305, zAxleLine),
          new THREE.Vector3(rearAxleX - 165, floorY + 298, zAxleLine),
          new THREE.Vector3(postAxleX, floorY + 205, zAxleLine),
        ],
        pipeRadius,
        matStainlessPipe,
        40
      );
    }
    addVBand(
      new THREE.Vector3(postAxleX, isUnderAxle ? floorY + 188 : floorY + 205, zAxleLine),
      pipeRadius
    );

    // C. Rear Boot / Valance Section (postAxleX = -1340 -> tailTipX = -1820)
    const entryY = isUnderAxle ? floorY + 188 : floorY + 205;
    const tailExitX = -1820;

    if (exhaustPlacement === 'transverse-rear' && exhaustMuffler !== 'straight-pipe') {
      // Transverse rear cross-flow silencer slung across rear valance (x = -1535)
      const transX = rearAxleX - 535; // -1535
      const transY = floorY + 205;
      if (!transverseCanBuilt.done) {
        transverseCanBuilt.done = true;
        addOvalCanister(new THREE.Vector3(transX, transY, 0), 460, 165, 114, true);
        addHangerBobbin(new THREE.Vector3(transX, transY, -185), 55);
        addHangerBobbin(new THREE.Vector3(transX, transY, 185), 55);
      }

      // Sweep pipe into transverse box end + S-bend tailpipe out rear valance
      addTube(
        [
          new THREE.Vector3(postAxleX, entryY, zAxleLine),
          new THREE.Vector3(transX + 95, transY, zAxleLine),
          new THREE.Vector3(transX, transY, zSign * 225),
        ],
        pipeRadius,
        matStainlessPipe,
        20
      );
      const exitPos = new THREE.Vector3(tailExitX, floorY + 188, zSign * 268);
      addTube(
        [
          new THREE.Vector3(transX - 55, transY, zSign * 225),
          new THREE.Vector3(transX - 145, floorY + 194, zSign * 265),
          exitPos,
        ],
        pipeRadius,
        matStainlessPipe,
        18
      );
      addTailTip(exitPos, pipeRadius + 5);
    } else {
      // Longitudinal rear silencer or straight tailpipe
      const boxCenterX = rearAxleX - 510; // -1510
      const boxY = floorY + 195;
      const boxZ = zSign * 242;
      const exitPos = new THREE.Vector3(tailExitX, floorY + 188, boxZ);

      addTube(
        [
          new THREE.Vector3(postAxleX, entryY, zAxleLine),
          new THREE.Vector3(boxCenterX + 140, boxY, boxZ),
          new THREE.Vector3(boxCenterX - 140, boxY, boxZ),
          exitPos,
        ],
        pipeRadius,
        matStainlessPipe,
        28
      );
      addHangerBobbin(new THREE.Vector3(boxCenterX + 125, boxY, boxZ), pipeRadius);
      addHangerBobbin(new THREE.Vector3(boxCenterX - 145, boxY, boxZ), pipeRadius);
      addTailTip(exitPos, pipeRadius + 5);

      if (
        (exhaustMuffler === 'resonator-plus-rear' || exhaustMuffler === 'rear-silencer-only') &&
        exhaustPlacement === 'boot-recess-lh'
      ) {
        addOvalCanister(new THREE.Vector3(boxCenterX, boxY, boxZ), 335, 168, 118, false);
      } else if (
        exhaustMuffler === 'resonator-plus-rear' &&
        exhaustPlacement === 'mid-floor-shifted'
      ) {
        // Compact secondary tail resonator at rear when primary silencer was shifted to mid-floor
        addBulletResonator(new THREE.Vector3(boxCenterX - 45, boxY, boxZ), 195, 48, pipeRadius);
      }
    }
  }

  // -------------------------------------------------------------------------
  // 4. Translucent Clearance Highlight Boxes for Known Tight / Tight-Travel Zones
  // -------------------------------------------------------------------------
  const addWarnBox = (cx: number, cy: number, cz: number, sx: number, sy: number, sz: number) => {
    const geo = trackGeo(new THREE.BoxGeometry(sx, sy, sz));
    const fill = new THREE.Mesh(geo, matTightAmber);
    fill.position.set(cx, cy, cz);
    const edges = new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(geo)), matAmberLine);
    edges.position.set(cx, cy, cz);
    group.add(fill, edges);
  };

  if (exhaustRoute === 'under-axle-lh') {
    addWarnBox(rearAxleX, floorY + 92, -235, 180, 96, 115);
  } else if ((exhaustRoute === 'over-axle-lh' || isDualRoute) && isWattsLinkage) {
    // Highlight Watts Upper Rod (WL1 at x=-1155, y=floorY+243) vs Over-Axle Arch
    addWarnBox(rearAxleX - 155, floorY + 275, -235, 130, 86, 105);
  }
  if (isDualRoute) {
    // Dual RH (+235) crosses near Panhard axle end / Watts lower rod
    addWarnBox(rearAxleX - 155, floorY + 215, 235, 140, 120, 110);
  }
}
