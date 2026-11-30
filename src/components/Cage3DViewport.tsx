import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Eye, EyeOff, Grid, Layers, RotateCcw } from 'lucide-react';
import {
  CageAssemblyResult,
  CageDimensions,
  CageNode,
  ComputedCageMember,
  LocostKitSpec,
  UnitSystem,
} from '../types/engineering';
import { buildLocostSubAssemblies } from '../utils/locost3dBuilder';

interface Cage3DViewportProps {
  result: CageAssemblyResult;
  nodes: CageNode[];
  unit: UnitSystem;
  selectedMemberId: string | null;
  onSelectMember: (memberId: string | null) => void;
  activeStep: number | null; // null = show all steps finished; number = assembly step scrubbing
  kitSpec?: LocostKitSpec;
  dimensions?: CageDimensions;
}

type FutureVisibility = 'ghost' | 'solid' | 'hidden';
type CameraPreset = 'iso' | 'top' | 'side' | 'front';

// Pre-allocated math helpers outside render/animation loops (zero GC churn)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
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

export const Cage3DViewport: React.FC<Cage3DViewportProps> = ({
  result,
  nodes,
  unit,
  selectedMemberId,
  onSelectMember,
  activeStep,
  kitSpec,
  dimensions,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [explodePct, setExplodePct] = useState(0);
  const [futureMode, setFutureMode] = useState<FutureVisibility>('ghost');
  const [showFloorGrid, setShowFloorGrid] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Refs synced into Three.js without tearing down WebGL context
  const onSelectRef = useRef(onSelectMember);
  onSelectRef.current = onSelectMember;

  const sceneApiRef = useRef<{
    rebuildCage: (
      res: CageAssemblyResult,
      nodeList: CageNode[],
      unitSystem: UnitSystem,
      selId: string | null,
      step: number | null,
      fut: FutureVisibility,
      floorVis: boolean,
      activeKit?: LocostKitSpec,
      dims?: CageDimensions
    ) => void;
    setExplode: (pct: number) => void;
    animateCameraTo: (preset: CameraPreset) => void;
    requestRender: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(320, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1120);
    scene.fog = new THREE.FogExp2(0x0b1120, 0.00011);

    const camera = new THREE.PerspectiveCamera(40, width / height, 5, 25000);
    camera.position.set(2200, 1450, 2150);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    // Studio Environment Reflection (mandatory for PBR metallic steel tubes)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Three-point warm/cool studio lighting
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
    keyLight.position.set(2200, 3200, 1800);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 200;
    keyLight.shadow.camera.far = 9000;
    const d = 1800;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.95);
    rimLight.position.set(-2400, 1400, -1900);
    scene.add(rimLight);

    // Ground contact shadow + calibrated datum grid
    const floorGroup = new THREE.Group();
    const groundGeo = new THREE.PlaneGeometry(9000, 9000);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.92,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.position.y = -2;
    groundMesh.receiveShadow = !isSoftwareGl;
    floorGroup.add(groundMesh);

    const gridHelper = new THREE.GridHelper(4800, 24, 0x334155, 0x1e293b);
    gridHelper.position.y = 0;
    floorGroup.add(gridHelper);

    // Subtle vehicle centerline datum arrow along +X (front of vehicle)
    const centerLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-2200, 1.5, 0),
      new THREE.Vector3(2400, 1.5, 0),
    ]);
    const centerLineMat = new THREE.LineBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.45,
    });
    const centerLine = new THREE.Line(centerLineGeo, centerLineMat);
    floorGroup.add(centerLine);
    scene.add(floorGroup);

    // Root container for cage members & node markers
    const cageRoot = new THREE.Group();
    scene.add(cageRoot);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 250;
    controls.maxDistance = 12000;
    controls.maxPolarAngle = Math.PI * 0.52;
    controls.target.set(250, 520, 0);
    controls.update();

    // Shared materials (varied roughness/metalness for authentic fabrication finish)
    const matCompleted = new THREE.MeshStandardMaterial({
      color: 0x94a3b8, // Satin DOM / 4130 steel
      metalness: 0.82,
      roughness: 0.34,
    });
    const matActiveStep = new THREE.MeshStandardMaterial({
      color: 0x3b82f6, // Vibrant cobalt active build stage
      metalness: 0.45,
      roughness: 0.25,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.35,
    });
    const matSelected = new THREE.MeshStandardMaterial({
      color: 0xf59e0b, // High-visibility safety amber selected member
      metalness: 0.38,
      roughness: 0.22,
      emissive: 0xd97706,
      emissiveIntensity: 0.42,
    });
    const matFutureGhost = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.2,
      roughness: 0.7,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const matPlinth = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.85,
      roughness: 0.55,
    });
    const matWeldRing = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      metalness: 0.25,
      roughness: 0.35,
      emissive: 0xea580c,
      emissiveIntensity: 0.5,
    });
    const matNodeDot = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.3,
      roughness: 0.4,
    });

    // Animation & software-WebGL pacing state
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let isDisposed = false;

    let currentExplode = 0;
    let targetExplode = 0;
    let camAnimating = false;
    let cageCenter = new THREE.Vector3(250, 520, 0);
    let cageRadius = 1500;
    let lastTime = performance.now();

    const memberEntries: Array<{
      group: THREE.Group;
      memberId: string;
      explodeDir: THREE.Vector3;
      stepOrder: number;
    }> = [];
    const clickableMeshes: THREE.Object3D[] = [];
    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];

    function afterDraw(cb: () => void) {
      if (isDisposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (isDisposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function applyExplodePositions(frac: number) {
      const distScale = cageRadius * 0.26 * frac;
      for (const entry of memberEntries) {
        entry.group.position.copy(entry.explodeDir).multiplyScalar(distScale);
      }
    }

    function requestRender() {
      if (isDisposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (isDisposed) return;
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        let needsMoreFrames = false;

        // Smooth explode damping
        if (Math.abs(currentExplode - targetExplode) > 0.001) {
          currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 10, delta);
          applyExplodePositions(currentExplode);
          needsMoreFrames = true;
        } else if (currentExplode !== targetExplode) {
          currentExplode = targetExplode;
          applyExplodePositions(currentExplode);
        }

        // Smooth camera preset transition
        if (camAnimating) {
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            _camTargetPos.x,
            9,
            delta
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            _camTargetPos.y,
            9,
            delta
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            _camTargetPos.z,
            9,
            delta
          );
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            _camTargetLook.x,
            9,
            delta
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            _camTargetLook.y,
            9,
            delta
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            _camTargetLook.z,
            9,
            delta
          );
          if (
            camera.position.distanceTo(_camTargetPos) < 2 &&
            controls.target.distanceTo(_camTargetLook) < 2
          ) {
            camera.position.copy(_camTargetPos);
            controls.target.copy(_camTargetLook);
            camAnimating = false;
          } else {
            needsMoreFrames = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      camAnimating = false;
    });

    const clearCageRoot = () => {
      while (cageRoot.children.length > 0) {
        cageRoot.remove(cageRoot.children[0]);
      }
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
      disposableGeos.length = 0;
      disposableMats.length = 0;
      memberEntries.length = 0;
      clickableMeshes.length = 0;
    };

    const toSceneVec = (
      p: { x: number; y: number; z: number },
      scaleToMm: number,
      liftY = 0
    ) => new THREE.Vector3(p.x * scaleToMm, liftY + p.z * scaleToMm, -p.y * scaleToMm);

    const buildCageScene = (
      res: CageAssemblyResult,
      nodeList: CageNode[],
      unitSystem: UnitSystem,
      selId: string | null,
      step: number | null,
      fut: FutureVisibility,
      floorVis: boolean,
      activeKit?: LocostKitSpec,
      dims?: CageDimensions
    ) => {
      clearCageRoot();
      floorGroup.visible = floorVis;

      // Always convert scene geometry to millimeters using the active unit system
      const unitScale = unitSystem === 'in' ? 25.4 : 1;
      const rideHeightMm = activeKit ? Math.max(40, activeKit.rideHeight * unitScale) : 0;

      const bbox = new THREE.Box3();
      for (const m of res.members) {
        for (const p of m.points3D) {
          bbox.expandByPoint(toSceneVec(p, unitScale, rideHeightMm));
        }
      }
      if (!bbox.isEmpty()) {
        bbox.getCenter(cageCenter);
        const sizeVec = new THREE.Vector3();
        bbox.getSize(sizeVec);
        cageRadius = Math.max(600, sizeVec.length() * 0.55);
      }

      const activeStepNodes = new Set<string>();

      for (const m of res.members) {
        if (m.points3D.length < 2) continue;

        const isSelected = m.spec.id === selId;
        const isCurrentStep = step !== null && m.spec.stepOrder === step;
        const isFuture = step !== null && m.spec.stepOrder > step;

        if (isFuture && fut === 'hidden') continue;

        if (isCurrentStep) {
          if (m.startCope) activeStepNodes.add(m.startCope.nodeId);
          if (m.endCope) activeStepNodes.add(m.endCope.nodeId);
        }

        const mat = isSelected
          ? matSelected
          : isCurrentStep
            ? matActiveStep
            : isFuture && fut === 'ghost'
              ? matFutureGhost
              : matCompleted;

        const memberGroup = new THREE.Group();
        const isSquare = m.spec.shape === 'square';
        const radius = Math.max(6, m.spec.outerDiameter * unitScale * 0.5);

        // Build straight + curved centerline segments cleanly (round Cylinder or square Box RHS)
        const ptsScene = m.points3D.map((p) => toSceneVec(p, unitScale, rideHeightMm));
        for (let i = 0; i < ptsScene.length - 1; i++) {
          _vA.copy(ptsScene[i]);
          _vB.copy(ptsScene[i + 1]);
          _vDir.subVectors(_vB, _vA);
          const segLen = _vDir.length();
          if (segLen < 1.0) continue;

          const segGeo = isSquare
            ? new THREE.BoxGeometry(radius * 2, segLen, radius * 2)
            : new THREE.CylinderGeometry(radius, radius, segLen, 20, 1, false);
          disposableGeos.push(segGeo);
          const segMesh = new THREE.Mesh(segGeo, mat);
          segMesh.position.addVectors(_vA, _vB).multiplyScalar(0.5);
          _quat.setFromUnitVectors(_vUp, _vDir.normalize());
          segMesh.quaternion.copy(_quat);
          segMesh.castShadow = !isSoftwareGl && !isFuture;
          segMesh.receiveShadow = !isSoftwareGl;
          segMesh.userData.memberId = m.spec.id;
          memberGroup.add(segMesh);
          clickableMeshes.push(segMesh);
        }

        // Smooth joint caps at interior vertices so bends appear continuous
        if (ptsScene.length > 2) {
          const jointGeo = isSquare
            ? new THREE.BoxGeometry(radius * 2.02, radius * 2.02, radius * 2.02)
            : new THREE.SphereGeometry(radius * 1.004, 16, 12);
          disposableGeos.push(jointGeo);
          for (let i = 1; i < ptsScene.length - 1; i++) {
            const sp = new THREE.Mesh(jointGeo, mat);
            sp.position.copy(ptsScene[i]);
            sp.userData.memberId = m.spec.id;
            memberGroup.add(sp);
          }
        }

        // Floor plinth & elevated uncoped landing plates (skipped for full-car Locost chassis)
        if (!activeKit) {
          const endConfigs = [
            { idx: 0, coped: Boolean(m.startCope || m.spec.copeStart) },
            { idx: ptsScene.length - 1, coped: Boolean(m.endCope || m.spec.copeEnd) },
          ];
          for (const cfg of endConfigs) {
            const ep = ptsScene[cfg.idx];
            if (ep.y <= 8) {
              const plateGeo = new THREE.BoxGeometry(radius * 4.4, 8, radius * 4.4);
              disposableGeos.push(plateGeo);
              const plateMesh = new THREE.Mesh(plateGeo, matPlinth);
              plateMesh.position.set(ep.x, 4, ep.z);
              plateMesh.castShadow = !isSoftwareGl;
              plateMesh.receiveShadow = !isSoftwareGl;
              memberGroup.add(plateMesh);
            } else if (!cfg.coped) {
              const padGeo = new THREE.BoxGeometry(radius * 3.6, 6, radius * 3.6);
              disposableGeos.push(padGeo);
              const padMesh = new THREE.Mesh(padGeo, matPlinth);
              padMesh.position.set(ep.x, ep.y, ep.z);
              padMesh.castShadow = !isSoftwareGl;
              padMesh.receiveShadow = !isSoftwareGl;
              memberGroup.add(padMesh);
            }
          }
        }

        // Compute outward explode vector from cage center
        const midScene = toSceneVec(m.midpoint, unitScale, rideHeightMm);
        const explodeDir = midScene.clone().sub(cageCenter);
        explodeDir.y = Math.max(0.15, explodeDir.y * 0.75);
        if (explodeDir.lengthSq() < 1) explodeDir.set(0, 1, 0);
        explodeDir.normalize();

        cageRoot.add(memberGroup);
        memberEntries.push({
          group: memberGroup,
          memberId: m.spec.id,
          explodeDir,
          stepOrder: m.spec.stepOrder,
        });
      }

      // Highlight weld nodes for active step or node reference dots (only during step/cage inspection or non-Locost)
      if (nodeList.length > 0 && (!activeKit || activeStep !== null)) {
        const dotGeo = new THREE.SphereGeometry(10, 10, 10);
        const ringGeo = new THREE.TorusGeometry(32, 5, 10, 24);
        disposableGeos.push(dotGeo, ringGeo);
        for (const n of nodeList) {
          const p = toSceneVec(n, unitScale, rideHeightMm);
          if (activeStepNodes.has(n.id)) {
            const ring = new THREE.Mesh(ringGeo, matWeldRing);
            ring.position.copy(p);
            ring.rotation.x = Math.PI * 0.5;
            cageRoot.add(ring);
          } else {
            const dotMesh = new THREE.Mesh(dotGeo, matNodeDot);
            dotMesh.position.copy(p);
            cageRoot.add(dotMesh);
          }
        }
      }

      // Render Locost Seven full-car sub-assemblies (suspension, wheels, drivetrain, alloy skins, bodywork)
      if (activeKit) {
        const subEntries = buildLocostSubAssemblies({
          kitSpec: activeKit,
          nodes: nodeList,
          dimensions: dims,
          unitScale,
          rideHeightMm,
          isSoftwareGl,
          cageCenter,
          disposableGeos,
          disposableMats,
        });
        for (const se of subEntries) {
          cageRoot.add(se.group);
          memberEntries.push({
            group: se.group,
            memberId: '__locost_sub__',
            explodeDir: se.explodeDir,
            stepOrder: 99,
          });
        }
      }

      applyExplodePositions(currentExplode);
      requestRender();
    };

    const animateCameraTo = (preset: CameraPreset) => {
      const dist = cageRadius * 2.15;
      _camTargetLook.copy(cageCenter);
      if (preset === 'iso') {
        _camTargetPos.set(
          cageCenter.x + dist * 0.72,
          cageCenter.y + dist * 0.46,
          cageCenter.z + dist * 0.72
        );
      } else if (preset === 'top') {
        _camTargetPos.set(cageCenter.x, cageCenter.y + dist * 1.25, cageCenter.z + 25);
      } else if (preset === 'side') {
        _camTargetPos.set(cageCenter.x, cageCenter.y + dist * 0.08, cageCenter.z + dist * 1.15);
      } else {
        // front (+X looking back)
        _camTargetPos.set(cageCenter.x + dist * 1.15, cageCenter.y + dist * 0.14, cageCenter.z);
      }
      camAnimating = true;
      requestRender();
    };

    sceneApiRef.current = {
      rebuildCage: buildCageScene,
      setExplode: (pct: number) => {
        targetExplode = Math.max(0, Math.min(1, pct / 100));
        requestRender();
      },
      animateCameraTo,
      requestRender,
    };

    // Pointer raycasting (distinguish quick click from orbit drag)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };
    const onPointerUp = (ev: PointerEvent) => {
      const moveDist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
      if (moveDist > 5) return;
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.memberId as string | undefined;
        onSelectRef.current(hitId ?? null);
      } else {
        onSelectRef.current(null);
      }
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for crisp responsive viewport
    const ro = new ResizeObserver(() => {
      if (!container || isDisposed) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(container);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      clearCageRoot();
      groundGeo.dispose();
      groundMat.dispose();
      centerLineGeo.dispose();
      centerLineMat.dispose();
      matCompleted.dispose();
      matActiveStep.dispose();
      matSelected.dispose();
      matFutureGhost.dispose();
      matPlinth.dispose();
      matWeldRing.dispose();
      matNodeDot.dispose();
      envTex.dispose();
      controls.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) container.removeChild(canvas);
      sceneApiRef.current = null;
    };
  }, []);

  // Push cage data & highlight updates to WebGL scene without recreating renderer
  useEffect(() => {
    sceneApiRef.current?.rebuildCage(
      result,
      nodes,
      unit,
      selectedMemberId,
      activeStep,
      futureMode,
      showFloorGrid,
      kitSpec,
      dimensions
    );
  }, [result, nodes, unit, selectedMemberId, activeStep, futureMode, showFloorGrid, kitSpec, dimensions]);

  useEffect(() => {
    sceneApiRef.current?.setExplode(explodePct);
  }, [explodePct]);

  const selectedMember: ComputedCageMember | undefined = result.members.find(
    (m) => m.spec.id === selectedMemberId
  );

  return (
    <div className="relative w-full h-[460px] lg:h-[520px] bg-slate-950 rounded-lg overflow-hidden border border-slate-800 select-none">
      {/* Isolated WebGL canvas container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Minimal top-left HUD legend (no backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1 bg-slate-950/90 border border-slate-800 rounded-md px-3 py-2 text-xs text-slate-200">
        <div className="font-semibold text-white">
          {activeStep !== null
            ? `Assembly Step ${activeStep} of ${result.steps.length}`
            : 'Complete Chassis Assembly'}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-slate-400 inline-block" />
            Completed
          </span>
          {activeStep !== null && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-500 inline-block" />
              Active Step
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
            Selected
          </span>
          <span className="text-slate-500">· Click tube to inspect · Drag to orbit</span>
        </div>
      </div>

      {/* Selected tube quick badge in top-right */}
      {selectedMember && (
        <div className="absolute top-3 right-3 bg-slate-950/95 border border-amber-500/50 rounded-md px-3 py-2 text-xs text-slate-100 max-w-[260px]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono font-bold text-amber-400">
              {selectedMember.spec.code}
            </span>
            <span className="font-mono tabular-nums text-[11px] text-slate-400">
              {selectedMember.cutLength.toFixed(1)} {unit}
            </span>
          </div>
          <div className="font-medium text-white truncate mt-0.5">
            {selectedMember.spec.name}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
            {selectedMember.bends.length > 0
              ? `${selectedMember.bends.length} bend(s)`
              : 'Straight'}{' '}
            ·{' '}
            {(selectedMember.startCope ? 1 : 0) + (selectedMember.endCope ? 1 : 0)}{' '}
            coped end(s)
          </div>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 text-sm text-slate-200">
          3D graphics context paused — restoring viewport…
        </div>
      )}

      {/* Collapsible Bottom Control Dock (Zero Center Occlusion) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center max-w-[95%]">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1 px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white bg-slate-900/95 border border-slate-700 rounded-t-md cursor-pointer whitespace-nowrap"
        >
          {dockCollapsed ? 'Show 3D Controls' : 'Hide 3D Controls'}
        </button>

        {!dockCollapsed && (
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 px-3 py-2 bg-slate-900/95 border border-slate-700 rounded-lg text-xs text-slate-200 shadow-lg">
            {/* Camera Presets */}
            <div className="flex items-center gap-1 border-r border-slate-700 pr-2.5">
              {(['iso', 'top', 'side', 'front'] as CameraPreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => sceneApiRef.current?.animateCameraTo(p)}
                  className="px-2 py-1 text-[11px] font-medium uppercase tracking-wide text-slate-200 hover:bg-slate-800 rounded cursor-pointer whitespace-nowrap"
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setExplodePct(0);
                  sceneApiRef.current?.animateCameraTo('iso');
                }}
                title="Reset Camera & Explode"
                className="p-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Explode Slider */}
            <label className="flex items-center gap-2 border-r border-slate-700 pr-2.5 cursor-pointer">
              <Layers className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span className="text-[11px] text-slate-300 whitespace-nowrap">
                Explode
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={explodePct}
                onChange={(e) => setExplodePct(Number(e.target.value))}
                className="w-20 accent-blue-500 cursor-pointer"
              />
              <span className="font-mono text-[11px] tabular-nums w-8 text-right text-slate-300">
                {explodePct}%
              </span>
            </label>

            {/* Future Steps Mode */}
            {activeStep !== null && (
              <div className="flex items-center gap-1 border-r border-slate-700 pr-2.5">
                {(['ghost', 'hidden', 'solid'] as FutureVisibility[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFutureMode(mode)}
                    className={`flex items-center gap-1 px-2 py-1 text-[11px] rounded cursor-pointer whitespace-nowrap ${
                      futureMode === mode
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {mode === 'hidden' ? (
                      <EyeOff className="w-3 h-3" />
                    ) : (
                      <Eye className="w-3 h-3" />
                    )}
                    {mode === 'ghost' ? 'Ghost Next' : mode === 'hidden' ? 'Hide Next' : 'All'}
                  </button>
                ))}
              </div>
            )}

            {/* Floor Grid Toggle */}
            <button
              type="button"
              onClick={() => setShowFloorGrid((v) => !v)}
              className={`flex items-center gap-1 px-2 py-1 text-[11px] rounded cursor-pointer whitespace-nowrap ${
                showFloorGrid
                  ? 'bg-slate-800 text-blue-300'
                  : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              Datum Grid
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
