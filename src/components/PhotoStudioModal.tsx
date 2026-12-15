import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  Camera,
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Layers,
  Palette,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import {
  BracketDesignInput,
  BracketDesignResult,
  CageAssemblyInput,
  CageAssemblyResult,
  PlateRollInput,
  PlateRollResult,
  SheetBendInput,
  SheetBendResult,
  TubeBendInput,
  TubeBendResult,
  UnitSystem,
} from '../types/engineering';
import { CarProfile } from '../utils/carProfileStorage';
import {
  VEHICLE_WIREFRAME_OPTIONS,
  VehicleWireframeModel,
} from '../utils/vehicleWireframes';
import {
  buildStudioSubject,
  BuiltStudioSubject,
  CAR_PAINT_PRESETS,
  CarPaintId,
  createStudioTexturePack,
  getStudioCameraPreset,
  inferArchetypeFromCarAndCage,
  PART_FINISH_PRESETS,
  PartFinishId,
  STUDIO_ENVIRONMENT_PRESETS,
  StudioCameraPresetId,
  StudioEnvironmentId,
  StudioSubjectId,
  StudioTexturePack,
} from '../utils/photoStudioBuilders';

export interface PhotoStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSubject?: StudioSubjectId;
  unit: UnitSystem;
  carProfile?: CarProfile;
  onSaveCoverPhoto?: (dataUrl: string, caption: string) => void;
  cageInput?: CageAssemblyInput;
  cageResult?: CageAssemblyResult;
  tubeInput?: TubeBendInput;
  tubeResult?: TubeBendResult;
  bracketInput?: BracketDesignInput;
  bracketResult?: BracketDesignResult;
  sheetInput?: SheetBendInput;
  sheetResult?: SheetBendResult;
  rollingInput?: PlateRollInput;
  rollingResult?: PlateRollResult;
}

const SUBJECT_TABS: Array<{ id: StudioSubjectId; label: string }> = [
  { id: 'car-concept', label: 'Car Concept' },
  { id: 'cage', label: 'Rollcage' },
  { id: 'tube', label: 'Bent Tube' },
  { id: 'bracket', label: 'Bracket' },
  { id: 'sheet', label: 'Sheet Metal' },
  { id: 'rolling', label: 'Rolled Plate' },
];

const CAMERA_PRESETS: Array<{ id: StudioCameraPresetId; label: string }> = [
  { id: 'hero-34', label: 'Hero 3/4' },
  { id: 'low-front', label: 'Low Front' },
  { id: 'side', label: 'Side' },
  { id: 'rear-34', label: 'Rear 3/4' },
  { id: 'overhead', label: 'Overhead' },
  { id: 'closeup', label: 'Close-Up' },
];

type DockTab = 'finish' | 'studio' | 'car';

// Pre-allocated math helpers outside render/animation loop (zero GC churn)
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const PhotoStudioModal: React.FC<PhotoStudioModalProps> = ({
  isOpen,
  onClose,
  initialSubject = 'car-concept',
  unit,
  carProfile,
  onSaveCoverPhoto,
  cageInput,
  cageResult,
  tubeInput,
  tubeResult,
  bracketInput,
  bracketResult,
  sheetInput,
  sheetResult,
  rollingInput,
  rollingResult,
}) => {
  const [subject, setSubject] = useState<StudioSubjectId>(initialSubject);
  const [envId, setEnvId] = useState<StudioEnvironmentId>('showroom');
  const [partFinish, setPartFinish] = useState<PartFinishId>('stainless-tig');
  const [carPaint, setCarPaint] = useState<CarPaintId>('olympic-white');
  const [carArchetype, setCarArchetype] = useState<VehicleWireframeModel>(() =>
    inferArchetypeFromCarAndCage(carProfile, cageInput)
  );
  const [showRacingStripe, setShowRacingStripe] = useState(true);
  const [showShutLines, setShowShutLines] = useState(true);
  const [showInteriorPanels, setShowInteriorPanels] = useState(true);
  const [escortGr4Kit, setEscortGr4Kit] = useState(true);
  const [bodyOpacity, setBodyOpacity] = useState(1.0);
  const [showCageInCar, setShowCageInCar] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<StudioCameraPresetId>('hero-34');
  const [stampCaption, setStampCaption] = useState(true);
  const [dockTab, setDockTab] = useState<DockTab>('finish');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [subjectMeta, setSubjectMeta] = useState<{ title: string; subtitle: string }>({
    title: carProfile?.name || 'Concept Studio',
    subtitle: 'Real-time PBR Studio Render',
  });

  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  // Persistent Three.js handles kept in refs so React state updates never recreate WebGLRenderer
  const studioRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    textures: StudioTexturePack;
    isSoftwareGl: boolean;
    keyLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    rimLight: THREE.DirectionalLight;
    fillLight: THREE.DirectionalLight;
    softboxLights: THREE.RectAreaLight[];
    floorMesh: THREE.Mesh;
    floorMat: THREE.MeshStandardMaterial;
    contactShadowMesh: THREE.Mesh;
    contactShadowMat: THREE.MeshBasicMaterial;
    subjectHolder: THREE.Group;
    currentBuilt: BuiltStudioSubject | null;
    transitionActive: boolean;
    lastTime: number;
    requestRender: () => void;
    disposeAll: () => void;
  } | null>(null);

  // Sync initialSubject and archetype whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setSubject(initialSubject);
      setCarArchetype(inferArchetypeFromCarAndCage(carProfile, cageInput));
      setDockTab(initialSubject === 'car-concept' ? 'car' : 'finish');
      setSavedNotice(null);
    }
  }, [isOpen, initialSubject, carProfile, cageInput]);

  // Keyboard shortcuts: Escape closes modal, H toggles bottom dock
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (
        (e.key === 'h' || e.key === 'H') &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        setDockCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const activeEnv = useMemo(
    () => STUDIO_ENVIRONMENT_PRESETS.find((e) => e.id === envId) ?? STUDIO_ENVIRONMENT_PRESETS[0],
    [envId]
  );

  // Initialize WebGLRenderer & studio scene once while modal is open
  useEffect(() => {
    if (!isOpen) return;
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(320, mount.clientWidth);
    const height = Math.max(240, mount.clientHeight);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e131b);
    scene.fog = new THREE.Fog(0x0e131b, 12, 36);

    // Mandatory Studio HDRI Environment (RoomEnvironment via PMREMGenerator)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.08, 120);
    camera.position.set(4.2, 2.1, 4.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.492;
    controls.minDistance = 1.1;
    controls.maxDistance = 18;
    controls.target.set(0, 0.65, 0);
    controls.update();

    // 3-Point Studio Lighting Rig + Softbox RectAreaLights (GPU only)
    const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.8);
    keyLight.position.set(6, 9, 7);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    const d = 4.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x9ec5ff, 0x1b2230, 0.85);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 2.0);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xcbd5e1, 0.9);
    fillLight.position.set(-5, 3, 6);
    scene.add(fillLight);

    const softboxLights: THREE.RectAreaLight[] = [];
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const topStrip = new THREE.RectAreaLight(0xffffff, 2.8, 6.5, 1.8);
      topStrip.position.set(0, 5.4, 0.5);
      topStrip.lookAt(0, 0.5, 0);
      scene.add(topStrip);

      const sideStrip = new THREE.RectAreaLight(0xdbeafe, 1.8, 5.5, 1.4);
      sideStrip.position.set(-4.5, 2.4, 2.2);
      sideStrip.lookAt(0, 0.7, 0);
      scene.add(sideStrip);
      softboxLights.push(topStrip, sideStrip);
    }

    const textures = createStudioTexturePack(
      isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy()
    );

    // Seamless circular studio floor disc
    const floorGeo = new THREE.CircleGeometry(28, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x171e29,
      roughness: 0.28,
      metalness: 0.22,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.002;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Contact shadow plane directly beneath hero subject
    const shadowPlaneGeo = new THREE.PlaneGeometry(1, 1);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const contactShadowMesh = new THREE.Mesh(shadowPlaneGeo, contactShadowMat);
    contactShadowMesh.position.y = 0.004;
    contactShadowMesh.scale.set(3.5, 1, 3.5);
    scene.add(contactShadowMesh);

    const subjectHolder = new THREE.Group();
    scene.add(subjectHolder);

    // On-demand coalesced rendering loop with software-WebGL fence pacing
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const st = studioRef.current;
        if (st) {
          const dt = Math.min(0.05, Math.max(0.001, (now - st.lastTime) / 1000));
          st.lastTime = now;

          if (st.transitionActive) {
            if (isSoftwareGl) {
              camera.position.copy(_camGoalPos);
              controls.target.copy(_camGoalTarget);
              st.transitionActive = false;
            } else {
              camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 7, dt);
              camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 7, dt);
              camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 7, dt);
              controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 7, dt);
              controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 7, dt);
              controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 7, dt);
              if (
                camera.position.distanceTo(_camGoalPos) < 0.015 &&
                controls.target.distanceTo(_camGoalTarget) < 0.015
              ) {
                camera.position.copy(_camGoalPos);
                controls.target.copy(_camGoalTarget);
                st.transitionActive = false;
              } else {
                renderDirty = true;
              }
            }
          }
          const damped = controls.update();
          if (damped && !isSoftwareGl) {
            renderDirty = true;
          }
        }
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const onControlStart = () => {
      if (studioRef.current) studioRef.current.transitionActive = false;
    };
    const onControlChange = () => requestRender();
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    const ro = new ResizeObserver(() => {
      if (disposed || !mount) return;
      const w = Math.max(320, mount.clientWidth);
      const h = Math.max(240, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      requestRender();
    });
    ro.observe(mount);

    const disposeAll = () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      if (studioRef.current?.currentBuilt) {
        studioRef.current.currentBuilt.dispose();
      }
      floorGeo.dispose();
      floorMat.dispose();
      shadowPlaneGeo.dispose();
      contactShadowMat.dispose();
      envTarget.dispose();
      textures.dispose();
      renderer.dispose();
      studioRef.current = null;
    };

    studioRef.current = {
      renderer,
      scene,
      camera,
      controls,
      textures,
      isSoftwareGl,
      keyLight,
      hemiLight,
      rimLight,
      fillLight,
      softboxLights,
      floorMesh,
      floorMat,
      contactShadowMesh,
      contactShadowMat,
      subjectHolder,
      currentBuilt: null,
      transitionActive: false,
      lastTime: performance.now(),
      requestRender,
      disposeAll,
    };

    requestRender();

    return () => {
      disposeAll();
    };
  }, [isOpen]);

  // Apply Environment & Lighting Preset changes smoothly
  useEffect(() => {
    const st = studioRef.current;
    if (!isOpen || !st) return;

    st.scene.background = new THREE.Color(activeEnv.bgColor);
    st.scene.fog = new THREE.Fog(activeEnv.fogColor, activeEnv.fogNear, activeEnv.fogFar);
    st.renderer.toneMappingExposure = activeEnv.exposure;

    st.keyLight.color.setHex(activeEnv.keyColor);
    st.keyLight.intensity = activeEnv.keyIntensity;
    st.keyLight.position.set(...activeEnv.keyPos);

    st.hemiLight.color.setHex(activeEnv.hemiSky);
    st.hemiLight.groundColor.setHex(activeEnv.hemiGround);
    st.hemiLight.intensity = activeEnv.hemiIntensity;

    st.rimLight.color.setHex(activeEnv.rimColor);
    st.rimLight.intensity = activeEnv.rimIntensity;
    st.rimLight.position.set(...activeEnv.rimPos);

    st.fillLight.color.setHex(activeEnv.fillColor);
    st.fillLight.intensity = activeEnv.fillIntensity;

    st.floorMat.color.setHex(activeEnv.floorColor);
    st.floorMat.roughness = activeEnv.floorRoughness;
    st.floorMat.metalness = activeEnv.floorMetalness;
    if (activeEnv.floorStyle === 'tarmac') {
      st.floorMat.map = st.textures.tarmacAlbedo;
      st.floorMat.bumpMap = st.textures.tarmacBump;
      st.floorMat.bumpScale = 0.03;
    } else if (activeEnv.floorStyle === 'epoxy') {
      st.floorMat.map = st.textures.epoxyAlbedo;
      st.floorMat.bumpMap = null;
      st.floorMat.bumpScale = 0;
    } else {
      st.floorMat.map = null;
      st.floorMat.bumpMap = null;
      st.floorMat.bumpScale = 0;
    }
    st.floorMat.needsUpdate = true;

    st.contactShadowMat.opacity = activeEnv.contactShadowOpacity;
    st.requestRender();
  }, [isOpen, activeEnv]);

  // Rebuild hero 3D subject when subject, finish, paint, or geometry changes
  useEffect(() => {
    const st = studioRef.current;
    if (!isOpen || !st) return;

    if (st.currentBuilt) {
      st.subjectHolder.remove(st.currentBuilt.group);
      st.currentBuilt.dispose();
      st.currentBuilt = null;
    }

    const built = buildStudioSubject(
      subject,
      {
        unit,
        carProfile,
        carArchetype,
        partFinish,
        carPaint,
        showRacingStripe,
        showShutLines,
        showInteriorPanels,
        escortGr4Kit,
        bodyOpacity,
        showCageInCar,
        cageInput,
        cageResult,
        tubeInput,
        tubeResult,
        bracketInput,
        bracketResult,
        sheetInput,
        sheetResult,
        rollingInput,
        rollingResult,
      },
      st.textures
    );

    st.subjectHolder.add(built.group);
    st.currentBuilt = built;
    st.contactShadowMesh.scale.set(built.shadowScaleX, 1, built.shadowScaleZ);
    setSubjectMeta({ title: built.title, subtitle: built.subtitle });

    if (!st.isSoftwareGl) {
      st.renderer.compile(st.scene, st.camera);
    }

    const presetCam = getStudioCameraPreset(
      cameraPreset,
      built.boundsRadius,
      built.centerY,
      subject
    );
    _camGoalPos.set(...presetCam.position);
    _camGoalTarget.set(...presetCam.target);
    st.transitionActive = true;
    st.lastTime = performance.now();
    st.requestRender();
  }, [
    isOpen,
    subject,
    unit,
    carProfile,
    carArchetype,
    partFinish,
    carPaint,
    showRacingStripe,
    showShutLines,
    showInteriorPanels,
    escortGr4Kit,
    bodyOpacity,
    showCageInCar,
    cageInput,
    cageResult,
    tubeInput,
    tubeResult,
    bracketInput,
    bracketResult,
    sheetInput,
    sheetResult,
    rollingInput,
    rollingResult,
    cameraPreset,
  ]);

  const applyCameraPreset = useCallback(
    (preset: StudioCameraPresetId) => {
      setCameraPreset(preset);
      const st = studioRef.current;
      if (!st || !st.currentBuilt) return;
      const cam = getStudioCameraPreset(
        preset,
        st.currentBuilt.boundsRadius,
        st.currentBuilt.centerY,
        subject
      );
      _camGoalPos.set(...cam.position);
      _camGoalTarget.set(...cam.target);
      st.transitionActive = true;
      st.lastTime = performance.now();
      st.requestRender();
    },
    [subject]
  );

  /** Render crisp high-resolution snapshot from WebGL canvas with optional editorial spec bar */
  const renderSnapshotDataUrl = useCallback(
    (format: 'png' | 'jpeg', scaleMult: number, includeCaption: boolean): string | null => {
      const st = studioRef.current;
      if (!st) return null;

      const origW = st.renderer.domElement.clientWidth || 1280;
      const origH = st.renderer.domElement.clientHeight || 720;
      const origPr = st.renderer.getPixelRatio();

      // Render fresh frame directly before readback (drawing buffer clears after presentation)
      const exportPr = st.isSoftwareGl ? 1 : Math.min(2.5, scaleMult);
      st.renderer.setPixelRatio(exportPr);
      st.renderer.setSize(origW, origH, false);
      st.renderer.render(st.scene, st.camera);

      const srcCanvas = st.renderer.domElement;
      const outCanvas = document.createElement('canvas');
      outCanvas.width = srcCanvas.width;
      outCanvas.height = srcCanvas.height;
      const ctx = outCanvas.getContext('2d');
      if (!ctx) {
        st.renderer.setPixelRatio(origPr);
        st.renderer.setSize(origW, origH, false);
        st.requestRender();
        return null;
      }

      ctx.drawImage(srcCanvas, 0, 0);

      if (includeCaption) {
        const barH = Math.max(44, Math.round(outCanvas.height * 0.085));
        const grad = ctx.createLinearGradient(0, outCanvas.height - barH * 1.6, 0, outCanvas.height);
        grad.addColorStop(0, 'rgba(10, 15, 25, 0)');
        grad.addColorStop(1, 'rgba(10, 15, 25, 0.82)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, outCanvas.height - barH * 1.6, outCanvas.width, barH * 1.6);

        const padX = Math.round(outCanvas.width * 0.025);
        const titleSize = Math.max(15, Math.round(outCanvas.height * 0.024));
        const subSize = Math.max(11, Math.round(outCanvas.height * 0.0155));

        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 ${titleSize}px "IBM Plex Sans", system-ui, sans-serif`;
        ctx.fillText(subjectMeta.title, padX, outCanvas.height - Math.round(barH * 0.56));

        ctx.fillStyle = '#cbd5e1';
        ctx.font = `500 ${subSize}px "IBM Plex Mono", monospace`;
        ctx.fillText(subjectMeta.subtitle, padX, outCanvas.height - Math.round(barH * 0.22));

        ctx.textAlign = 'right';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(
          `FORMMETAL CONCEPT STUDIO · ${activeEnv.label.toUpperCase()}`,
          outCanvas.width - padX,
          outCanvas.height - Math.round(barH * 0.22)
        );
      }

      const dataUrl =
        format === 'jpeg'
          ? outCanvas.toDataURL('image/jpeg', 0.88)
          : outCanvas.toDataURL('image/png');

      // Restore live viewport pixel ratio
      st.renderer.setPixelRatio(origPr);
      st.renderer.setSize(origW, origH, false);
      st.requestRender();

      return dataUrl;
    },
    [subjectMeta, activeEnv.label]
  );

  const handleDownloadPng = () => {
    const dataUrl = renderSnapshotDataUrl('png', 2, stampCaption);
    if (!dataUrl) return;
    const slug = `${subject}-${carProfile?.name || 'formmetal'}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${slug}-concept-photo.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setSavedNotice('HD Studio PNG downloaded');
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  const handleSaveToBuildPacketCover = () => {
    if (!onSaveCoverPhoto) return;
    // Save compact JPEG (1x) so localStorage stays lean while looking crisp on A4/Letter PDF covers
    const dataUrl = renderSnapshotDataUrl('jpeg', 1, false);
    if (!dataUrl) return;
    onSaveCoverPhoto(dataUrl, `${subjectMeta.title} — ${activeEnv.label}`);
    setSavedNotice('Saved as Build Packet Cover Photo');
    window.setTimeout(() => setSavedNotice(null), 3200);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col overflow-hidden">
      {/* Minimal Top Bar — never occludes the 3D hero viewport */}
      <div className="shrink-0 h-13 px-3 sm:px-5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <Camera className="w-4 h-4 text-blue-400" />
            <span className="text-sm font-bold text-white tracking-tight whitespace-nowrap">
              Concept Photo Studio
            </span>
          </div>
          <div className="hidden lg:flex items-center gap-1 border-l border-slate-700 pl-3">
            {SUBJECT_TABS.map((tab) => {
              const active = subject === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSubject(tab.id);
                    if (tab.id === 'car-concept') setDockTab('car');
                    else if (dockTab === 'car') setDockTab('finish');
                  }}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {savedNotice && (
            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 whitespace-nowrap">
              <Check className="w-3.5 h-3.5" />
              {savedNotice}
            </span>
          )}

          {onSaveCoverPhoto && (
            <button
              type="button"
              onClick={handleSaveToBuildPacketCover}
              title="Save this render to the active Car Profile for the Printable Workshop Build Packet PDF cover page"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden md:inline">Set as Build Packet Cover</span>
              <span className="md:hidden">Set Cover</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Capture HD PNG</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Concept Photo Studio"
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Subject Selector Strip */}
      <div className="lg:hidden shrink-0 px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center gap-1 overflow-x-auto">
        {SUBJECT_TABS.map((tab) => {
          const active = subject === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubject(tab.id)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'bg-blue-600 text-white' : 'text-slate-300 bg-slate-800/80'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Full-Bleed Unobstructed 3D Studio Viewport */}
      <div className="relative flex-1 min-h-0 w-full overflow-hidden">
        {/* Isolated WebGL Canvas Container */}
        <div ref={canvasMountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Minimal Top-Left Subject Title Overlay (No backdrop-blur over WebGL) */}
        <div
          className="pointer-events-none absolute top-3 left-3 px-3 py-1.5 rounded-md border border-slate-700/80"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
        >
          <div className="text-xs font-bold text-white leading-tight">{subjectMeta.title}</div>
          <div className="text-[11px] font-mono text-slate-300 leading-tight mt-0.5 tabular-nums">
            {subjectMeta.subtitle}
          </div>
        </div>

        {/* Collapsible Unified Bottom Control Dock (Zero Left/Right Viewport Occlusion) */}
        <div
          className="absolute left-1/2 -translate-x-1/2 bottom-4 z-20 flex flex-col items-center transition-transform duration-200"
          style={{ width: 'min(920px, 94vw)' }}
        >
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold text-slate-200 border border-b-0 border-slate-700 rounded-t-md cursor-pointer hover:text-white transition-colors"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.94)' }}
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Show Studio Controls (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Hide Controls (H)</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div
              className="w-full rounded-lg border border-slate-700/90 shadow-2xl px-3.5 py-2.5 text-slate-100"
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.94)' }}
            >
              {/* Dock Section Switcher + Quick Camera Angle Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-800">
                <div className="flex items-center gap-1">
                  {subject === 'car-concept' && (
                    <button
                      type="button"
                      onClick={() => setDockTab('car')}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                        dockTab === 'car'
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Car className="w-3.5 h-3.5" />
                      <span>Car & Body</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDockTab('finish')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                      dockTab === 'finish'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>{subject === 'car-concept' ? 'Cage Metal Finish' : 'Metal Finish'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDockTab('studio')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                      dockTab === 'studio'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Studio & Lighting</span>
                  </button>
                </div>

                {/* Cinematic Camera Presets */}
                <div className="flex items-center gap-1 flex-wrap">
                  {CAMERA_PRESETS.map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => applyCameraPreset(cam.id)}
                      className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                        cameraPreset === cam.id
                          ? 'border-blue-500 bg-blue-950 text-blue-200'
                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => applyCameraPreset('hero-34')}
                    title="Reset Camera"
                    className="p-1 text-slate-400 hover:text-white border border-slate-700 rounded bg-slate-900 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Dock Body: Car & Body Tab */}
              {dockTab === 'car' && subject === 'car-concept' && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    {/* Body Shell Archetype */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Body:
                      </span>
                      <select
                        value={carArchetype}
                        onChange={(e) => setCarArchetype(e.target.value as VehicleWireframeModel)}
                        className="text-xs font-semibold bg-slate-900 text-white border border-slate-700 rounded px-2 py-1 focus:outline-none focus:border-blue-500"
                      >
                        {VEHICLE_WIREFRAME_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.badge}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* X-Ray Cutaway / Body Opacity Slider */}
                    <div className="flex items-center gap-2">
                      <Layers className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      <span className="text-[11px] font-semibold text-slate-300 whitespace-nowrap">
                        Shell Cutaway:
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={Math.round(bodyOpacity * 100)}
                        onChange={(e) => setBodyOpacity(Number(e.target.value) / 100)}
                        className="w-28 accent-blue-500 cursor-pointer"
                      />
                      <span className="text-[11px] font-mono text-slate-300 w-9 tabular-nums">
                        {Math.round(bodyOpacity * 100)}%
                      </span>
                    </div>

                    {/* Quick Toggles */}
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-200 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={showCageInCar}
                        onChange={(e) => setShowCageInCar(e.target.checked)}
                        className="accent-blue-500"
                      />
                      <span>Live Rollcage</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-200 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={showRacingStripe}
                        onChange={(e) => setShowRacingStripe(e.target.checked)}
                        className="accent-blue-500"
                      />
                      <span>{carArchetype === 'escort-mk2' ? 'RS Side Stripe' : 'Works Stripes'}</span>
                    </label>
                    {(carArchetype === 'escort-mk2' || carArchetype === 'escort-mk1') && (
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-200 cursor-pointer whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={escortGr4Kit}
                          onChange={(e) => setEscortGr4Kit(e.target.checked)}
                          className="accent-blue-500"
                        />
                        <span>Gr.4 Wide Arches &amp; Cibies</span>
                      </label>
                    )}
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-200 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={showShutLines}
                        onChange={(e) => setShowShutLines(e.target.checked)}
                        className="accent-blue-500"
                      />
                      <span>Panel Lines</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-200 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={showInteriorPanels}
                        onChange={(e) => setShowInteriorPanels(e.target.checked)}
                        className="accent-blue-500"
                      />
                      <span>Interior Tub</span>
                    </label>
                  </div>

                  {/* Car Clearcoat Paint Swatches */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {CAR_PAINT_PRESETS.map((p) => {
                      const active = carPaint === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setCarPaint(p.id)}
                          className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'border-blue-400 bg-slate-800 text-white'
                              : 'border-slate-700/80 bg-slate-900/90 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-sm border border-white/30 shrink-0"
                            style={{ backgroundColor: p.swatch }}
                          />
                          <span>{p.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Dock Body: Part / Cage Metal Finish Tab */}
              {dockTab === 'finish' && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {PART_FINISH_PRESETS.map((f) => {
                    const active = partFinish === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setPartFinish(f.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-blue-400 bg-slate-800 text-white'
                            : 'border-slate-700/80 bg-slate-900/90 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-sm border border-white/30 shrink-0"
                          style={{ backgroundColor: f.swatch }}
                        />
                        <span>{f.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Dock Body: Studio Environment & Photo Export Settings */}
              {dockTab === 'studio' && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {STUDIO_ENVIRONMENT_PRESETS.map((env) => {
                      const active = envId === env.id;
                      return (
                        <button
                          key={env.id}
                          type="button"
                          onClick={() => setEnvId(env.id)}
                          className={`px-2.5 py-1.5 text-xs font-semibold rounded border transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'border-blue-400 bg-blue-950 text-blue-100'
                              : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {env.label}
                        </button>
                      );
                    })}
                  </div>

                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={stampCaption}
                      onChange={(e) => setStampCaption(e.target.checked)}
                      className="accent-blue-500"
                    />
                    <span>Include spec titlebar on PNG export</span>
                  </label>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
