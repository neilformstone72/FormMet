import * as THREE from 'three';
import {
  EscortEnginePreset,
  EscortExhaustFlexJointType,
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

export interface EscortExhaustFlexJointInfo {
  id: EscortExhaustFlexJointType;
  label: string;
  shortLabel: string;
  spec: string;
  summary: string;
}

export const ESCORT_EXHAUST_FLEX_JOINT_OPTIONS: EscortExhaustFlexJointInfo[] = [
  {
    id: 'none',
    label: 'Rigid V-Band / Tri-Flange Only',
    shortLabel: 'V-Band Only',
    spec: '0° articulation · Standard clamped downpipe/collector join',
    summary:
      'Baseline rigid V-band (turbo) or 3-bolt collector flange (NA/V8) with no flexible coupling.',
  },
  {
    id: 'flexi-100mm',
    label: '4" (101.6 mm) Interlock Flexi',
    shortLabel: 'Flexi 4" (102 mm)',
    spec: 'T304 braid + inner interlock · ~92 mm OD (2.5") · bottom floorY-82 mm',
    summary:
      'Compact weld-in interlock flexi downstream of downpipe/collector; absorbs engine rock and thermal growth (post-turbo/NA only).',
  },
  {
    id: 'flexi-150mm',
    label: '6" (152.4 mm) Interlock Flexi',
    shortLabel: 'Flexi 6" (152 mm)',
    spec: 'T304 braid + inner interlock · ~92 mm OD (2.5") · bottom floorY-82 mm',
    summary:
      'Longer interlock flexi giving lower angular stiffness and better NVH isolation for road/trackday systems (post-turbo/NA only).',
  },
  {
    id: 'ball-and-socket',
    label: 'Spherical Ball & Socket (Spring-Bolt)',
    shortLabel: 'Ball & Socket',
    spec: '±3°–5° swivel · 98 mm bolt spread · 10 mm flanges · horizontal ears',
    summary:
      'Conical donut seat with twin M10 spring bolts; zero bellows to fatigue or unravel under anti-lag or gravel rally impacts.',
  },
];

let _cachedFlexBraidTex: THREE.CanvasTexture | null = null;
function getFlexBraidTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (_cachedFlexBraidTex) return _cachedFlexBraidTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx2d = canvas.getContext('2d');
  if (!ctx2d) return null;

  ctx2d.fillStyle = '#5f6873';
  ctx2d.fillRect(0, 0, size, size);
  const step = 16;
  // Crossed diagonal T304 stainless wire-braid strands
  for (let i = -size; i < size * 2; i += step) {
    ctx2d.strokeStyle = '#cbd5e1';
    ctx2d.lineWidth = 4.2;
    ctx2d.beginPath();
    ctx2d.moveTo(i, 0);
    ctx2d.lineTo(i + size, size);
    ctx2d.stroke();

    ctx2d.strokeStyle = '#334155';
    ctx2d.lineWidth = 1.4;
    ctx2d.beginPath();
    ctx2d.moveTo(i + 4, 0);
    ctx2d.lineTo(i + size + 4, size);
    ctx2d.stroke();
  }
  for (let i = -size; i < size * 2; i += step) {
    ctx2d.strokeStyle = '#e2e8f0';
    ctx2d.lineWidth = 3.8;
    ctx2d.beginPath();
    ctx2d.moveTo(i, size);
    ctx2d.lineTo(i + size, 0);
    ctx2d.stroke();

    ctx2d.strokeStyle = '#475569';
    ctx2d.lineWidth = 1.4;
    ctx2d.beginPath();
    ctx2d.moveTo(i + 3.5, size);
    ctx2d.lineTo(i + size + 3.5, 0);
    ctx2d.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 2.0);
  tex.colorSpace = THREE.SRGBColorSpace;
  _cachedFlexBraidTex = tex;
  return tex;
}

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
  exhaustFlexJoint?: EscortExhaustFlexJointType;
  isWattsLinkage: boolean;
  isSoftwareGl: boolean;
  /** Rear lower valance edge X datum (Mk2 = -1,930 mm, Mk1 = -1,853 mm). */
  rearTailX?: number;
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
    exhaustFlexJoint = 'none',
    isWattsLinkage,
    isSoftwareGl,
    rearTailX = rearAxleX - 930,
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
  const braidTex = getFlexBraidTexture();
  const matFlexBraid = trackMat(
    new THREE.MeshStandardMaterial({
      color: braidTex ? 0xffffff : 0x94a3b8,
      ...(braidTex ? { map: braidTex, bumpMap: braidTex, bumpScale: 1.6 } : {}),
      metalness: 0.76,
      roughness: 0.52,
    })
  );
  const matGraphiteSeat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.35,
      roughness: 0.78,
    })
  );
  const matSpringSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.88,
      roughness: 0.24,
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
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    return {
      mesh: addMesh(new THREE.TubeGeometry(curve, segs, radius, 16, false), mat),
      curve,
    };
  };

  // Exact C¹-smooth horizontal-to-horizontal mandrel S-bend (0° tangent error at both ends, zero overshoot)
  const addSmoothSBend = (
    start: THREE.Vector3,
    end: THREE.Vector3,
    radius: number,
    mat: THREE.Material,
    segs = 32,
    midDipY = 0
  ) => {
    const spanX = Math.max(80, Math.abs(start.x - end.x));
    const h = spanX * 0.46;
    const dirX = end.x >= start.x ? 1 : -1;
    if (Math.abs(midDipY) < 0.1) {
      const curve = new THREE.CubicBezierCurve3(
        start.clone(),
        new THREE.Vector3(start.x + dirX * h, start.y, start.z),
        new THREE.Vector3(end.x - dirX * h, end.y, end.z),
        end.clone()
      );
      return {
        mesh: addMesh(new THREE.TubeGeometry(curve, segs, radius, 16, false), mat),
        curve,
      };
    }
    // Sample Bezier with a smooth cosine dip at mid-span (used to clear central propshaft)
    const base = new THREE.CubicBezierCurve3(
      start.clone(),
      new THREE.Vector3(start.x + dirX * h, start.y, start.z),
      new THREE.Vector3(end.x - dirX * h, end.y, end.z),
      end.clone()
    );
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const p = base.getPoint(t);
      p.y += midDipY * Math.sin(Math.PI * t) ** 2;
      pts.push(p);
    }
    return addTube(pts, radius, mat, segs);
  };

  // Sample curve parameter t closest to a target world X coordinate
  const findTAtX = (curve: THREE.CatmullRomCurve3, targetX: number, samples = 240): number => {
    let bestT = 0;
    let bestErr = Infinity;
    const p = new THREE.Vector3();
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      curve.getPoint(t, p);
      const err = Math.abs(p.x - targetX);
      if (err < bestErr) {
        bestErr = err;
        bestT = t;
      }
    }
    return bestT;
  };

  // Stainless V-Band Clamp Collar along X or oriented tangent
  const addVBand = (pos: THREE.Vector3, radius: number, dir?: THREE.Vector3) => {
    const band = addMesh(
      new THREE.CylinderGeometry(radius + 6.5, radius + 6.5, 22, 16),
      matBilletSilver
    );
    band.position.copy(pos);
    const nDir = dir ? dir.clone().normalize() : new THREE.Vector3(1, 0, 0);
    if (dir) {
      band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nDir);
    } else {
      band.rotation.z = Math.PI * 0.5;
    }
    const upOrtho = new THREE.Vector3(0, 1, 0).addScaledVector(nDir, -nDir.y);
    if (upOrtho.lengthSq() < 1e-4) upOrtho.set(0, 0, 1);
    upOrtho.normalize();
    const clampNut = addMesh(new THREE.BoxGeometry(10, 12, 14), matChrome);
    clampNut.position.copy(pos).addScaledVector(upOrtho, radius + 8);
    clampNut.quaternion.copy(band.quaternion);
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

  // Interlock Braided T304 Stainless Flex Coupling (2.5" ID -> ~92 mm OD, 4"/101.6 mm or 6"/152.4 mm OAL)
  const addInterlockFlexi = (center: THREE.Vector3, pipeR: number, lengthMm: number) => {
    const flexR = pipeR + 14.25; // Matches published 92 mm OD (3.622") on 2.5" (63.5 mm) tubing
    const capLen = 14;
    const braidLen = Math.max(48, lengthMm - capLen * 2);

    const flexGrp = new THREE.Group();
    flexGrp.name = 'escort-exhaust-flexi-joint';
    flexGrp.position.copy(center);

    // Inner braided sleeve over 2-ply bellows & interlock liner
    const sleeve = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(flexR, flexR, braidLen, 24)),
      matFlexBraid
    );
    sleeve.rotation.z = Math.PI * 0.5;
    sleeve.castShadow = !isSoftwareGl;
    sleeve.receiveShadow = !isSoftwareGl;
    flexGrp.add(sleeve);

    // Subtle circumferential bellows crimp shadow rings inside braid ends
    for (const s of [-1, 1] as const) {
      const cap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(flexR + 1.2, pipeR + 1.5, capLen, 20)),
        matBilletSilver
      );
      cap.rotation.z = s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      cap.position.x = s * (braidLen * 0.5 + capLen * 0.5 - 1);
      cap.castShadow = !isSoftwareGl;
      flexGrp.add(cap);

      const crimp = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(flexR + 1.5, 2.2, 8, 22)),
        matChrome
      );
      crimp.rotation.y = Math.PI * 0.5;
      crimp.position.x = s * (braidLen * 0.5 - 1);
      flexGrp.add(crimp);
    }

    // Center braided reinforcement texture ribs
    const ribCount = lengthMm >= 140 ? 4 : 2;
    for (let i = 0; i < ribCount; i++) {
      const u = (i / (ribCount - 1) - 0.5) * 0.72;
      const rib = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(flexR + 0.4, 0.9, 6, 20)),
        matHeatTint
      );
      rib.rotation.y = Math.PI * 0.5;
      rib.position.x = u * braidLen;
      flexGrp.add(rib);
    }

    group.add(flexGrp);
  };

  // Spherical Ball-and-Socket Exhaust Joint (horizontal 2-bolt spread = 98 mm, 10 mm flanges, M10 spring bolts)
  const addBallAndSocketJoint = (center: THREE.Vector3, pipeR: number) => {
    const boltSpreadHalf = Math.max(49, pipeR + 18); // 98 mm C-to-C for 2.5" (within 89-105 mm spec)
    const earR = 12.5;
    const flangeH = Math.max(pipeR * 2 + 12, 74); // Keeps vertical profile tighter than 92 mm flexi
    const plateThick = 10; // ~3/8" laser-cut stainless flange
    const plateGap = 15; // Space for spherical ball/donut ring

    const makeTwoBoltShape = () => {
      const s = new THREE.Shape();
      const hw = boltSpreadHalf + earR;
      const hh = flangeH * 0.5;
      s.moveTo(-hw + earR, -earR);
      s.quadraticCurveTo(-hw, -earR, -hw, 0);
      s.quadraticCurveTo(-hw, earR, -hw + earR, earR);
      s.quadraticCurveTo(-pipeR * 0.75, hh, 0, hh);
      s.quadraticCurveTo(pipeR * 0.75, hh, hw - earR, earR);
      s.quadraticCurveTo(hw, earR, hw, 0);
      s.quadraticCurveTo(hw, -earR, hw - earR, -earR);
      s.quadraticCurveTo(pipeR * 0.75, -hh, 0, -hh);
      s.quadraticCurveTo(-pipeR * 0.75, -hh, -hw + earR, -earR);
      s.closePath();
      return s;
    };

    const jointGrp = new THREE.Group();
    jointGrp.name = 'escort-exhaust-ball-socket-joint';
    jointGrp.position.copy(center);

    const flangeGeo = trackGeo(
      new THREE.ExtrudeGeometry(makeTwoBoltShape(), {
        depth: plateThick,
        bevelEnabled: true,
        bevelThickness: 1.0,
        bevelSize: 0.8,
        bevelSegments: 2,
      })
    );
    flangeGeo.translate(0, 0, -plateThick * 0.5);
    flangeGeo.rotateY(Math.PI * 0.5);

    const fwdFlange = new THREE.Mesh(flangeGeo, matBracketSteel);
    fwdFlange.position.x = plateGap * 0.5 + plateThick * 0.5;
    fwdFlange.castShadow = !isSoftwareGl;
    const rearFlange = new THREE.Mesh(flangeGeo, matBilletSilver);
    rearFlange.position.x = -(plateGap * 0.5 + plateThick * 0.5);
    rearFlange.castShadow = !isSoftwareGl;
    jointGrp.add(fwdFlange, rearFlange);

    // Flared concave socket cup & central spherical graphite-mesh donut ring
    const socketCup = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(pipeR + 9, pipeR + 2, 13, 20)),
      matHeatTint
    );
    socketCup.rotation.z = Math.PI * 0.5;
    socketCup.position.x = -plateGap * 0.5;
    const ballRing = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(pipeR + 6.5, 20, 12, 0, Math.PI * 2, Math.PI * 0.25, Math.PI * 0.5)),
      matGraphiteSeat
    );
    ballRing.rotation.z = Math.PI * 0.5;
    jointGrp.add(socketCup, ballRing);

    // Twin horizontal M10 spring-loaded compression bolts (±Z)
    for (const zSign of [-1, 1] as const) {
      const bz = zSign * boltSpreadHalf;
      const shaft = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.8, 4.8, 76, 10)),
        matChrome
      );
      shaft.rotation.z = Math.PI * 0.5;
      shaft.position.set(-4, 0, bz);
      jointGrp.add(shaft);

      const hexHead = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 7, 6)),
        matChrome
      );
      hexHead.rotation.z = Math.PI * 0.5;
      hexHead.position.set(plateGap * 0.5 + plateThick + 22, 0, bz);
      jointGrp.add(hexHead);

      const nut = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(8.5, 8.5, 7, 6)),
        matChrome
      );
      nut.rotation.z = Math.PI * 0.5;
      nut.position.set(-(plateGap * 0.5 + plateThick + 4), 0, bz);
      jointGrp.add(nut);

      // Coiled compression spring on the forward flange face
      const springStartX = plateGap * 0.5 + plateThick + 2;
      for (let c = 0; c < 4; c++) {
        const coil = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(7.2, 1.8, 6, 14)),
          matSpringSteel
        );
        coil.rotation.y = Math.PI * 0.5;
        coil.position.set(springStartX + c * 4.5, 0, bz);
        jointGrp.add(coil);
      }
    }

    group.add(jointGrp);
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
  const addTailTip = (exitPos: THREE.Vector3, tipR: number, rotY = 0, name = 'escort-exhaust-tail-tip') => {
    const tipGrp = new THREE.Group();
    tipGrp.name = name;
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
    enginePreset === 'ford-duratec-20-t9' ||
    enginePreset === 'ford-duratec-nc6' ||
    enginePreset === 'ford-millington-qbe60g' ||
    enginePreset === 'rover-k19-vhpd-t9' ||
    enginePreset === 'vag-18t-t5'
  ) {
    pipeRadius = 31.75; // 63.5 mm (2.5") competition rally/track system
  }
  if (
    enginePreset === 'ford-yb-t5' ||
    enginePreset === 'ford-ecoboost-23-i4' ||
    enginePreset === 'vag-20t-ea888-t5'
  ) {
    pipeRadius = 34; // 68 mm (~2.75") turbo
  }
  if (enginePreset === 'gm-ls-60-t5') pipeRadius = isDualRoute ? 31.75 : 36; // Twin 2.5" or Single 3.0"

  // Track primary feed point(s) entering the underfloor system around x = 440..500
  const floorFeedPoints: Array<{ zChannel: number; feedX: number }> = [];

  const turboJoinX = firewallX - 185; // 860 mm: matches horizontal tangent exit of all turbo downpipes
  const naLandX = 785; // Smooth sweeping landing X (~130–145 mm CLR, >= 2.0× OD) before flat floor run
  const flexLenMm =
    exhaustFlexJoint === 'flexi-100mm'
      ? 101.6
      : exhaustFlexJoint === 'flexi-150mm'
        ? 152.4
        : 0;
  const isBraidedFlexi = flexLenMm > 0;
  const isBallSocket = exhaustFlexJoint === 'ball-and-socket';
  const crossFeedX = isBraidedFlexi ? 340 : 460; // Extra X span clears mid-floor resonator at x=250 & keeps sweep gentle

  if (enginePreset === 'none') {
    const startX = firewallX - 165; // 880
    if (isBallSocket) {
      addBallAndSocketJoint(new THREE.Vector3(startX, underFloorY, zFloorLH), pipeRadius);
    } else {
      addVBand(new THREE.Vector3(startX, underFloorY, zFloorLH), pipeRadius);
    }
    if (isBraidedFlexi) {
      addInterlockFlexi(
        new THREE.Vector3(startX - flexLenMm * 0.5 - 14, underFloorY, zFloorLH),
        pipeRadius,
        flexLenMm
      );
    }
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
      if (isBallSocket) {
        addBallAndSocketJoint(new THREE.Vector3(startX, underFloorY, zFloorRH), pipeRadius);
      } else {
        addVBand(new THREE.Vector3(startX, underFloorY, zFloorRH), pipeRadius);
      }
      if (isBraidedFlexi) {
        addInterlockFlexi(
          new THREE.Vector3(startX - flexLenMm * 0.5 - 14, underFloorY, zFloorRH),
          pipeRadius,
          flexLenMm
        );
      }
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
    // YB 2.75"/3" or 1.0L EcoBoost 2.25" LH (-Z) turbo downpipe arrives horizontally at (turboJoinX, underFloorY, -225)
    const turboJoin = new THREE.Vector3(turboJoinX, underFloorY, zFloorLH);
    if (isBallSocket) {
      addBallAndSocketJoint(turboJoin, pipeRadius);
    } else {
      addVBand(turboJoin, pipeRadius);
    }
    if (isBraidedFlexi) {
      addInterlockFlexi(
        new THREE.Vector3(turboJoinX - flexLenMm * 0.5 - 14, underFloorY, zFloorLH),
        pipeRadius,
        flexLenMm
      );
    }
    addTube(
      [
        turboJoin,
        new THREE.Vector3(660, underFloorY, zFloorLH),
        new THREE.Vector3(460, underFloorY, zFloorLH),
      ],
      pipeRadius,
      matHeatTint,
      24
    );
    floorFeedPoints.push({ zChannel: zFloorLH, feedX: 460 });
    if (isDualRoute) {
      const branchX = isBraidedFlexi
        ? exhaustFlexJoint === 'flexi-150mm'
          ? 670
          : 720
        : 760;
      // Smooth sweeping Y-branch behind flexi/gearbox mount to feed twin rear runs
      addSmoothSBend(
        new THREE.Vector3(branchX, underFloorY, zFloorLH),
        new THREE.Vector3(420, underFloorY, zFloorRH),
        pipeRadius * 0.82,
        matStainlessPipe,
        28,
        -16
      );
      addVBand(new THREE.Vector3(branchX, underFloorY, zFloorLH), pipeRadius);
      floorFeedPoints.push({ zChannel: zFloorRH, feedX: 420 });
    }
  } else if (
    enginePreset === 'ford-ecoboost-23-i4' ||
    enginePreset === 'vag-18t-t5' ||
    enginePreset === 'vag-20t-ea888-t5'
  ) {
    // RH (+Z) turbo downpipe arrives horizontally at (turboJoinX, underFloorY, +225)
    const turboJoinRh = new THREE.Vector3(turboJoinX, underFloorY, zFloorRH);
    if (isBallSocket) {
      addBallAndSocketJoint(turboJoinRh, pipeRadius);
    } else {
      addVBand(turboJoinRh, pipeRadius);
    }
    if (isBraidedFlexi) {
      addInterlockFlexi(
        new THREE.Vector3(turboJoinX - flexLenMm * 0.5 - 14, underFloorY, zFloorRH),
        pipeRadius,
        flexLenMm
      );
    }
    if (isDualRoute) {
      addTube(
        [
          turboJoinRh,
          new THREE.Vector3(660, underFloorY, zFloorRH),
          new THREE.Vector3(460, underFloorY, zFloorRH),
        ],
        pipeRadius,
        matHeatTint,
        24
      );
      const branchX = isBraidedFlexi
        ? exhaustFlexJoint === 'flexi-150mm'
          ? 670
          : 720
        : 760;
      addSmoothSBend(
        new THREE.Vector3(branchX, underFloorY, zFloorRH),
        new THREE.Vector3(420, underFloorY, zFloorLH),
        pipeRadius * 0.82,
        matStainlessPipe,
        28,
        -16
      );
      addVBand(new THREE.Vector3(branchX, underFloorY, zFloorRH), pipeRadius);
      floorFeedPoints.push({ zChannel: zFloorLH, feedX: 420 });
      floorFeedPoints.push({ zChannel: zFloorRH, feedX: 460 });
    } else {
      const crossStartX = isBraidedFlexi ? turboJoinX - flexLenMm - 28 : turboJoinX;
      if (isBraidedFlexi) {
        addTube(
          [turboJoinRh, new THREE.Vector3(crossStartX, underFloorY, zFloorRH)],
          pipeRadius,
          matHeatTint,
          12
        );
      }
      // Smooth wide-radius crossover under central propshaft tunnel into LH channel
      addSmoothSBend(
        new THREE.Vector3(crossStartX, underFloorY, zFloorRH),
        new THREE.Vector3(crossFeedX, underFloorY, zFloorLH),
        pipeRadius,
        matHeatTint,
        36,
        -16
      );
      addVBand(new THREE.Vector3(crossFeedX, underFloorY, zFloorLH), pipeRadius);
      floorFeedPoints.push({ zChannel: zFloorLH, feedX: crossFeedX });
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
    if (isBallSocket) {
      addBallAndSocketJoint(pFlange, pipeRadius);
    } else {
      addTriFlange(pFlange, pipeRadius);
    }
    // Smooth horizontal-to-horizontal mandrel S-bend from collector into flat RH underfloor channel
    addSmoothSBend(
      pFlange,
      new THREE.Vector3(naLandX, underFloorY, zFloorRH),
      pipeRadius,
      matHeatTint,
      32
    );
    if (isBraidedFlexi) {
      addInterlockFlexi(
        new THREE.Vector3(naLandX - flexLenMm * 0.5 - 14, underFloorY, zFloorRH),
        pipeRadius,
        flexLenMm
      );
    }
    if (isDualRoute) {
      addTube(
        [
          new THREE.Vector3(naLandX, underFloorY, zFloorRH),
          new THREE.Vector3(620, underFloorY, zFloorRH),
          new THREE.Vector3(460, underFloorY, zFloorRH),
        ],
        pipeRadius,
        matHeatTint,
        20
      );
      const branchX = isBraidedFlexi ? naLandX - flexLenMm - 28 : naLandX;
      addSmoothSBend(
        new THREE.Vector3(branchX, underFloorY, zFloorRH),
        new THREE.Vector3(isBraidedFlexi ? 340 : 440, underFloorY, zFloorLH),
        pipeRadius * 0.85,
        matStainlessPipe,
        28,
        -16
      );
      floorFeedPoints.push({ zChannel: zFloorLH, feedX: isBraidedFlexi ? 340 : 440 });
      floorFeedPoints.push({ zChannel: zFloorRH, feedX: 460 });
    } else {
      const crossStartX = isBraidedFlexi ? naLandX - flexLenMm - 28 : naLandX;
      if (isBraidedFlexi) {
        addTube(
          [
            new THREE.Vector3(naLandX, underFloorY, zFloorRH),
            new THREE.Vector3(crossStartX, underFloorY, zFloorRH),
          ],
          pipeRadius,
          matHeatTint,
          12
        );
      }
      const targetFeedX = isBraidedFlexi ? 340 : 455;
      // Smooth wide-radius crossover under central propshaft tunnel into LH channel
      addSmoothSBend(
        new THREE.Vector3(crossStartX, underFloorY, zFloorRH),
        new THREE.Vector3(targetFeedX, underFloorY, zFloorLH),
        pipeRadius,
        matHeatTint,
        32,
        -16
      );
      addVBand(new THREE.Vector3(targetFeedX, underFloorY, zFloorLH), pipeRadius);
      floorFeedPoints.push({ zChannel: zFloorLH, feedX: targetFeedX });
    }
  } else if (enginePreset === 'gm-ls-60-t5') {
    // Twin LS V8 collectors at (rearBlockX+55 = 1120, crankY-68 = floorY+117, ±342), rear flange x = 1055
    const lsFlangeX = frontAxleX - 335 + 55 - 65; // 1055
    const lsFlangeY = crankY - 68;
    const bankRadius = 31.75; // 2.5" per bank
    const pFlangeL = new THREE.Vector3(lsFlangeX, lsFlangeY, -342);
    const pFlangeR = new THREE.Vector3(lsFlangeX, lsFlangeY, 342);
    if (isBallSocket) {
      addBallAndSocketJoint(pFlangeL, bankRadius);
      addBallAndSocketJoint(pFlangeR, bankRadius);
    } else {
      addTriFlange(pFlangeL, bankRadius);
      addTriFlange(pFlangeR, bankRadius);
    }

    addSmoothSBend(
      pFlangeL,
      new THREE.Vector3(naLandX, underFloorY, zFloorLH),
      bankRadius,
      matHeatTint,
      32
    );
    addSmoothSBend(
      pFlangeR,
      new THREE.Vector3(naLandX, underFloorY, zFloorRH),
      bankRadius,
      matHeatTint,
      32
    );

    if (isBraidedFlexi) {
      const lsFlexX = naLandX - flexLenMm * 0.5 - 14;
      addInterlockFlexi(new THREE.Vector3(lsFlexX, underFloorY, zFloorLH), bankRadius, flexLenMm);
      addInterlockFlexi(new THREE.Vector3(lsFlexX, underFloorY, zFloorRH), bankRadius, flexLenMm);
    }

    if (isDualRoute) {
      addTube(
        [
          new THREE.Vector3(naLandX, underFloorY, zFloorLH),
          new THREE.Vector3(620, underFloorY, zFloorLH),
          new THREE.Vector3(460, underFloorY, zFloorLH),
        ],
        bankRadius,
        matHeatTint,
        20
      );
      addTube(
        [
          new THREE.Vector3(naLandX, underFloorY, zFloorRH),
          new THREE.Vector3(620, underFloorY, zFloorRH),
          new THREE.Vector3(460, underFloorY, zFloorRH),
        ],
        bankRadius,
        matHeatTint,
        20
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
      // Smooth wide-radius merge behind T5 crossmember into 2-into-1 Y-pipe @ x=450 (or 380 w/ flexi), z=-225
      const yMerge = new THREE.Vector3(isBraidedFlexi ? 380 : 450, underFloorY, zFloorLH);
      const crossStartX = isBraidedFlexi ? naLandX - flexLenMm - 28 : naLandX;
      addTube(
        [
          new THREE.Vector3(naLandX, underFloorY, zFloorLH),
          new THREE.Vector3(620, underFloorY, zFloorLH),
          yMerge,
        ],
        bankRadius,
        matHeatTint,
        20
      );
      if (isBraidedFlexi) {
        addTube(
          [
            new THREE.Vector3(naLandX, underFloorY, zFloorRH),
            new THREE.Vector3(crossStartX, underFloorY, zFloorRH),
          ],
          bankRadius,
          matHeatTint,
          12
        );
      }
      addSmoothSBend(
        new THREE.Vector3(crossStartX, underFloorY, zFloorRH),
        yMerge,
        bankRadius,
        matHeatTint,
        32,
        -16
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
            enginePreset === 'ford-duratec-20-t9' ||
            enginePreset === 'ford-duratec-nc6' ||
            enginePreset === 'rover-k18-t9' ||
            enginePreset === 'rover-k19-vhpd-t9'
          ? 10
          : 0;
    const cZ = enginePreset === 'ford-xflow-rocket' ? -195 : -205;
    const flangeX = rearBlockX + startOffset - 45 - 65;
    const pFlange = new THREE.Vector3(flangeX, crankY - 52, cZ);
    if (isBallSocket) {
      addBallAndSocketJoint(pFlange, pipeRadius);
    } else {
      addTriFlange(pFlange, pipeRadius);
    }

    // Smooth horizontal-to-horizontal mandrel S-bend into flat LH underfloor channel
    addSmoothSBend(
      pFlange,
      new THREE.Vector3(naLandX, underFloorY, zFloorLH),
      pipeRadius,
      matHeatTint,
      32
    );
    if (isBraidedFlexi) {
      addInterlockFlexi(
        new THREE.Vector3(naLandX - flexLenMm * 0.5 - 14, underFloorY, zFloorLH),
        pipeRadius,
        flexLenMm
      );
    }
    addTube(
      [
        new THREE.Vector3(naLandX, underFloorY, zFloorLH),
        new THREE.Vector3(620, underFloorY, zFloorLH),
        new THREE.Vector3(460, underFloorY, zFloorLH),
      ],
      pipeRadius,
      matHeatTint,
      20
    );
    addVBand(new THREE.Vector3(460, underFloorY, zFloorLH), pipeRadius);
    floorFeedPoints.push({ zChannel: zFloorLH, feedX: 460 });

    if (isDualRoute) {
      const branchX = isBraidedFlexi ? naLandX - flexLenMm - 28 : naLandX;
      const targetFeedX = isBraidedFlexi ? 340 : 430;
      addSmoothSBend(
        new THREE.Vector3(branchX, underFloorY, zFloorLH),
        new THREE.Vector3(targetFeedX, underFloorY, zFloorRH),
        pipeRadius * 0.85,
        matStainlessPipe,
        28,
        -16
      );
      floorFeedPoints.push({ zChannel: zFloorRH, feedX: targetFeedX });
    }
  }

  // -------------------------------------------------------------------------
  // 2. Dimpled Alloy Floor & Tank Heatshields
  // -------------------------------------------------------------------------
  // Mk1/Mk2 cabin floorpan underside = floorY + 29 mm; standoff shields sit at floorY + 18 mm
  // (top face floorY + 20 mm = 9 mm air gap, bottom face floorY + 16 mm -> clears all pipes,
  // 92–100.5 mm OD interlock flexis, oval resonators, and bullet resonators with zero overlap).
  const underFloorShieldY = floorY + 18;
  for (const feed of floorFeedPoints) {
    const midShield = addMesh(
      new THREE.BoxGeometry(580, 4, 155),
      matHeatShield
    );
    midShield.position.set(120, underFloorShieldY, feed.zChannel);

    const fwdShield = addMesh(
      new THREE.BoxGeometry(330, 4, 165),
      matHeatShield
    );
    fwdShield.position.set(625, underFloorShieldY, feed.zChannel);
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
      addTailTip(sideExitTip, pipeRadius + 3, zSign * 0.65, `escort-exhaust-tail-tip-${idx}`);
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
    // Single continuous C¹-smooth mandrel-bent spline from underfloor feed -> axle crossing -> rear valance exit
    // (eliminates sharp angle discontinuities at x=-480 mm and postAxleX=-1340 mm).
    const zAxleLine = zSign * 235;
    const isUnderAxle = exhaustRoute === 'under-axle-lh';
    const midEndX = -480;
    const postAxleX = rearAxleX - 340; // -1340

    const entryY = isUnderAxle ? floorY + 188 : floorY + 205;
    const tailExitX = rearTailX + 10; // Lip at rearTailX - 37 mm proud past lower valance
    const exitY = floorY + 120;
    const boxCenterX = rearAxleX - 510; // -1510
    const boxY = floorY + 195;
    const boxZ = zSign * 242;

    const midPts: THREE.Vector3[] = [
      new THREE.Vector3(feedX, underFloorY, zChannel),
      new THREE.Vector3(180, underFloorY, zChannel),
      new THREE.Vector3(-120, underFloorY, zChannel),
      new THREE.Vector3(-340, underFloorY, zChannel),
      new THREE.Vector3(midEndX, isUnderAxle ? underFloorY : underFloorY + 4, zAxleLine),
    ];

    // Smooth lead-in transition bend from horizontal floorpan run into the axle crossing
    const axlePts: THREE.Vector3[] = isUnderAxle
      ? [
          new THREE.Vector3(rearAxleX + 410, floorY - 22, zAxleLine),
          new THREE.Vector3(rearAxleX + 260, floorY + 12, zAxleLine),
          new THREE.Vector3(rearAxleX, floorY + 76, zAxleLine),
          new THREE.Vector3(rearAxleX - 200, floorY + 135, zAxleLine),
          new THREE.Vector3(postAxleX, entryY, zAxleLine),
        ]
      : [
          new THREE.Vector3(rearAxleX + 410, floorY + 24, zAxleLine),
          new THREE.Vector3(rearAxleX + 310, floorY + 148, zAxleLine),
          new THREE.Vector3(rearAxleX + 125, floorY + 290, zAxleLine),
          new THREE.Vector3(rearAxleX, floorY + 305, zAxleLine),
          new THREE.Vector3(rearAxleX - 165, floorY + 296, zAxleLine),
          new THREE.Vector3(postAxleX, entryY, zAxleLine),
        ];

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

      const inletPts: THREE.Vector3[] = [
        ...midPts,
        ...axlePts,
        new THREE.Vector3(transX + 95, transY, zAxleLine),
        new THREE.Vector3(transX, transY, zSign * 225),
      ];
      const { mesh: mainMesh, curve: mainCurve } = addTube(inletPts, pipeRadius, matStainlessPipe, 88);
      mainMesh.name = `escort-exhaust-main-tube-${idx}`;
      const tMid = findTAtX(mainCurve, midEndX);
      addVBand(mainCurve.getPoint(tMid), pipeRadius, mainCurve.getTangent(tMid));
      const tPost = findTAtX(mainCurve, postAxleX);
      addVBand(mainCurve.getPoint(tPost), pipeRadius, mainCurve.getTangent(tPost));

      // Outlet S-bend tailpipe clearing cleanly beneath rear valance
      const exitPos = new THREE.Vector3(tailExitX, exitY, zSign * 268);
      addTube(
        [
          new THREE.Vector3(transX - 55, transY, zSign * 225),
          new THREE.Vector3(transX - 145, floorY + 170, zSign * 255),
          new THREE.Vector3(tailExitX + 90, exitY + 8, zSign * 268),
          exitPos,
        ],
        pipeRadius,
        matStainlessPipe,
        24
      );
      addTailTip(exitPos, pipeRadius + 5, 0, `escort-exhaust-tail-tip-${idx}`);
    } else {
      // Single continuous smooth spline all the way from feedX over/under the axle to rear valance exit
      const exitPos = new THREE.Vector3(tailExitX, exitY, boxZ);
      const fullPts: THREE.Vector3[] = [
        ...midPts,
        ...axlePts,
        new THREE.Vector3(boxCenterX + 115, boxY, boxZ),
        new THREE.Vector3(boxCenterX - 140, boxY, boxZ),
        new THREE.Vector3(tailExitX + 90, exitY + 8, boxZ),
        exitPos,
      ];
      const { mesh: mainMesh, curve: mainCurve } = addTube(fullPts, pipeRadius, matStainlessPipe, 96);
      mainMesh.name = `escort-exhaust-main-tube-${idx}`;

      // Tangent-aligned V-band collars seated flush on the continuous mandrel tube
      const tMid = findTAtX(mainCurve, midEndX);
      addVBand(mainCurve.getPoint(tMid), pipeRadius, mainCurve.getTangent(tMid));
      const tPost = findTAtX(mainCurve, postAxleX);
      addVBand(mainCurve.getPoint(tPost), pipeRadius, mainCurve.getTangent(tPost));

      addHangerBobbin(new THREE.Vector3(boxCenterX + 125, boxY, boxZ), pipeRadius);
      addHangerBobbin(new THREE.Vector3(boxCenterX - 145, boxY, boxZ), pipeRadius);
      addTailTip(exitPos, pipeRadius + 5, 0, `escort-exhaust-tail-tip-${idx}`);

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
