import * as THREE from 'three';
import { CockpitErgoReport, Point3 } from './cockpitErgoMath';

export interface BuildCockpitErgo3DParams {
  report: CockpitErgoReport;
  wheelDiaMm: number;
  rideHeightMm: number;
  isSoftwareGl: boolean;
  toSceneVec: (p: { x: number; y: number; z: number }, scaleToMm: number, liftY?: number) => THREE.Vector3;
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
}

const UP_VEC = new THREE.Vector3(0, 1, 0);

function statusHexColor(marginMm: number | null, passThreshold = 50, warnThreshold = 20): number {
  if (marginMm === null) return 0x38bdf8;
  if (marginMm >= passThreshold) return 0x10b981; // Emerald clear
  if (marginMm >= warnThreshold) return 0xf59e0b; // Amber tight / padding required
  return 0xef4444; // Red clash
}

export function buildCockpitErgo3D({
  report,
  wheelDiaMm,
  rideHeightMm,
  isSoftwareGl,
  toSceneVec,
  disposableGeos,
  disposableMats,
}: BuildCockpitErgo3DParams): THREE.Group {
  const group = new THREE.Group();
  group.name = 'CockpitErgonomicMannequin';

  const { pose } = report;
  const toWorld = (p: Point3) => toSceneVec(p, 1, rideHeightMm);

  // Calibrated materials
  const matBodyEnvelope = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.15,
    roughness: 0.55,
    transparent: true,
    opacity: 0.42,
  });

  const matJointAccent = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    metalness: 0.2,
    roughness: 0.4,
    transparent: true,
    opacity: 0.62,
  });

  const helmetGapMin =
    report.broomstickMarginMm !== null
      ? Math.min(report.broomstickMarginMm, report.helmetTubeGapMm)
      : report.helmetTubeGapMm;
  const headStatusColor = statusHexColor(helmetGapMin, 50, 20);
  const broomStatusColor = statusHexColor(report.broomstickMarginMm, 50, 0);

  const matHelmetShell = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.25,
    roughness: 0.22,
    transparent: true,
    opacity: 0.9,
  });

  const matVisor = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.75,
    roughness: 0.15,
  });

  const matHeadSafetyBubble = new THREE.MeshBasicMaterial({
    color: headStatusColor,
    wireframe: true,
    transparent: true,
    opacity: 0.26,
  });

  const matHeadHalo = new THREE.MeshStandardMaterial({
    color: headStatusColor,
    emissive: headStatusColor,
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });

  const matBroomstick = new THREE.MeshStandardMaterial({
    color: broomStatusColor,
    emissive: broomStatusColor,
    emissiveIntensity: 0.25,
    metalness: 0.3,
    roughness: 0.3,
  });

  const matSteeringWheel = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.35,
    roughness: 0.65,
  });

  const matSteeringHub = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.8,
    roughness: 0.28,
  });

  const matPedalPlane = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.65,
    roughness: 0.4,
    transparent: true,
    opacity: 0.45,
  });

  disposableMats.push(
    matBodyEnvelope,
    matJointAccent,
    matHelmetShell,
    matVisor,
    matHeadSafetyBubble,
    matHeadHalo,
    matBroomstick,
    matSteeringWheel,
    matSteeringHub,
    matPedalPlane
  );

  const addLimbSegment = (
    a: Point3,
    b: Point3,
    radiusBottom: number,
    radiusTop: number,
    mat: THREE.Material,
    capSpheres = true
  ) => {
    const va = toWorld(a);
    const vb = toWorld(b);
    const dir = new THREE.Vector3().subVectors(vb, va);
    const len = dir.length();
    if (len < 1) return;

    const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, len, 14, 1);
    disposableGeos.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.addVectors(va, vb).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(UP_VEC, dir.clone().normalize());
    mesh.castShadow = !isSoftwareGl;
    group.add(mesh);

    if (capSpheres) {
      const capBGeo = new THREE.SphereGeometry(radiusBottom, 12, 10);
      disposableGeos.push(capBGeo);
      const capB = new THREE.Mesh(capBGeo, mat);
      capB.position.copy(va);
      group.add(capB);

      const capTGeo = new THREE.SphereGeometry(radiusTop, 12, 10);
      disposableGeos.push(capTGeo);
      const capT = new THREE.Mesh(capTGeo, mat);
      capT.position.copy(vb);
      group.add(capT);
    }
  };

  // 1. Pelvis, Spine/Torso & Bi-Deltoid Shoulder Envelope
  addLimbSegment(pose.hipOutboard, pose.hipInboard, 62, 62, matBodyEnvelope, true);
  addLimbSegment(pose.hPoint, pose.shoulderCenter, 92, 110, matBodyEnvelope, true);
  addLimbSegment(pose.shoulderOutboard, pose.shoulderInboard, 68, 68, matBodyEnvelope, true);
  addLimbSegment(pose.shoulderCenter, pose.helmetCenter, 46, 42, matJointAccent, false);

  // 2. Helmet Shell + Visor + 50 mm FIA/MSUK Safety Bubble
  const helmetPos = toWorld(pose.helmetCenter);
  const helmetGeo = new THREE.SphereGeometry(pose.helmetRadiusMm, 24, 18);
  const visorGeo = new THREE.CylinderGeometry(
    pose.helmetRadiusMm * 1.02,
    pose.helmetRadiusMm * 1.02,
    pose.helmetRadiusMm * 0.44,
    20,
    1,
    true,
    -Math.PI * 0.34,
    Math.PI * 0.68
  );
  // Orient cylinder arc around scene +X (forward): default cylinder angle 0 faces +Z, rotateY(+PI/2) faces +X
  visorGeo.rotateY(Math.PI * 0.5);

  const safetyBubbleGeo = new THREE.SphereGeometry(pose.helmetRadiusMm + 50, 18, 12);
  const haloGeo = new THREE.TorusGeometry(pose.helmetRadiusMm + 50, 4.5, 10, 40);
  haloGeo.rotateX(Math.PI * 0.5);

  disposableGeos.push(helmetGeo, visorGeo, safetyBubbleGeo, haloGeo);

  const helmetMesh = new THREE.Mesh(helmetGeo, matHelmetShell);
  helmetMesh.position.copy(helmetPos);
  helmetMesh.castShadow = !isSoftwareGl;

  const visorMesh = new THREE.Mesh(visorGeo, matVisor);
  visorMesh.position.copy(helmetPos);

  const bubbleMesh = new THREE.Mesh(safetyBubbleGeo, matHeadSafetyBubble);
  bubbleMesh.position.copy(helmetPos);

  const haloMesh = new THREE.Mesh(haloGeo, matHeadHalo);
  haloMesh.position.set(helmetPos.x, helmetPos.y + pose.helmetRadiusMm * 0.35, helmetPos.z);

  group.add(helmetMesh, visorMesh, bubbleMesh, haloMesh);

  // 3. Arms (Shoulder -> Elbow -> 9-and-3 Wheel Grips) & Legs (Hip -> Knee -> Foot)
  addLimbSegment(pose.shoulderOutboard, pose.elbowOutboard, 40, 35, matJointAccent, true);
  addLimbSegment(pose.elbowOutboard, pose.wheelGripOutboard, 34, 28, matJointAccent, true);
  addLimbSegment(pose.shoulderInboard, pose.elbowInboard, 40, 35, matJointAccent, true);
  addLimbSegment(pose.elbowInboard, pose.wheelGripInboard, 34, 28, matJointAccent, true);

  addLimbSegment(pose.hipOutboard, pose.kneeOutboard, 54, 46, matBodyEnvelope, true);
  addLimbSegment(pose.kneeOutboard, pose.footOutboard, 44, 34, matBodyEnvelope, true);
  addLimbSegment(pose.hipInboard, pose.kneeInboard, 54, 46, matBodyEnvelope, true);
  addLimbSegment(pose.kneeInboard, pose.footInboard, 44, 34, matBodyEnvelope, true);

  // 4. Steering Wheel & Column Reference
  const wheelPos = toWorld(pose.wheelCenter);
  const wheelGroup = new THREE.Group();
  wheelGroup.position.copy(wheelPos);
  // Tilt wheel 22° rearward toward driver without shifting lateral 9-and-3 Z grips
  wheelGroup.rotation.z = (22 * Math.PI) / 180;

  const wheelRadius = Math.max(100, wheelDiaMm * 0.5);
  const rimGeo = new THREE.TorusGeometry(wheelRadius, 15, 12, 32);
  rimGeo.rotateY(Math.PI * 0.5);
  const hubGeo = new THREE.CylinderGeometry(36, 36, 42, 16);
  hubGeo.rotateZ(Math.PI * 0.5);
  const spokeGeo = new THREE.BoxGeometry(10, 26, wheelRadius * 1.9);
  const colGeo = new THREE.CylinderGeometry(16, 16, 320, 12);
  colGeo.rotateZ(Math.PI * 0.5);
  disposableGeos.push(rimGeo, hubGeo, spokeGeo, colGeo);

  const rimMesh = new THREE.Mesh(rimGeo, matSteeringWheel);
  const hubMesh = new THREE.Mesh(hubGeo, matSteeringHub);
  const spokeMesh = new THREE.Mesh(spokeGeo, matSteeringHub);
  const colMesh = new THREE.Mesh(colGeo, matSteeringHub);
  colMesh.position.set(170, 0, 0);

  wheelGroup.add(rimMesh, hubMesh, spokeMesh, colMesh);
  group.add(wheelGroup);

  // 5. Pedal Plane Box
  const pedalCenter: Point3 = {
    x: (pose.footOutboard.x + pose.footInboard.x) * 0.5 + 22,
    y: pose.hPoint.y,
    z: 145,
  };
  const pedalGeo = new THREE.BoxGeometry(16, 220, 250);
  disposableGeos.push(pedalGeo);
  const pedalMesh = new THREE.Mesh(pedalGeo, matPedalPlane);
  pedalMesh.position.copy(toWorld(pedalCenter));
  pedalMesh.rotation.z = (-14 * Math.PI) / 180;
  group.add(pedalMesh);

  // 6. FIA / MSUK Rollover Broomstick Straightedge & Helmet Clearance Stem
  if (pose.broomstickMainTop && pose.broomstickFrontTop) {
    addLimbSegment(pose.broomstickMainTop, pose.broomstickFrontTop, 9, 9, matBroomstick, true);

    if (pose.broomstickZAtHelmet !== null) {
      const broomAtHelmetPt: Point3 = {
        x: pose.helmetTop.x,
        y: pose.helmetTop.y,
        z: pose.broomstickZAtHelmet,
      };
      addLimbSegment(pose.helmetTop, broomAtHelmetPt, 5, 5, matBroomstick, true);
    }
  } else if (pose.broomstickMainTop) {
    const mainPos = toWorld(pose.broomstickMainTop);
    const markerGeo = new THREE.SphereGeometry(16, 12, 10);
    disposableGeos.push(markerGeo);
    const marker = new THREE.Mesh(markerGeo, matBroomstick);
    marker.position.copy(mainPos);
    group.add(marker);
  }

  return group;
}
