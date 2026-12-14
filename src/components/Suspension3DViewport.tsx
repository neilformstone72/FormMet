import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Compass, Eye, Play, Pause, RotateCcw, Sliders } from 'lucide-react';
import { UnitSystem } from '../types/engineering';
import {
  calculateFrontKinematics,
  FrontKinematicsInput,
  solveFrontKinematicsAtTravel,
} from '../utils/frontKinematicsMath';

interface Suspension3DViewportProps {
  unit: UnitSystem;
  input: FrontKinematicsInput;
}

type CameraPreset = 'iso' | 'front' | 'top' | 'side';

// Reusable module-scope math helpers (zero allocations inside RAF)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _kpAxis = new THREE.Vector3();
const _kpOrigin = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createTireTreadTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#181c22';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Longitudinal motorsport semi-slick grooves + sipes
    ctx.fillStyle = '#0c0f14';
    for (const yGroove of [26, 56, 72, 102]) {
      ctx.fillRect(0, yGroove, canvas.width, 6);
    }
    ctx.strokeStyle = '#0f1319';
    ctx.lineWidth = 3;
    for (let x = 0; x < canvas.width; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 4);
      ctx.lineTo(x + 12, 24);
      ctx.moveTo(x + 12, 124);
      ctx.lineTo(x, 104);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(6, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function orientCylinderBetween(
  mesh: THREE.Object3D,
  a: THREE.Vector3,
  b: THREE.Vector3,
  baseLength = 1
) {
  _vDir.subVectors(b, a);
  const dist = _vDir.length();
  if (dist < 1e-4) {
    mesh.visible = false;
    return;
  }
  mesh.visible = true;
  _vMid.addVectors(a, b).multiplyScalar(0.5);
  mesh.position.copy(_vMid);
  _vDir.normalize();
  _quat.setFromUnitVectors(_vUp, _vDir);
  mesh.quaternion.copy(_quat);
  mesh.scale.set(1, dist / baseLength, 1);
}

function buildCoilSpringGeometry(
  coilRadius: number,
  wireRadius: number,
  length: number,
  turns = 7
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const steps = turns * 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = t * turns * Math.PI * 2;
    pts.push(
      new THREE.Vector3(
        Math.cos(ang) * coilRadius,
        (t - 0.5) * length,
        Math.sin(ang) * coilRadius
      )
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, steps, wireRadius, 8, false);
}

export const Suspension3DViewport: React.FC<Suspension3DViewportProps> = ({
  unit,
  input,
}) => {
  const [bumpTravel, setBumpTravel] = useState<number>(0);
  const [bodyRollDeg, setBodyRollDeg] = useState<number>(0);
  const [steeringDeg, setSteeringDeg] = useState<number>(0);
  const [wireframeMode, setWireframeMode] = useState<boolean>(false);
  const [autoCycle, setAutoCycle] = useState<boolean>(false);
  const [showHud, setShowHud] = useState<boolean>(true);
  const [camPreset, setCamPreset] = useState<CameraPreset>('iso');

  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    bumpTravel: 0,
    bodyRollDeg: 0,
    steeringDeg: 0,
    wireframeMode: false,
    autoCycle: false,
    input,
  });

  const staticSummary = useMemo(() => calculateFrontKinematics(input), [input]);
  const rollRad = (bodyRollDeg * Math.PI) / 180;
  const rollInducedTravelMm = rollRad * (input.frontTrackMm * 0.5);
  const effectiveBumpMm = Math.max(
    -input.droopTravelMm - 15,
    Math.min(input.bumpTravelMm + 15, bumpTravel + rollInducedTravelMm)
  );
  const travelResult = useMemo(
    () => solveFrontKinematicsAtTravel(input, effectiveBumpMm),
    [input, effectiveBumpMm]
  );

  // Compute true steering kingpin geometry & tie-rod bump steer indicator
  const steerTelemetry = useMemo(() => {
    const steerRad = (steeringDeg * Math.PI) / 180;
    const kpiRad = (travelResult.kpiDeg * Math.PI) / 180;
    const casterRad = (input.casterDeg * Math.PI) / 180;
    // Caster-jacking camber delta ≈ -sin(kpi)*sin(steer) + sin(caster)*sin(steer) sign convention
    const casterCamberDelta =
      ((Math.sin(casterRad) * Math.sin(steerRad) -
        Math.sin(kpiRad) * (1 - Math.cos(steerRad))) *
        180) /
      Math.PI;
    return {
      steeredCamberDeg: travelResult.camberDeg + casterCamberDelta,
      rackTravelMm: Math.sin(steerRad) * 118,
    };
  }, [steeringDeg, travelResult.kpiDeg, travelResult.camberDeg, input.casterDeg]);

  const isIn = unit === 'in';
  const lenUnit = isIn ? 'in' : 'mm';
  const fmtL = (mm: number) => (isIn ? (mm / 25.4).toFixed(2) : mm.toFixed(1));

  // Sync latest React props/state into mutable ref for Three.js loop
  const requestRenderRef = useRef<() => void>(() => {});
  const applyCameraPresetRef = useRef<(preset: CameraPreset) => void>(() => {});

  useEffect(() => {
    stateRef.current = {
      bumpTravel,
      bodyRollDeg,
      steeringDeg,
      wireframeMode,
      autoCycle,
      input,
    };
    requestRenderRef.current();
  }, [bumpTravel, bodyRollDeg, steeringDeg, wireframeMode, autoCycle, input]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(320, container.clientWidth);
    const height = 430;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);
    scene.fog = new THREE.FogExp2(0x0b1220, 0.00028);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 10, 8000);
    camera.position.set(1080, 540, 920);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.target.set(360, 260, 0);
    controls.minDistance = 320;
    controls.maxDistance = 2600;
    controls.maxPolarAngle = Math.PI * 0.49;

    // 3-Point Warm/Cool Studio Lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.75);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
    keyLight.position.set(700, 1250, 850);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -900;
      keyLight.shadow.camera.right = 900;
      keyLight.shadow.camera.top = 900;
      keyLight.shadow.camera.bottom = -900;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-700, 500, -700);
    scene.add(rimLight);

    // Ground & Workshop Alignment Pad
    const groundGeo = new THREE.PlaneGeometry(4000, 4000);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.88,
      metalness: 0.12,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = !isSoftwareGl;
    scene.add(groundMesh);

    const grid = new THREE.GridHelper(2200, 22, 0x334155, 0x1e293b);
    grid.position.y = 0.5;
    scene.add(grid);

    // Materials (varied roughness/metalness per skill spec)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const treadTex = createTireTreadTexture(maxAniso);

    const chassisSteelMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.75,
      roughness: 0.42,
    });
    const lcaBlueMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      metalness: 0.55,
      roughness: 0.34,
    });
    const ucaEmeraldMat = new THREE.MeshStandardMaterial({
      color: 0x059669,
      metalness: 0.55,
      roughness: 0.34,
    });
    const tieRodAmberMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.65,
      roughness: 0.32,
    });
    const billetAluMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.9,
      roughness: 0.22,
    });
    const chromeShaftMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      metalness: 0.98,
      roughness: 0.08,
    });
    const springMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      metalness: 0.35,
      roughness: 0.38,
    });
    const jointMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.26,
    });
    const rotorMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.92,
      roughness: 0.28,
    });
    const caliperMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.4,
      roughness: 0.35,
    });
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x1f242c,
      map: treadTex,
      roughness: 0.88,
      metalness: 0.05,
    });
    const wheelRimMat = new THREE.MeshStandardMaterial({
      color: 0xd4d4d8,
      metalness: 0.88,
      roughness: 0.18,
    });

    const toggleableMats = [
      chassisSteelMat,
      lcaBlueMat,
      ucaEmeraldMat,
      tieRodAmberMat,
      billetAluMat,
      springMat,
      rotorMat,
      caliperMat,
      tireMat,
      wheelRimMat,
    ];

    // --- Assembly Groups ---
    const chassisRollGroup = new THREE.Group();
    scene.add(chassisRollGroup);

    // Sprung Chassis Subframe & Crossmember
    const chassisCrossGeo = new THREE.BoxGeometry(640, 38, 280);
    const chassisCrossMesh = new THREE.Mesh(chassisCrossGeo, chassisSteelMat);
    chassisCrossMesh.position.set(160, 175, 0);
    chassisCrossMesh.castShadow = !isSoftwareGl;
    chassisRollGroup.add(chassisCrossMesh);

    const frameRailGeo = new THREE.BoxGeometry(50, 70, 560);
    const frameRailMesh = new THREE.Mesh(frameRailGeo, chassisSteelMat);
    frameRailMesh.position.set(270, 290, 0);
    frameRailMesh.castShadow = !isSoftwareGl;
    chassisRollGroup.add(frameRailMesh);

    const turretGeo = new THREE.CylinderGeometry(52, 68, 220, 20);
    const strutTurretMesh = new THREE.Mesh(turretGeo, chassisSteelMat);
    chassisRollGroup.add(strutTurretMesh);

    // Steering Rack Housing (Fixed to chassis subframe!)
    const rackHousingGeo = new THREE.CylinderGeometry(16, 16, 460, 16);
    rackHousingGeo.rotateZ(Math.PI / 2);
    const rackHousingMesh = new THREE.Mesh(rackHousingGeo, jointMat);
    chassisRollGroup.add(rackHousingMesh);

    const rackInnerJointGeo = new THREE.SphereGeometry(14, 14, 14);
    const rackInnerJoint = new THREE.Mesh(rackInnerJointGeo, tieRodAmberMat);
    chassisRollGroup.add(rackInnerJoint);

    // Dynamic Control Arm Tubes (Unit-height cylinders scaled between joints)
    const unitTubeGeo = new THREE.CylinderGeometry(11, 11, 1, 14);
    const thinTubeGeo = new THREE.CylinderGeometry(8.5, 8.5, 1, 12);
    const unitStrutGeo = new THREE.CylinderGeometry(20, 20, 1, 18);
    const unitShaftGeo = new THREE.CylinderGeometry(11, 11, 1, 16);
    const springGeo = buildCoilSpringGeometry(36, 6.5, 1, 7);

    const lcaFrontArm = new THREE.Mesh(unitTubeGeo, lcaBlueMat);
    const lcaRearArm = new THREE.Mesh(unitTubeGeo, lcaBlueMat);
    const lcaInnerFrontPin = new THREE.Mesh(rackInnerJointGeo, jointMat);
    const lcaInnerRearPin = new THREE.Mesh(rackInnerJointGeo, jointMat);
    const lbjSphere = new THREE.Mesh(new THREE.SphereGeometry(15, 16, 16), jointMat);

    const ucaFrontArm = new THREE.Mesh(thinTubeGeo, ucaEmeraldMat);
    const ucaRearArm = new THREE.Mesh(thinTubeGeo, ucaEmeraldMat);
    const ucaInnerFrontPin = new THREE.Mesh(rackInnerJointGeo, jointMat);
    const ucaInnerRearPin = new THREE.Mesh(rackInnerJointGeo, jointMat);
    const ubjSphere = new THREE.Mesh(new THREE.SphereGeometry(14, 16, 16), jointMat);

    const strutBodyMesh = new THREE.Mesh(unitStrutGeo, ucaEmeraldMat);
    const strutShaftMesh = new THREE.Mesh(unitShaftGeo, chromeShaftMat);
    const coilSpringMesh = new THREE.Mesh(springGeo, springMat);

    const tieRodMesh = new THREE.Mesh(thinTubeGeo, tieRodAmberMat);
    const tieRodOuterJoint = new THREE.Mesh(
      new THREE.SphereGeometry(12, 14, 14),
      tieRodAmberMat
    );

    const kingpinLineMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(3.5, 3.5, 1, 10),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );

    [
      lcaFrontArm,
      lcaRearArm,
      lcaInnerFrontPin,
      lcaInnerRearPin,
      lbjSphere,
      ucaFrontArm,
      ucaRearArm,
      ucaInnerFrontPin,
      ucaInnerRearPin,
      ubjSphere,
      strutBodyMesh,
      strutShaftMesh,
      coilSpringMesh,
      tieRodMesh,
      tieRodOuterJoint,
      kingpinLineMesh,
    ].forEach((m) => {
      m.castShadow = !isSoftwareGl;
      chassisRollGroup.add(m);
    });

    // --- Steerable Upright, Hub, Brake & Tire/Wheel Assembly ---
    const uprightPivotGroup = new THREE.Group(); // Positioned & steered around LBJ + Kingpin Axis
    chassisRollGroup.add(uprightPivotGroup);

    const uprightSpineMesh = new THREE.Mesh(
      new THREE.BoxGeometry(36, 230, 56),
      billetAluMat
    );
    uprightSpineMesh.castShadow = !isSoftwareGl;
    uprightPivotGroup.add(uprightSpineMesh);

    const steeringArmMesh = new THREE.Mesh(
      new THREE.BoxGeometry(22, 20, 128),
      billetAluMat
    );
    steeringArmMesh.castShadow = !isSoftwareGl;
    uprightPivotGroup.add(steeringArmMesh);

    // Wheel Hub & Brake Assembly (mounted to upright)
    const wheelHubGroup = new THREE.Group();
    uprightPivotGroup.add(wheelHubGroup);

    const brakeRotorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(142, 142, 24, 32),
      rotorMat
    );
    brakeRotorMesh.rotation.z = Math.PI / 2;
    wheelHubGroup.add(brakeRotorMesh);

    const caliperMesh = new THREE.Mesh(
      new THREE.BoxGeometry(58, 105, 76),
      caliperMat
    );
    caliperMesh.position.set(6, 52, -96);
    wheelHubGroup.add(caliperMesh);

    // Wheel Rim Barrel & 5-Spoke Face + Tire
    const tireMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(295, 295, 215, 42, 1, false),
      tireMat
    );
    tireMesh.rotation.z = Math.PI / 2;
    tireMesh.castShadow = !isSoftwareGl;
    wheelHubGroup.add(tireMesh);

    const rimBarrelMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(182, 182, 195, 32, 1, true),
      wheelRimMat
    );
    rimBarrelMesh.rotation.z = Math.PI / 2;
    rimBarrelMesh.material.side = THREE.DoubleSide;
    wheelHubGroup.add(rimBarrelMesh);

    const rimCenterMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(52, 52, 42, 20),
      wheelRimMat
    );
    rimCenterMesh.rotation.z = Math.PI / 2;
    rimCenterMesh.position.set(70, 0, 0);
    wheelHubGroup.add(rimCenterMesh);

    for (let s = 0; s < 5; s++) {
      const ang = (s * Math.PI * 2) / 5;
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(16, 150, 24),
        wheelRimMat
      );
      spoke.position.set(
        82,
        Math.cos(ang) * 86,
        Math.sin(ang) * 86
      );
      spoke.rotation.x = ang;
      wheelHubGroup.add(spoke);
    }

    // Smoothly damped camera preset animator
    let camLerpActive = false;
    applyCameraPresetRef.current = (preset: CameraPreset) => {
      if (preset === 'iso') {
        _camTargetPos.set(1080, 540, 920);
        _camTargetLook.set(360, 260, 0);
      } else if (preset === 'front') {
        _camTargetPos.set(340, 300, 1380);
        _camTargetLook.set(340, 270, 0);
      } else if (preset === 'side') {
        _camTargetPos.set(1480, 320, 0);
        _camTargetLook.set(520, 290, 0);
      } else {
        _camTargetPos.set(360, 1480, 80);
        _camTargetLook.set(360, 250, 0);
      }
      camLerpActive = true;
      requestRenderRef.current();
    };

    const onControlsStart = () => {
      camLerpActive = false;
    };
    controls.addEventListener('start', onControlsStart);

    // Update 3D kinematic pose from current parameters
    const updateKinematicsPose = (
      bump: number,
      rollDeg: number,
      steerDeg: number,
      inp: FrontKinematicsInput,
      isWire: boolean
    ) => {
      for (const m of toggleableMats) {
        m.wireframe = isWire;
      }
      tireMat.transparent = isWire;
      tireMat.opacity = isWire ? 0.35 : 0.96;

      const rollR = (rollDeg * Math.PI) / 180;
      const halfTrack = inp.frontTrackMm * 0.5;
      const effBump = Math.max(
        -inp.droopTravelMm - 15,
        Math.min(inp.bumpTravelMm + 15, bump + rollR * halfTrack)
      );
      const pt = solveFrontKinematicsAtTravel(inp, effBump);

      // Chassis Roll Pivot around approximate Roll Centre height
      const rcY = Math.max(40, Math.min(260, pt.rollCentreZMm));
      chassisRollGroup.position.set(0, rcY, 0);
      chassisRollGroup.rotation.set(0, 0, -rollR);

      // Helper: convert chassis-frame ISO (X=lateral, Y=vertical) relative to rcY
      const toLocalY = (zMm: number) => zMm - rcY;

      const lcaPitchRad = (inp.lcaSideViewPitchDeg * Math.PI) / 180;
      const ucaPitchRad = (inp.ucaSideViewPitchDeg * Math.PI) / 180;
      const casterRad = (inp.casterDeg * Math.PI) / 180;

      const armSpreadHalf = 145;
      const lcaInF = new THREE.Vector3(
        inp.lcaInnerYMm,
        toLocalY(inp.lcaInnerZMm + Math.sin(lcaPitchRad) * armSpreadHalf),
        armSpreadHalf
      );
      const lcaInR = new THREE.Vector3(
        inp.lcaInnerYMm,
        toLocalY(inp.lcaInnerZMm - Math.sin(lcaPitchRad) * armSpreadHalf),
        -armSpreadHalf
      );
      const lbjPos = new THREE.Vector3(pt.lbjYMm, toLocalY(pt.lbjZMm), 0);

      // Determine top kingpin point (UBJ or Strut Top) with real caster offset
      const kpSpanVert =
        inp.architecture === 'double-wishbone'
          ? Math.max(80, pt.ubjZMm - pt.lbjZMm)
          : Math.max(150, inp.strutTopZMm - pt.lbjZMm);
      const casterZShift = -kpSpanVert * Math.tan(casterRad);

      const ubjPos =
        inp.architecture === 'double-wishbone'
          ? new THREE.Vector3(pt.ubjYMm, toLocalY(pt.ubjZMm), casterZShift)
          : new THREE.Vector3(
              inp.strutTopYMm,
              toLocalY(inp.strutTopZMm),
              casterZShift
            );

      const isMacPherson = inp.architecture === 'macpherson-strut';
      ucaFrontArm.visible = !isMacPherson;
      ucaRearArm.visible = !isMacPherson;
      ucaInnerFrontPin.visible = !isMacPherson;
      ucaInnerRearPin.visible = !isMacPherson;
      ubjSphere.visible = !isMacPherson;
      strutTurretMesh.visible = isMacPherson;

      // Update Lower Control Arm
      orientCylinderBetween(lcaFrontArm, lcaInF, lbjPos);
      orientCylinderBetween(lcaRearArm, lcaInR, lbjPos);
      lcaInnerFrontPin.position.copy(lcaInF);
      lcaInnerRearPin.position.copy(lcaInR);
      lbjSphere.position.copy(lbjPos);

      // Update Chassis Frame & Turret Visuals
      chassisCrossMesh.position.set(
        inp.lcaInnerYMm * 0.55,
        toLocalY(inp.lcaInnerZMm - 18),
        0
      );
      frameRailMesh.position.set(
        Math.max(180, inp.lcaInnerYMm + 10),
        toLocalY((inp.lcaInnerZMm + inp.ucaInnerZMm) * 0.55),
        0
      );
      strutTurretMesh.position.set(
        inp.strutTopYMm,
        toLocalY(inp.strutTopZMm - 60),
        casterZShift
      );

      // Update Upper Control Arm (SLA) or Strut Top
      const ucaInF = new THREE.Vector3(
        inp.ucaInnerYMm,
        toLocalY(inp.ucaInnerZMm - Math.sin(ucaPitchRad) * 125),
        125
      );
      const ucaInR = new THREE.Vector3(
        inp.ucaInnerYMm,
        toLocalY(inp.ucaInnerZMm + Math.sin(ucaPitchRad) * 125),
        -125
      );
      if (!isMacPherson) {
        orientCylinderBetween(ucaFrontArm, ucaInF, ubjPos);
        orientCylinderBetween(ucaRearArm, ucaInR, ubjPos);
        ucaInnerFrontPin.position.copy(ucaInF);
        ucaInnerRearPin.position.copy(ucaInR);
        ubjSphere.position.copy(ubjPos);
      }

      // Coilover Spring-Damper Assembly
      const damperTop = isMacPherson
        ? ubjPos
        : new THREE.Vector3(
            inp.ucaInnerYMm + 65,
            toLocalY(inp.ucaInnerZMm + 165),
            casterZShift * 0.5
          );
      const damperBottom = isMacPherson
        ? new THREE.Vector3().lerpVectors(lbjPos, ubjPos, 0.24)
        : new THREE.Vector3().lerpVectors(lcaInF, lbjPos, 0.68);
      damperBottom.z = isMacPherson ? casterZShift * 0.24 : 0;

      const damperMid = new THREE.Vector3().lerpVectors(
        damperBottom,
        damperTop,
        0.52
      );
      orientCylinderBetween(strutShaftMesh, damperBottom, damperTop);
      orientCylinderBetween(strutBodyMesh, damperMid, damperTop);
      orientCylinderBetween(
        coilSpringMesh,
        new THREE.Vector3().lerpVectors(damperBottom, damperTop, 0.18),
        new THREE.Vector3().lerpVectors(damperBottom, damperTop, 0.85)
      );

      // Kingpin Reference Line
      orientCylinderBetween(kingpinLineMesh, lbjPos, ubjPos);

      // --- Steerable Upright Pivoting Strictly Around True 3D Kingpin Axis ---
      _kpOrigin.copy(lbjPos);
      _kpAxis.subVectors(ubjPos, lbjPos).normalize();
      const steerRad = (steerDeg * Math.PI) / 180;
      const steerQuat = new THREE.Quaternion().setFromAxisAngle(
        _kpAxis,
        -steerRad
      );

      uprightPivotGroup.position.copy(lbjPos);
      uprightPivotGroup.quaternion.copy(steerQuat);

      // Upright Spine spans along kingpin vector inside uprightPivotGroup (local coords)
      const spineEndLocal = ubjPos
        .clone()
        .sub(lbjPos)
        .multiplyScalar(isMacPherson ? 0.34 : 0.96);
      orientCylinderBetween(
        uprightSpineMesh,
        new THREE.Vector3(0, 0, 0),
        spineEndLocal,
        230
      );

      // Steering Arm extends rearward (-Z) from LBJ inside uprightPivotGroup
      const steerArmTipLocal = new THREE.Vector3(-22, 16, -118);
      steeringArmMesh.position.set(-11, 8, -59);
      steeringArmMesh.rotation.set(0, 0, 0);

      // Wheel Hub & Tire relative to LBJ
      const wheelCenterChassis = new THREE.Vector3(
        halfTrack + pt.halfTrackChangeMm,
        toLocalY(inp.loadedTireRadiusMm + effBump),
        0
      );
      const wheelLocal = wheelCenterChassis.clone().sub(lbjPos);
      wheelHubGroup.position.copy(wheelLocal);
      const camberRad = (pt.camberDeg * Math.PI) / 180;
      wheelHubGroup.rotation.set(0, 0, camberRad);

      const tireScaleR = inp.loadedTireRadiusMm / 295;
      tireMesh.scale.set(tireScaleR, 1, tireScaleR);

      // --- Steering Rack & Dynamic Tie-Rod ---
      const rackY = toLocalY(inp.lcaInnerZMm + 32);
      const rackZ = -128;
      const rackStroke = Math.sin(steerRad) * 116;
      const rackEndPos = new THREE.Vector3(
        inp.lcaInnerYMm + 18 + rackStroke,
        rackY,
        rackZ
      );
      rackHousingMesh.position.set(110, rackY, rackZ);
      rackInnerJoint.position.copy(rackEndPos);

      // Transform steering arm tip into chassisRollGroup space
      const tieRodOuterChassis = steerArmTipLocal
        .clone()
        .applyQuaternion(steerQuat)
        .add(lbjPos);
      tieRodOuterJoint.position.copy(tieRodOuterChassis);
      orientCylinderBetween(tieRodMesh, rackEndPos, tieRodOuterChassis);
    };

    // On-demand + Optional Auto-Cycle Render Pipeline
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let cyclePhase = 0;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const dt = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        const st = stateRef.current;
        let b = st.bumpTravel;
        let r = st.bodyRollDeg;
        let s = st.steeringDeg;

        if (st.autoCycle) {
          cyclePhase += dt * 1.45;
          b = Math.sin(cyclePhase) * (st.input.bumpTravelMm * 0.72);
          r = Math.sin(cyclePhase * 0.7) * 2.6;
          s = Math.sin(cyclePhase * 0.5) * 24;
        }

        updateKinematicsPose(b, r, s, st.input, st.wireframeMode);

        if (camLerpActive) {
          const alpha = 1 - Math.exp(-8 * dt);
          camera.position.lerp(_camTargetPos, alpha);
          controls.target.lerp(_camTargetLook, alpha);
          if (camera.position.distanceTo(_camTargetPos) < 1.5) {
            camLerpActive = false;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || camLerpActive || stateRef.current.autoCycle) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      treadTex.dispose();
      envTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      renderer.dispose();
    };
  }, []);

  const handlePresetClick = (preset: CameraPreset) => {
    setCamPreset(preset);
    applyCameraPresetRef.current(preset);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Compass className="w-4 h-4 text-blue-600" />
            Interactive 3D Suspension &amp; Steering Orbit Viewport (WebGL)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            True 3D kingpin-axis steering ({input.casterDeg}° caster + {travelResult.kpiDeg.toFixed(1)}° KPI), fixed chassis rack, body roll, and live bump/droop articulation. Drag to orbit, scroll to zoom.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-slate-200 overflow-hidden text-xs">
            {(['iso', 'front', 'side', 'top'] as CameraPreset[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handlePresetClick(p)}
                className={`px-2.5 py-1 font-medium capitalize cursor-pointer ${
                  camPreset === p
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setAutoCycle((prev) => !prev)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border rounded cursor-pointer ${
              autoCycle
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {autoCycle ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {autoCycle ? 'Pause Sweep' : 'Cycle Travel'}
          </button>
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={wireframeMode}
              onChange={(e) => setWireframeMode(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Wireframe</span>
          </label>
          <button
            type="button"
            onClick={() => {
              setAutoCycle(false);
              setBumpTravel(0);
              setBodyRollDeg(0);
              setSteeringDeg(0);
              handlePresetClick('iso');
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-slate-200 rounded text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Unobstructed WebGL Container + Bottom Collapsible Telemetry Dock */}
      <div className="relative bg-slate-950 rounded-lg overflow-hidden border border-slate-800">
        <div ref={mountRef} className="w-full h-[430px]" />

        {/* Minimal Top-Left Badge */}
        <div className="absolute top-3 left-3 pointer-events-none bg-slate-900/90 border border-slate-700 rounded px-2.5 py-1.5 text-[11px] font-mono text-slate-200">
          <div className="text-sky-400 font-semibold">
            {input.architecture === 'double-wishbone' ? 'DOUBLE-WISHBONE SLA' : 'MACPHERSON STRUT'} · KINGPIN STEER
          </div>
          <div className="text-slate-300 mt-0.5">
            Camber {steerTelemetry.steeredCamberDeg.toFixed(2)}° · RC Z {travelResult.rollCentreZMm.toFixed(0)} mm · ΔTrack/2 {travelResult.halfTrackChangeMm >= 0 ? '+' : ''}{travelResult.halfTrackChangeMm.toFixed(1)} mm
          </div>
        </div>

        {/* Collapsible Bottom Control Dock (no backdrop-filter over WebGL) */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(860px,95%)] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setShowHud((v) => !v)}
            className="px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-slate-900 text-slate-300 hover:text-white border border-b-0 border-slate-700 rounded-t-md cursor-pointer inline-flex items-center gap-1"
          >
            <Eye className="w-3 h-3" />
            {showHud ? 'Hide Controls' : 'Show Kinematics Controls'}
          </button>

          {showHud && (
            <div className="w-full bg-slate-900/95 border border-slate-700 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs shadow-lg">
              <label className="block space-y-1">
                <div className="flex justify-between text-slate-300 font-medium">
                  <span className="flex items-center gap-1">
                    <Sliders className="w-3 h-3 text-sky-400" />
                    Bump / Droop
                  </span>
                  <span className="font-mono text-sky-400">
                    {bumpTravel >= 0 ? `+${fmtL(bumpTravel)}` : fmtL(bumpTravel)} {lenUnit}
                  </span>
                </div>
                <input
                  type="range"
                  min={-input.droopTravelMm}
                  max={input.bumpTravelMm}
                  step={2}
                  value={bumpTravel}
                  onChange={(e) => {
                    setAutoCycle(false);
                    setBumpTravel(Number(e.target.value));
                  }}
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-slate-300 font-medium">
                  <span>Body Roll Angle</span>
                  <span className="font-mono text-amber-400">{bodyRollDeg.toFixed(1)}°</span>
                </div>
                <input
                  type="range"
                  min={-4.5}
                  max={4.5}
                  step={0.5}
                  value={bodyRollDeg}
                  onChange={(e) => {
                    setAutoCycle(false);
                    setBodyRollDeg(Number(e.target.value));
                  }}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-slate-300 font-medium">
                  <span>Kingpin Steer Lock</span>
                  <span className="font-mono text-emerald-400">{steeringDeg.toFixed(0)}°</span>
                </div>
                <input
                  type="range"
                  min={-35}
                  max={35}
                  step={1}
                  value={steeringDeg}
                  onChange={(e) => {
                    setAutoCycle(false);
                    setSteeringDeg(Number(e.target.value));
                  }}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Live Telemetry Footer Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
          <div className="text-slate-500 text-[10px] uppercase font-semibold">Steered Camber</div>
          <div className="font-mono font-bold text-slate-900 mt-0.5">
            {steerTelemetry.steeredCamberDeg.toFixed(2)}°
          </div>
          <div className="text-[10.5px] text-slate-500 font-mono">
            Bump Gain: {travelResult.camberChangeDeg >= 0 ? '+' : ''}{travelResult.camberChangeDeg.toFixed(2)}°
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
          <div className="text-slate-500 text-[10px] uppercase font-semibold">Scrub &amp; Kingpin</div>
          <div className="font-mono font-bold text-slate-900 mt-0.5">
            {fmtL(travelResult.scrubRadiusMm)} {lenUnit}
          </div>
          <div className="text-[10.5px] text-slate-500 font-mono">
            KPI {travelResult.kpiDeg.toFixed(1)}° · Caster {input.casterDeg.toFixed(1)}°
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
          <div className="text-slate-500 text-[10px] uppercase font-semibold">Rack Stroke &amp; Joint</div>
          <div className="font-mono font-bold text-slate-900 mt-0.5">
            {steerTelemetry.rackTravelMm >= 0 ? '+' : ''}{fmtL(steerTelemetry.rackTravelMm)} {lenUnit}
          </div>
          <div className="text-[10.5px] text-slate-500 font-mono">
            Articulation: {travelResult.maxJointArticulationDeg.toFixed(1)}° / {input.maxJointAngleDeg}°
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded p-2.5">
          <div className="text-slate-500 text-[10px] uppercase font-semibold">Roll Centre Z</div>
          <div className="font-mono font-bold text-slate-900 mt-0.5">
            {fmtL(travelResult.rollCentreZMm)} {lenUnit}
          </div>
          <div className="text-[10.5px] text-slate-500 font-mono">
            Static RC: {fmtL(staticSummary.staticRollCentreZMm)} {lenUnit}
          </div>
        </div>
      </div>
    </div>
  );
};
