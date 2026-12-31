import * as THREE from 'three';
import { EscortEnginePreset, EscortGearboxType } from '../types/engineering';
import {
  buildEscortLsFitment3D,
  EscortLsFitmentContext,
} from './escortLsFitment3d';

export interface EscortEnginePresetInfo {
  id: EscortEnginePreset;
  shortLabel: string;
  label: string;
  bellhousing: string;
  gearbox: string;
  summary: string;
}

export interface EscortGearboxOptionInfo {
  id: EscortGearboxType;
  shortLabel: string;
  label: string;
  speeds: number;
  pattern: string;
  torqueRating: string;
  topRatioLabel: string;
  tunnelFit: string;
  summary: string;
}

export type ResolvedEscortGearbox =
  | 'rocket'
  | 'type9'
  | 'bgh-type9'
  | 'zf-s5'
  | 'mx5-nc6'
  | 't5'
  | 'quaife-qbe60g';

export const ESCORT_GEARBOX_OPTIONS: EscortGearboxOptionInfo[] = [
  {
    id: 'matched-default',
    shortLabel: 'Matched Spec',
    label: 'Engine-Matched Default Gearbox',
    speeds: 5,
    pattern: 'Auto-Matched',
    torqueRating: 'Per Engine',
    topRatioLabel: 'Auto',
    tunnelFit: 'Per Engine Spec',
    summary: 'Uses each engine preset’s standard paired Ford / motorsport gearbox.',
  },
  {
    id: 'type-e-rocket',
    shortLabel: 'Type-E Rocket 4-Spd',
    label: 'Ford Type-E "Rocket" 4-Speed Heavy-Duty',
    speeds: 4,
    pattern: '4-Spd H-Pattern',
    torqueRating: '210 lb-ft',
    topRatioLabel: '1.00 Direct',
    tunnelFit: 'Drops Straight into Gr.4 Tunnel',
    summary: 'Slim period-correct iron 4-speed close-ratio box; lightest & narrowest Escort fit.',
  },
  {
    id: 'type-9-5spd',
    shortLabel: 'Ford Type-9 5-Spd',
    label: 'Ford Sierra Type-9 5-Speed',
    speeds: 5,
    pattern: '5-Spd H-Pattern',
    torqueRating: '195 lb-ft',
    topRatioLabel: '0.82 Overdrive',
    tunnelFit: 'Clears Gr.4 Tunnel (Shifter Rear)',
    summary: 'Go-to RWD conversion 5-speed with huge Retroford/Burton bellhousing support.',
  },
  {
    id: 'bgh-type9-hd',
    shortLabel: 'BGH HD Type-9 5-Spd',
    label: 'BGH E6/E7/E8 Heavy-Duty 5-Speed (3rd-Gen Helical · E8 HD 3rd/4th Synchro)',
    speeds: 5,
    pattern: '5-Spd Close-Ratio',
    torqueRating: '220–250 lb-ft (260–280 bhp)',
    topRatioLabel: '0.82–0.89 OD',
    tunnelFit: 'Clears Gr.4 Tunnel (Alloy Lid)',
    summary:
      'BGH Geartech large-roller laygear & lube-modded Type-9 (E6 2.75 1st · E7/E8 2.66/2.75 1st · E8 HD 3rd/4th synchro).',
  },
  {
    id: 'zf-s5-18-3',
    shortLabel: 'ZF S5-18/3 Dog-Leg',
    label: 'ZF S5-18/3 Works Group 4 5-Speed Dog-Leg',
    speeds: 5,
    pattern: '5-Spd Dog-Leg H',
    torqueRating: '280 lb-ft',
    topRatioLabel: '1.00 Direct',
    tunnelFit: 'Fits Gr.4 Works Tunnel',
    summary: 'Homologated Group 4 rally transmission with finned split alloy case & 1:1 5th.',
  },
  {
    id: 'mx5-nc-6spd',
    shortLabel: 'Mazda NC 6-Spd',
    label: 'Mazda MX-5 NC (AZ6) 6-Speed Vertical Kit',
    speeds: 6,
    pattern: '6-Spd Short-Throw H',
    torqueRating: '285 lb-ft',
    topRatioLabel: '0.843 Overdrive',
    tunnelFit: 'Tight Gr.4 Cheeks (Wide/Auto Tunnel Ideal)',
    summary: 'Modern compact 6-speed via 30 mm CNC vertical adapter plate; crisp shift & 6th cruise.',
  },
  {
    id: 'borgwarner-t5',
    shortLabel: 'BorgWarner T5 5-Spd',
    label: 'BorgWarner / Tremec T5 World-Class 5-Speed',
    speeds: 5,
    pattern: '5-Spd H-Pattern',
    torqueRating: '330+ lb-ft',
    topRatioLabel: '0.80 Overdrive',
    tunnelFit: 'Clashes Gr.4 Tunnel Roof (+85 mm Mod)',
    summary: 'High-torque YB/V8 box requiring raised forward tunnel spine & widened bell mouth.',
  },
  {
    id: 'quaife-qbe60g-6seq',
    shortLabel: 'Quaife QBE60G 6-Seq',
    label: 'Quaife QBE60G 6-Speed Inline Sequential',
    speeds: 6,
    pattern: '6-Spd Drum Sequential',
    torqueRating: '375–500 bhp',
    topRatioLabel: '1.00 Direct / 0.889 OD',
    tunnelFit: 'Fits Standard Gr.4 Tunnel (80 mm Centers)',
    summary: 'High-end billet/ribbed alloy 6-speed dog sequential on Ford Type-9 pattern.',
  },
];

export function resolveEscortGearboxType(
  preset: EscortEnginePreset,
  gearboxOption: EscortGearboxType = 'matched-default'
): ResolvedEscortGearbox {
  if (gearboxOption && gearboxOption !== 'matched-default') {
    switch (gearboxOption) {
      case 'type-e-rocket':
        return 'rocket';
      case 'type-9-5spd':
        return 'type9';
      case 'bgh-type9-hd':
        return 'bgh-type9';
      case 'zf-s5-18-3':
        return 'zf-s5';
      case 'mx5-nc-6spd':
        return 'mx5-nc6';
      case 'borgwarner-t5':
        return 't5';
      case 'quaife-qbe60g-6seq':
        return 'quaife-qbe60g';
    }
  }
  switch (preset) {
    case 'ford-xflow-rocket':
      return 'rocket';
    case 'ford-pinto-t9':
    case 'ford-zetec-t9':
    case 'vauxhall-c20xe-t9':
    case 'ford-ecoboost-10-i3':
    case 'rover-k18-t9':
    case 'rover-k19-vhpd-t9':
      return 'type9';
    case 'ford-st170-t9':
    case 'ford-duratec-20-t9':
      return 'bgh-type9';
    case 'ford-bda-zf':
      return 'zf-s5';
    case 'ford-duratec-nc6':
    case 'ford-ecoboost-23-i4':
      return 'mx5-nc6';
    case 'ford-millington-qbe60g':
      return 'quaife-qbe60g';
    case 'ford-yb-t5':
    case 'vag-18t-t5':
    case 'vag-20t-ea888-t5':
    case 'gm-ls-60-t5':
      return 't5';
    case 'none':
    default:
      return 'rocket';
  }
}

export const ESCORT_ENGINE_PRESET_OPTIONS: EscortEnginePresetInfo[] = [
  {
    id: 'none',
    shortLabel: 'Chassis Only',
    label: 'Empty Bay (Chassis Only)',
    bellhousing: 'None',
    gearbox: 'None',
    summary: 'Bare Group 4 bodyshell, WCXM, sump guard & tunnel.',
  },
  {
    id: 'ford-xflow-rocket',
    shortLabel: 'Ford X-Flow + Rocket',
    label: 'Ford Crossflow 1.6/1.7 + Type-E Rocket 4-Spd',
    bellhousing: 'Ford Kent Cast Bellhousing (RH Starter)',
    gearbox: 'Ford Type-E "Rocket" 4-Speed',
    summary: 'RH twin Webers, LH 4-1 header, factory-era clear fitment.',
  },
  {
    id: 'ford-pinto-t9',
    shortLabel: 'Ford Pinto + Type-9',
    label: 'Ford Pinto 2.0 OHC + Type-9 5-Spd',
    bellhousing: 'Ford RS2000 Cast-Alloy Bellhousing',
    gearbox: 'Ford Type-9 5-Speed',
    summary: 'LH twin Webers, RH 4-2-1 exhaust (tight near RHD column), RS2000 sump.',
  },
  {
    id: 'ford-bda-zf',
    shortLabel: 'Cosworth BDA + ZF',
    label: 'Ford/Cosworth BDA 16V + ZF S5-18/3 5-Spd',
    bellhousing: 'Group 4 Alloy Dry-Sump Bellhousing',
    gearbox: 'ZF S5-18/3 5-Speed Dog-Leg',
    summary: 'Twin-cam 16V, RH 48 DCOEs, dry-sump pan, period Gr.4 works spec.',
  },
  {
    id: 'ford-yb-t5',
    shortLabel: 'Cosworth YB + T5',
    label: 'Ford Cosworth YB 16V Turbo + T5 5-Spd',
    bellhousing: 'Cosworth YB-to-T5 Cast-Alloy Bellhousing',
    gearbox: 'BorgWarner T5 (2WD) 5-Speed',
    summary: 'RH plenum, LH T3 turbo, front-mount intercooler & twin-fan radiator; T5 tunnel clash.',
  },
  {
    id: 'ford-zetec-t9',
    shortLabel: 'Zetec 2.0 + Type-9',
    label: 'Ford Zetec-E 2.0 Blacktop 16V + Type-9 5-Spd',
    bellhousing: 'Retroford/Zetec-to-Ford Alloy Bellhousing (LH Starter)',
    gearbox: 'Ford Type-9 5-Speed',
    summary: 'LH twin Webers/ITBs, RH 4-2-1 header (tight on RHD shaft), rear water rail & RWD sump.',
  },
  {
    id: 'ford-st170-t9',
    shortLabel: 'Focus ST170 + BGH T9',
    label: 'Ford Focus ST170 (2.0 VVT) + BGH HD Type-9',
    bellhousing: 'Zetec/ST170-to-Ford Alloy Bellhousing (LH Starter)',
    gearbox: 'BGH Heavy-Duty Close-Ratio Type-9 5-Speed',
    summary: 'VVT phaser head, LH 45 mm Jenvey ITBs, RH 4-2-1 header, water rail & RWD sump.',
  },
  {
    id: 'ford-duratec-20-t9',
    shortLabel: 'Duratec HE 2.0 + BGH T9',
    label: 'Ford Duratec HE 2.0L (1,999 cc) + BGH HD Type-9',
    bellhousing: 'Duratec-to-Ford Type-9 Alloy Bellhousing (LH Starter)',
    gearbox: 'BGH Heavy-Duty Close-Ratio Type-9 5-Speed',
    summary: '1,999 cc (87.5×83.1 mm), all-alloy (-20 kg), RH ITBs, LH 4-2-1 exhaust (RHD clear), Raceline water rail & shallow RWD sump.',
  },
  {
    id: 'ford-duratec-nc6',
    shortLabel: 'Duratec 2.3 + NC 6-Spd',
    label: 'Ford Duratec HE 2.0/2.3 Alloy + MX-5 NC 6-Spd',
    bellhousing: 'CNC 30 mm Vertical Adapter + Integrated NC Bellhousing',
    gearbox: 'Mazda MX-5 NC (AZ6) 6-Speed Vertical Kit',
    summary: 'All-alloy (-20 kg), RH ITBs, LH 4-2-1 exhaust (clear of RHD column), side water rail.',
  },
  {
    id: 'ford-ecoboost-10-i3',
    shortLabel: 'EcoBoost 1.0 I3 + T9',
    label: 'Ford 1.0L EcoBoost I3 (Fox) + Type-9 5-Spd',
    bellhousing: 'Custom CNC Adapter Plate (Fox I3 pattern — no OEM RWD bell)',
    gearbox: 'Ford Type-9 5-Speed',
    summary: '999 cc (71.9×82 mm), 86–97 kg dry, bare 472×612×679 mm. Pre-2018 wet-belt rotated: LH turbo/exhaust (RHD clear), RH intake.',
  },
  {
    id: 'ford-ecoboost-23-i4',
    shortLabel: 'EcoBoost 2.3 I4 + NC6',
    label: 'Ford 2.3L EcoBoost I4 + MX-5 NC 6-Spd',
    bellhousing: 'Duratec/MZR Pattern · CNC 30 mm Vertical Adapter + NC Bellhousing',
    gearbox: 'Mazda MX-5 NC (AZ6) 6-Speed Vertical Kit',
    summary: '2,261 cc (87.5×94 mm; 2.0L shares block), ~140–145 kg dry, 643×665×746 mm dressed. Mustang RWD: RH turbo (tight RHD col.), LH intake.',
  },
  {
    id: 'ford-millington-qbe60g',
    shortLabel: 'Millington + Quaife 6-Seq',
    label: 'Millington Diamond 2.5 Alloy + Quaife QBE60G 6-Seq',
    bellhousing: 'Grp4 Millington-to-Ford Alloy Bellhousing (Concentric Slave)',
    gearbox: 'Quaife QBE60G 6-Speed Inline Sequential (80 mm Centers)',
    summary: 'All-alloy Gr.4 rally engine, RH slide-throttle ITBs, LH header, dry sump & 6-spd sequential.',
  },
  {
    id: 'rover-k18-t9',
    shortLabel: 'Rover K-Series 1.8 + T9',
    label: 'Rover K-Series 1.8 (VVC / R400) + Type-9 5-Spd',
    bellhousing: 'Caterham / RWD K-Series-to-Type-9 Bellhousing (Long Input / Tank Option)',
    gearbox: 'Ford Type-9 5-Speed',
    summary: '1,796 cc (80.0×89.3 mm), ~93–110 kg dry (all-alloy), 550–600×500–530×600 mm. Caterham RHD layout: LH 4-2-1 exhaust (RHD clear), RH ITBs.',
  },
  {
    id: 'rover-k19-vhpd-t9',
    shortLabel: 'K-Series 1.9 VHPD (218 bhp)',
    label: 'Custom K-Series 1.9 (Scholar EVO 4 · VHPD · Twin Jenvey DTH · 218 bhp @ 8,000 rpm)',
    bellhousing: 'Caterham / RWD K-Series-to-Type-9 Dry-Sump Bellhousing (BGH / QBE60G advised)',
    gearbox: 'Ford Type-9 5-Speed (BGH HD / Quaife 6-Seq recommended)',
    summary: '1,909.4 cc (82.5×89.3 mm), 218 bhp (162.6 kW) @ 8,000 rpm (114.2 bhp/L, 143.1 lb-ft / 194.0 N·m, 23.81 m/s mean piston speed). VHPD head (31.5/27.0 mm valves), Twin Jenvey 45 mm DTH (RH), LH 4-2-1 2.5" exhaust.',
  },
  {
    id: 'vauxhall-c20xe-t9',
    shortLabel: 'C20XE Redtop + Type-9',
    label: 'Vauxhall C20XE 2.0 16V + Type-9 5-Spd',
    bellhousing: '7° Upright C20XE-to-Ford Alloy Bellhousing',
    gearbox: 'Ford Type-9 5-Speed',
    summary: 'RH Jenvey/Webers, LH exhaust, rear dizzy bulkhead clash warning.',
  },
  {
    id: 'vag-18t-t5',
    shortLabel: 'VAG 1.8T 20V + T5',
    label: 'VAG 1.8T 20V (EA113 058/06A) + BorgWarner T5',
    bellhousing: 'RWD Motorsport VAG-to-T5 Alloy (190 mm / 7.48 in, 0° upright)',
    gearbox: 'BorgWarner T5 (2WD Sierra Cosworth 5-Spd)',
    summary: '1,781 cc (81.0×86.4 mm, 88 mm pitch, 220 mm deck), ~145–150 kg dressed, 7,300 rpm check (6,800 cut + 500). Est. outer dims; RH turbo vs RHD col.; needs raised T5 tunnel.',
  },
  {
    id: 'vag-20t-ea888-t5',
    shortLabel: 'VAG 2.0T EA888 + T5',
    label: 'VAG 2.0T EA888 Gen 2 (CCZB/CDNC) + BorgWarner T5',
    bellhousing: 'Custom EA888-to-T5 Adapter/Bellhousing Req. (190 mm nom.)',
    gearbox: 'BorgWarner T5 (2WD Sierra Cosworth 5-Spd)',
    summary: '1,984 cc (82.5×92.8 mm, 88 mm pitch, 220 mm deck), ~132–148 kg dressed, 7,300 rpm check (6,800 cut + 500). Est. outer dims; RH turbo vs RHD col.; raised T5 tunnel & 265–300 lb-ft limit.',
  },
  {
    id: 'gm-ls-60-t5',
    shortLabel: '6.0L LS + T5',
    label: '6.0L GM LS V8 + Tremec T5 5-Spd',
    bellhousing: 'LS-to-T5 QuickTime/Cast Bellhousing',
    gearbox: 'Tremec T5 5-Speed',
    summary: 'V8 swap study with strut brace, tunnel, sump, RHD & twin pusher fan checks.',
  },
];

function addHighlightBox(
  group: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  fillMat: THREE.Material,
  edgeMat: THREE.Material,
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number
) {
  const boxGeo = trackGeo(new THREE.BoxGeometry(sx, sy, sz));
  const mesh = new THREE.Mesh(boxGeo, fillMat);
  mesh.position.set(cx, cy, cz);
  const edges = new THREE.LineSegments(
    trackGeo(new THREE.EdgesGeometry(boxGeo)),
    edgeMat
  );
  edges.position.set(cx, cy, cz);
  group.add(mesh, edges);
}

export function buildEscortEngineMockup3D(
  preset: EscortEnginePreset,
  ctx: EscortLsFitmentContext
): void {
  if (preset === 'none') return;

  const {
    cageRoot,
    rideHeightMm,
    frontAxleX,
    bulkheadX,
    hasFullExhaust = false,
    gearboxOption = 'matched-default',
    isSoftwareGl,
    disposableGeos,
    disposableMats,
    matBracketSteel,
    matBilletSilver,
    matChrome,
    matAxleCase,
  } = ctx;

  const resolvedGearbox = resolveEscortGearboxType(preset, gearboxOption);

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // Distinct PBR materials
  const matIronBlock = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.58,
      roughness: 0.56,
    })
  );
  const matFordBlue = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      metalness: 0.32,
      roughness: 0.42,
    })
  );
  const matCastAlloy = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.78,
      roughness: 0.36,
    })
  );
  const matGearboxAlloy = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa8b3c2,
      metalness: 0.74,
      roughness: 0.34,
    })
  );
  const matRedCover = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.22,
      roughness: 0.48,
    })
  );
  const matDarkPlastic = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.08,
      roughness: 0.76,
    })
  );
  const matBrass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.85,
      roughness: 0.25,
    })
  );
  const matHeaderStainless = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc29b61,
      metalness: 0.88,
      roughness: 0.24,
    })
  );
  const matTurboHot = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x785546,
      metalness: 0.65,
      roughness: 0.48,
    })
  );
  const matSiliconeBlue = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      metalness: 0.08,
      roughness: 0.46,
    })
  );
  const matClashRed = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.25,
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
  const crankY = floorY + 185;
  const firewallX = bulkheadX + 45; // 1045

  const engineGroup = new THREE.Group();
  cageRoot.add(engineGroup);

  const addMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    parent: THREE.Object3D = engineGroup
  ) => {
    const mesh = new THREE.Mesh(trackGeo(geo), mat);
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = !isSoftwareGl;
    parent.add(mesh);
    return mesh;
  };

  // Helper: Competition Alloy Radiator + Folded Alloy Fan Cowl + Electric Cooling Fan(s)
  //         + Upper/Lower Silicone Coolant Hoses + Optional Front-Mount Intercooler & Boost Pipes
  const addCoolingAndChargePackage = (cfg: {
    radX: number;
    radW: number;
    radH: number;
    radBotY: number;
    fanMode: 'single-puller' | 'twin-puller' | 'twin-pusher';
    upperTarget: THREE.Vector3;
    lowerTarget: THREE.Vector3;
    intercooler?: {
      icX: number;
      icW: number;
      icH: number;
      icBotY: number;
      compressorOut: THREE.Vector3;
      throttleIn: THREE.Vector3;
      pipeRadius?: number;
    };
  }) => {
    const matRadCore = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.78,
        roughness: 0.46,
      })
    );
    const matRadTank = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.86,
        roughness: 0.25,
      })
    );
    const matShroudAlloy = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.82,
        roughness: 0.32,
      })
    );

    const { radX, radW, radH, radBotY, fanMode, upperTarget, lowerTarget, intercooler } = cfg;
    const radCenterY = radBotY + radH * 0.5;
    const radTopY = radBotY + radH;
    const coreThick = 54;

    // 1. Alloy Radiator Core + Horizontal Fin Ribs + TIG End Tanks + Header Rails
    const core = addMesh(new THREE.BoxGeometry(coreThick, radH, radW), matRadCore);
    core.name = 'escort-radiator-core';
    core.position.set(radX, radCenterY, 0);

    for (let i = -2; i <= 2; i++) {
      const finBar = addMesh(new THREE.BoxGeometry(coreThick + 3, 4, radW - 8), matCastAlloy);
      finBar.name = `escort-radiator-fin-${i + 2}`;
      finBar.position.set(radX, radCenterY + i * (radH * 0.17), 0);
    }

    // Welded Left/Right Side End Tanks (fit cleanly inside ±349 mm inner front chassis rails)
    for (const s of [1, -1] as const) {
      const side = s === 1 ? 'right' : 'left';
      const tank = addMesh(new THREE.BoxGeometry(64, radH + 14, 34), matRadTank);
      tank.name = `escort-radiator-tank-${side}`;
      tank.position.set(radX, radCenterY, s * (radW * 0.5 + 17));

      // Lower chassis-rail rubber-bushed mount bracket + upper slam-panel tie bracket
      // Upper tie stays compact (radX - 20 .. radX + 36) so it clears both front grille and FMIC cores
      const botFoot = addMesh(new THREE.BoxGeometry(72, 16, 48), matBracketSteel);
      botFoot.name = `escort-radiator-mount-${side}`;
      botFoot.position.set(radX, radBotY - 8, s * (radW * 0.5 + 22));
      const topTie = addMesh(new THREE.BoxGeometry(56, 10, 28), matBracketSteel);
      topTie.name = `escort-radiator-top-tie-${side}`;
      topTie.position.set(radX + 8, radTopY + 10, s * (radW * 0.5 + 12));
    }

    const topHeader = addMesh(new THREE.BoxGeometry(62, 14, radW + 68), matRadTank);
    topHeader.name = 'escort-radiator-top-header';
    topHeader.position.set(radX, radTopY + 7, 0);
    const botHeader = addMesh(new THREE.BoxGeometry(62, 14, radW + 68), matRadTank);
    botHeader.name = 'escort-radiator-bot-header';
    botHeader.position.set(radX, radBotY - 7, 0);

    // Billet Filler Neck & Anodized Pressure Cap on RH (+Z) Upper End Tank
    const neck = addMesh(new THREE.CylinderGeometry(20, 22, 26, 16), matBilletSilver);
    neck.name = 'escort-radiator-filler-neck';
    neck.position.set(radX, radTopY + 20, radW * 0.5 + 16);
    const cap = addMesh(new THREE.CylinderGeometry(25, 25, 10, 16), matBrass);
    cap.name = 'escort-radiator-filler-cap';
    cap.position.set(radX, radTopY + 35, radW * 0.5 + 16);

    // 2. Folded Alloy Fan Cowl & Electric Cooling Fan(s) (Rear Puller vs Front Slim Pusher)
    const isPusher = fanMode === 'twin-pusher';
    const cowlSign = isPusher ? 1 : -1;
    const cowlDepth = 26;
    const cowlCenterX = radX + cowlSign * (coreThick * 0.5 + cowlDepth * 0.5);
    const fanFaceX = radX + cowlSign * (coreThick * 0.5 + cowlDepth + 10);

    // Cowl plenum tray + pressed perimeter flange lips
    const cowlW = radW - 14;
    const cowlH = radH - 14;
    const cowlTopLip = addMesh(new THREE.BoxGeometry(cowlDepth, 18, cowlW), matShroudAlloy);
    cowlTopLip.position.set(cowlCenterX, radTopY - 16, 0);
    const cowlBotLip = addMesh(new THREE.BoxGeometry(cowlDepth, 18, cowlW), matShroudAlloy);
    cowlBotLip.position.set(cowlCenterX, radBotY + 16, 0);
    for (const s of [1, -1] as const) {
      const sideLip = addMesh(new THREE.BoxGeometry(cowlDepth, cowlH, 18), matShroudAlloy);
      sideLip.position.set(cowlCenterX, radCenterY, s * (cowlW * 0.5 - 9));
    }
    const cowlShape = new THREE.Shape();
    cowlShape.moveTo(-cowlW * 0.5, -cowlH * 0.5);
    cowlShape.lineTo(cowlW * 0.5, -cowlH * 0.5);
    cowlShape.lineTo(cowlW * 0.5, cowlH * 0.5);
    cowlShape.lineTo(-cowlW * 0.5, cowlH * 0.5);
    cowlShape.closePath();

    const holeSpecs =
      fanMode === 'single-puller'
        ? [{ z: 0, r: 144 }]
        : [
            { z: -136, r: 122 },
            { z: 136, r: 122 },
          ];
    for (const h of holeSpecs) {
      const hole = new THREE.Path();
      hole.absarc(h.z, 0, h.r, 0, Math.PI * 2, true);
      cowlShape.holes.push(hole);
    }

    const cowlPlateGeo = new THREE.ExtrudeGeometry(cowlShape, {
      depth: 4,
      bevelEnabled: false,
    });
    cowlPlateGeo.rotateY(Math.PI * 0.5);
    const cowlPlate = addMesh(cowlPlateGeo, matShroudAlloy);
    cowlPlate.name = 'escort-radiator-fan-cowl';
    cowlPlate.position.set(
      cowlCenterX + cowlSign * (cowlDepth * 0.5 - 2) - 2,
      radCenterY,
      0
    );

    const addElectricFan = (centerZ: number, fanRadius: number, idx: number) => {
      const fanGrp = new THREE.Group();
      fanGrp.name = `escort-cooling-fan-${idx}`;
      fanGrp.position.set(fanFaceX, radCenterY, centerZ);

      // Outer fan shroud bezel ring
      const ringGeo = trackGeo(new THREE.TorusGeometry(fanRadius, 9, 10, 28));
      ringGeo.rotateY(Math.PI * 0.5);
      const ring = new THREE.Mesh(ringGeo, matDarkPlastic);
      fanGrp.add(ring);

      // Central brushless fan motor hub
      const hub = addMesh(new THREE.CylinderGeometry(38, 40, 26, 16), matDarkPlastic, fanGrp);
      hub.rotation.z = Math.PI * 0.5;
      const motorCap = addMesh(new THREE.CylinderGeometry(24, 24, 30, 14), matBilletSilver, fanGrp);
      motorCap.rotation.z = Math.PI * 0.5;

      // 4 Radial Stator Struts
      for (let st = 0; st < 4; st++) {
        const strut = addMesh(new THREE.BoxGeometry(8, fanRadius * 1.92, 9), matDarkPlastic, fanGrp);
        strut.rotation.x = (st / 4) * Math.PI;
        strut.position.x = -cowlSign * 8;
      }

      // 7 Pitched Curved Cooling Fan Blades
      for (let b = 0; b < 7; b++) {
        const bladePivot = new THREE.Group();
        bladePivot.rotation.x = (b / 7) * Math.PI * 2;
        const blade = addMesh(
          new THREE.BoxGeometry(12, fanRadius * 0.68, 24),
          matDarkPlastic,
          bladePivot
        );
        blade.position.y = fanRadius * 0.52;
        blade.rotation.y = 0.46;
        fanGrp.add(bladePivot);
      }
      engineGroup.add(fanGrp);
    };

    if (fanMode === 'single-puller') {
      // Single 12" (304 mm OD) High-Flow Electric Puller Fan
      addElectricFan(0, 148, 0);
    } else {
      // Twin 10.5" (264 mm OD) Slim Electric Fans side-by-side
      addElectricFan(-136, 126, 0);
      addElectricFan(136, 126, 1);
    }

    // 3. Upper & Lower Molded Coolant Hoses + Stainless Clamps
    const upRadPort = new THREE.Vector3(radX - 24, radTopY - 40, radW * 0.5 + 10);
    const upMid1 = new THREE.Vector3(radX - 88, radTopY - 30, radW * 0.5 - 20);
    const upMid2 = new THREE.Vector3(
      (upRadPort.x + upperTarget.x) * 0.5,
      Math.max(upRadPort.y, upperTarget.y) + 18,
      upperTarget.z + 45
    );
    const upCurve = new THREE.CatmullRomCurve3([upRadPort, upMid1, upMid2, upperTarget]);
    addMesh(new THREE.TubeGeometry(upCurve, 20, 17, 10, false), matDarkPlastic);

    const lowRadPort = new THREE.Vector3(radX - 24, radBotY + 42, -(radW * 0.5 + 10));
    const lowMid1 = new THREE.Vector3(radX - 88, radBotY + 42, -(radW * 0.5 - 30));
    const lowMid2 = new THREE.Vector3(
      (lowRadPort.x + lowerTarget.x) * 0.5,
      (lowRadPort.y + lowerTarget.y) * 0.5 - 12,
      lowerTarget.z - 45
    );
    const lowCurve = new THREE.CatmullRomCurve3([lowRadPort, lowMid1, lowMid2, lowerTarget]);
    addMesh(new THREE.TubeGeometry(lowCurve, 20, 18, 10, false), matDarkPlastic);

    // Stainless hose clamp collars at radiator spigots
    for (const pt of [upRadPort, lowRadPort]) {
      const clamp = addMesh(new THREE.CylinderGeometry(20, 20, 12, 12), matChrome);
      clamp.rotation.z = Math.PI * 0.5;
      clamp.position.set(pt.x - 10, pt.y, pt.z);
    }

    // 4. Optional RS500-Spec Front-Mount Intercooler + 63 mm Alloy Boost Pipes (Forced Induction)
    if (intercooler) {
      const { icX, icW, icH, icBotY, compressorOut, throttleIn } = intercooler;
      const icCenterY = icBotY + icH * 0.5;
      const icThick = 64;

      // Bar-and-plate alloy core
      const icCore = addMesh(new THREE.BoxGeometry(icThick, icH, icW), matRadCore);
      icCore.name = 'escort-intercooler-core';
      icCore.position.set(icX, icCenterY, 0);

      for (let r = -2; r <= 2; r++) {
        const bar = addMesh(new THREE.BoxGeometry(icThick + 3, 5, icW - 6), matRadTank);
        bar.name = `escort-intercooler-bar-${r + 2}`;
        bar.position.set(icX, icCenterY + r * (icH * 0.18), 0);
      }

      // Tapered welded cast-alloy end tanks (fit cleanly inside ±349 mm chassis rails)
      for (const s of [1, -1] as const) {
        const side = s === 1 ? 'right' : 'left';
        const icTank = addMesh(new THREE.BoxGeometry(icThick - 4, icH + 10, 44), matRadTank);
        icTank.name = `escort-intercooler-tank-${side}`;
        icTank.position.set(icX, icCenterY, s * (icW * 0.5 + 22));

        const icStay = addMesh(new THREE.BoxGeometry(92, 12, 24), matBracketSteel);
        icStay.name = `escort-intercooler-stay-${side}`;
        icStay.position.set(icX - 42, icBotY + icH + 8, s * (icW * 0.5 + 16));
      }

      // Hot-side Boost Pipe: Compressor Scroll Outlet -> Same-Side Intercooler Tank
      const { pipeRadius = 28 } = intercooler;
      const hotSideSign = compressorOut.z >= 0 ? 1 : -1;
      const coldSideSign = throttleIn.z >= 0 ? 1 : -1;

      const hotInlet = new THREE.Vector3(icX - 18, icCenterY - 22, hotSideSign * (icW * 0.5 + 42));
      const hotPts = [
        compressorOut.clone(),
        new THREE.Vector3(compressorOut.x + 85, compressorOut.y - 24, hotSideSign * 314),
        new THREE.Vector3(compressorOut.x + 260, compressorOut.y - 12, hotSideSign * 320),
        new THREE.Vector3(radX, icCenterY - 24, hotSideSign * 322),
        hotInlet,
      ];
      const hotCurve = new THREE.CatmullRomCurve3(hotPts);
      addMesh(new THREE.TubeGeometry(hotCurve, 28, pipeRadius, 12, false), matBilletSilver);

      // Cold-side Boost Pipe: Opposite-Side Intercooler Tank -> Throttle Body
      const coldOutlet = new THREE.Vector3(icX - 18, icCenterY + 24, coldSideSign * (icW * 0.5 + 42));
      const coldPts = [
        coldOutlet,
        new THREE.Vector3(radX, icCenterY + 54, coldSideSign * 326),
        new THREE.Vector3(throttleIn.x + 115, throttleIn.y - 12, coldSideSign * 285),
        throttleIn.clone(),
      ];
      const coldCurve = new THREE.CatmullRomCurve3(coldPts);
      addMesh(new THREE.TubeGeometry(coldCurve, 26, pipeRadius, 12, false), matBilletSilver);

      // Blue silicone joiner sleeves at intercooler tanks, tangential compressor outlet & throttle body
      for (const [pt, rotZ] of [
        [hotInlet, Math.PI * 0.5],
        [coldOutlet, Math.PI * 0.5],
        [compressorOut, 0.25],
        [throttleIn, Math.PI * 0.5],
      ] as Array<[THREE.Vector3, number]>) {
        const sleeve = addMesh(
          new THREE.CylinderGeometry(pipeRadius + 4, pipeRadius + 4, 52, 14),
          matSiliconeBlue
        );
        sleeve.rotation.z = rotZ;
        sleeve.position.copy(pt);
      }

      // Tight Amber Callout: FMIC Core & Cold-Side Boost Pipe vs Front Slam Panel / Grille
      addHighlightBox(
        engineGroup,
        trackGeo,
        matTightAmber,
        matClashLineAmber,
        icX,
        icCenterY,
        0,
        74,
        icH + 22,
        icW + 96
      );
    }
  };

  if (preset === 'gm-ls-60-t5') {
    buildEscortLsFitment3D(ctx);
    addCoolingAndChargePackage({
      radX: frontAxleX + 472, // 1,872 mm: slim twin-pusher cap @ 1,950 mm (25 mm behind Mk2 grille); +72 mm clear of LS pulleys
      radW: 585,
      radH: 355,
      radBotY: floorY + 195,
      fanMode: 'twin-pusher',
      upperTarget: new THREE.Vector3(frontAxleX + 314, crankY + 185, 70),
      lowerTarget: new THREE.Vector3(frontAxleX + 314, crankY + 115, -75),
    });
    return;
  }

  // Helper: Steel Engine Mount Arms & Isolator Pads bridging block sides (x=frontAxleX) to WCXM towers (z=±245)
  const addWcxmEngineMounts = (blockHalfW = 92) => {
    for (const s of [1, -1] as const) {
      const pBlock = new THREE.Vector3(frontAxleX, crankY + 28, s * blockHalfW);
      const pTower = new THREE.Vector3(frontAxleX, floorY + 72, s * 245);
      const mv = pTower.clone().sub(pBlock);
      const arm = addMesh(new THREE.BoxGeometry(52, 24, mv.length()), matBracketSteel);
      arm.position.copy(pBlock).add(pTower).multiplyScalar(0.5);
      arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), mv.normalize());
    }
  };

  // Helper: Machined Grooved / Toothed Pulley + Flange Rim + Center Nut
  const addPulley = (
    x: number,
    y: number,
    z: number,
    radius: number,
    width: number,
    mat: THREE.Material,
    hasCenterBolt = true
  ) => {
    const rim = addMesh(new THREE.CylinderGeometry(radius, radius, width, 20), mat);
    rim.rotation.z = Math.PI * 0.5;
    rim.position.set(x, y, z);

    const flange = addMesh(
      new THREE.CylinderGeometry(radius + 4, radius + 4, 3, 20),
      matBilletSilver
    );
    flange.rotation.z = Math.PI * 0.5;
    flange.position.set(x + width * 0.5, y, z);

    if (hasCenterBolt) {
      const nut = addMesh(new THREE.CylinderGeometry(Math.min(14, radius * 0.32), Math.min(14, radius * 0.32), width + 8, 6), matChrome);
      nut.rotation.z = Math.PI * 0.5;
      nut.position.set(x + 2, y, z);
    }
  };

  // Helper: Closed Belt Loop (V-Belt, Multi-Rib Serpentine, or Toothed Gilmer)
  const addBeltLoop = (pts: THREE.Vector3[], thickness = 6) => {
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.22);
    addMesh(new THREE.TubeGeometry(curve, 52, thickness, 6, true), matDarkPlastic);
  };

  // Helper: Alternator (Lucas/Bosch/Denso) + Mounting Cradle + Slotted Adjuster Strap + Pulley
  const addAlternatorUnit = (cfg: {
    bodyX: number;
    pulleyX: number;
    y: number;
    z: number;
    sideSign: 1 | -1;
    pulleyRadius?: number;
    compactRace?: boolean;
  }) => {
    const { bodyX, pulleyX, y, z, sideSign, pulleyRadius = 28, compactRace = false } = cfg;
    const altR = compactRace ? 48 : 56;
    const altL = compactRace ? 96 : 112;

    // Cast-alloy vented alternator barrel + rear regulator cap
    const barrel = addMesh(new THREE.CylinderGeometry(altR, altR, altL, 18), matCastAlloy);
    barrel.rotation.z = Math.PI * 0.5;
    barrel.position.set(bodyX, y, z);

    const rearCap = addMesh(new THREE.CylinderGeometry(altR - 6, altR - 4, 22, 16), matDarkPlastic);
    rearCap.rotation.z = Math.PI * 0.5;
    rearCap.position.set(bodyX - altL * 0.5 - 11, y, z);

    // Lower block pivot bracket + upper slotted tension adjuster arm back to engine block
    const mountArm = addMesh(new THREE.BoxGeometry(58, 22, Math.abs(z) - 72), matBracketSteel);
    mountArm.position.set(bodyX, y - altR * 0.65, sideSign * (Math.abs(z) * 0.5 + 36));

    const adjStrap = addMesh(new THREE.BoxGeometry(16, 18, Math.abs(z) - 78), matBilletSilver);
    adjStrap.position.set(bodyX + 26, y + altR * 0.72, sideSign * (Math.abs(z) * 0.5 + 34));
    adjStrap.rotation.x = sideSign * -0.22;

    // Cooling fan blades behind pulley + machined billet pulley
    const fanDisc = addMesh(new THREE.CylinderGeometry(altR * 0.78, altR * 0.78, 6, 16), matBilletSilver);
    fanDisc.rotation.z = Math.PI * 0.5;
    fanDisc.position.set(pulleyX - 14, y, z);

    addPulley(pulleyX, y, z, pulleyRadius, 22, matBilletSilver, true);
  };

  // Helper: Spring-Loaded or Eccentric Belt Tensioner / Idler Assembly
  const addTensionerAssembly = (
    x: number,
    y: number,
    z: number,
    armDy: number,
    armDz: number,
    pulleyR: number,
    width = 22
  ) => {
    const pivot = addMesh(new THREE.CylinderGeometry(22, 24, 24, 14), matCastAlloy);
    pivot.rotation.z = Math.PI * 0.5;
    pivot.position.set(x - 24, y - armDy, z - armDz);

    const armLen = Math.max(18, Math.hypot(armDy, armDz));
    const arm = addMesh(new THREE.BoxGeometry(16, armLen, 18), matCastAlloy);
    arm.position.set(x - 14, y - armDy * 0.5, z - armDz * 0.5);
    arm.rotation.x = Math.atan2(armDz, armDy);

    addPulley(x, y, z, pulleyR, width, matBilletSilver, true);
  };

  // Helper: Water Pump Casting + Thermostat Neck + Drive Pulley
  const addWaterPumpUnit = (
    frontBlockX: number,
    y: number,
    pulleyX: number,
    pulleyR: number,
    thermostatSide: 1 | -1
  ) => {
    const wpBody = addMesh(new THREE.CylinderGeometry(56, 48, 46, 16), matCastAlloy);
    wpBody.rotation.z = Math.PI * 0.5;
    wpBody.position.set(frontBlockX + 34, y, 0);

    const wpSnout = addMesh(new THREE.CylinderGeometry(28, 24, 34, 14), matCastAlloy);
    wpSnout.rotation.z = Math.PI * 0.5;
    wpSnout.position.set(pulleyX - 18, y, 0);

    const tStatHousing = addMesh(new THREE.CylinderGeometry(20, 24, 48, 12), matCastAlloy);
    tStatHousing.position.set(frontBlockX + 12, y + 72, thermostatSide * 44);
    tStatHousing.rotation.x = thermostatSide * 0.35;

    addPulley(pulleyX, y, 0, pulleyR, 24, matDarkPlastic, true);
  };

  // Helper: Spin-On External Oil Filter & Pump Boss
  const addSpinOnOilFilter = (x: number, y: number, z: number, sideSign: 1 | -1) => {
    const pumpBoss = addMesh(new THREE.BoxGeometry(58, 52, 42), matCastAlloy);
    pumpBoss.position.set(x, y, z);

    const filterCan = addMesh(new THREE.CylinderGeometry(36, 36, 86, 16), matFordBlue);
    filterCan.rotation.x = sideSign * 1.15;
    filterCan.position.set(x, y - 28, z + sideSign * 44);
  };

  // Helper: Twin Weber DCOE Carburetors + Spun Trumpets on either side (+1 = RH, -1 = LH)
  const addTwinDcoeCarbs = (
    startX: number,
    yDeck: number,
    sideSign: 1 | -1,
    trumpetLen = 58
  ) => {
    const zManifold = sideSign * 105;
    const zCarb = sideSign * 175;
    const zTrumpet = sideSign * (225 + trumpetLen * 0.45);
    for (let i = 0; i < 4; i++) {
      const rx = startX + 55 + i * 106;
      const runner = addMesh(
        new THREE.CylinderGeometry(19, 21, 78, 12),
        matCastAlloy
      );
      runner.rotation.x = Math.PI * 0.5;
      runner.position.set(rx, yDeck, zManifold);

      // Pair twin DCOE bodies on cylinders 1-2 and 3-4
      if (i === 0 || i === 2) {
        const body = addMesh(
          new THREE.BoxGeometry(156, 78, 74),
          matCastAlloy
        );
        body.position.set(rx + 53, yDeck + 6, zCarb);

        const topLid = addMesh(
          new THREE.BoxGeometry(132, 16, 52),
          matBrass
        );
        topLid.position.set(rx + 53, yDeck + 50, zCarb);
      }

      const trumpet = addMesh(
        new THREE.CylinderGeometry(24, 18, trumpetLen, 14),
        matBilletSilver
      );
      trumpet.rotation.x = sideSign * (Math.PI * 0.5);
      trumpet.position.set(rx, yDeck + 6, zTrumpet);
    }
    const fuelRail = addMesh(
      new THREE.CylinderGeometry(6, 6, 380, 8),
      matBrass
    );
    fuelRail.rotation.z = Math.PI * 0.5;
    fuelRail.position.set(startX + 215, yDeck + 54, zCarb);
  };

  // Helper: 4-into-1 or 4-2-1 Tubular Header on either side (+1 = RH, -1 = LH)
  const addTubularHeader = (
    startX: number,
    yPort: number,
    sideSign: 1 | -1,
    reachZ: number,
    collectorZ: number
  ) => {
    const collectorPos = new THREE.Vector3(startX - 45, crankY - 52, sideSign * collectorZ);
    for (let i = 0; i < 4; i++) {
      const px = startX + 55 + i * 106;
      const p0 = new THREE.Vector3(px, yPort, sideSign * 78);
      const p1 = new THREE.Vector3(px - 10, yPort - 22, sideSign * reachZ);
      const p2 = new THREE.Vector3(px - 36, crankY + 12, sideSign * (reachZ - 12));
      const p3 = collectorPos.clone().add(new THREE.Vector3(45, 16, sideSign * ((i - 1.5) * 8)));
      const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
      addMesh(new THREE.TubeGeometry(curve, 18, 18, 8, false), matHeaderStainless);
    }
    const collector = addMesh(
      new THREE.CylinderGeometry(26, 30, 130, 14),
      matHeaderStainless
    );
    collector.rotation.z = Math.PI * 0.5;
    collector.position.copy(collectorPos);

    // Short exhaust downpipe stub when full exhaust routing is disabled
    if (!hasFullExhaust) {
      const downPipe = addMesh(
        new THREE.CylinderGeometry(25, 25, 360, 12),
        matHeaderStainless
      );
      downPipe.rotation.z = Math.PI * 0.5;
      downPipe.position.set(collectorPos.x - 210, crankY - 66, sideSign * (collectorZ - 15));
    }
  };

  // Helper: Escort Gearbox Builders (Type-E Rocket, Type-9, BGH HD Type-9, ZF S5-18/3, MX-5 NC 6-Spd, T5, Quaife QBE60G 6-Spd Seq)
  const addFordBellAndGearbox = (
    bellFrontX: number,
    bellLen: number,
    bellFrontRadius: number,
    bellRearRadius: number,
    gearboxType: ResolvedEscortGearbox,
    bellMat: THREE.Material,
    starterSideSign: 1 | -1
  ) => {
    const useVerticalNcAdapter = gearboxType === 'mx5-nc6';
    const adapterThick = useVerticalNcAdapter ? 30 : 0;
    if (useVerticalNcAdapter) {
      const adapterPlate = addMesh(
        new THREE.CylinderGeometry(bellFrontRadius + 6, bellFrontRadius + 6, adapterThick, 22),
        matBilletSilver
      );
      adapterPlate.rotation.z = -Math.PI * 0.5;
      adapterPlate.position.set(bellFrontX - adapterThick * 0.5, crankY, 0);
    }

    const effBellLen = useVerticalNcAdapter ? 160 : bellLen;
    const bellStart = bellFrontX - adapterThick;
    const bellRearX = bellStart - effBellLen;
    const bell = addMesh(
      new THREE.CylinderGeometry(bellFrontRadius, useVerticalNcAdapter ? 114 : bellRearRadius, effBellLen, 22),
      useVerticalNcAdapter ? matGearboxAlloy : bellMat
    );
    bell.rotation.z = -Math.PI * 0.5;
    bell.position.set((bellStart + bellRearX) * 0.5, crankY, 0);

    // Starter Motor pocket
    const starter = addMesh(
      new THREE.CylinderGeometry(38, 38, 155, 14),
      matDarkPlastic
    );
    starter.rotation.z = Math.PI * 0.5;
    starter.position.set(
      bellFrontX + 42,
      crankY - 42,
      starterSideSign * (bellFrontRadius - 14)
    );

    if (gearboxType === 'rocket') {
      // Ford Type-E Rocket 4-Speed (slim iron main case + alloy tailhousing)
      const mainLen = 195;
      const mainRearX = bellRearX - mainLen;
      const mainCase = addMesh(
        new THREE.BoxGeometry(mainLen, 168, 148),
        matIronBlock
      );
      mainCase.position.set((bellRearX + mainRearX) * 0.5, crankY + 6, 0);

      const topLid = addMesh(
        new THREE.BoxGeometry(175, 16, 118),
        matCastAlloy
      );
      topLid.position.set((bellRearX + mainRearX) * 0.5, crankY + 94, 0);

      const tailLen = 335;
      const tailEndX = mainRearX - tailLen;
      const tail = addMesh(
        new THREE.CylinderGeometry(74, 42, tailLen, 16),
        matGearboxAlloy
      );
      tail.rotation.z = -Math.PI * 0.5;
      tail.position.set((mainRearX + tailEndX) * 0.5, crankY, 0);

      const turret = addMesh(new THREE.BoxGeometry(72, 48, 62), matBilletSilver);
      turret.position.set(tailEndX + 26, crankY + 46, 0);

      const lever = addMesh(new THREE.CylinderGeometry(7, 8, 165, 10), matChrome);
      lever.position.set(tailEndX + 18, crankY + 135, 0);
      lever.rotation.z = 0.14;

      const yoke = addMesh(new THREE.CylinderGeometry(24, 24, 76, 14), matChrome);
      yoke.rotation.z = Math.PI * 0.5;
      yoke.position.set(tailEndX - 30, crankY, 0);
    } else if (gearboxType === 'type9' || gearboxType === 'bgh-type9') {
      // Ford Type-9 5-Speed (or BGH Heavy-Duty with billet alloy top cover & breather)
      const isBgh = gearboxType === 'bgh-type9';
      const mainLen = 225;
      const mainRearX = bellRearX - mainLen;
      const mainCase = addMesh(
        new THREE.BoxGeometry(mainLen, 182, 162),
        matIronBlock
      );
      mainCase.position.set((bellRearX + mainRearX) * 0.5, crankY + 8, 0);

      const topLid = addMesh(
        new THREE.BoxGeometry(198, isBgh ? 22 : 12, 128),
        isBgh ? matBilletSilver : matIronBlock
      );
      topLid.position.set((bellRearX + mainRearX) * 0.5, crankY + (isBgh ? 105 : 101), 0);

      const fifthHousing = addMesh(
        new THREE.BoxGeometry(58, 176, 158),
        matGearboxAlloy
      );
      fifthHousing.position.set(mainRearX - 28, crankY + 6, 0);

      const tailLen = 325;
      const tailEndX = mainRearX - 56 - tailLen;
      const tail = addMesh(
        new THREE.CylinderGeometry(82, 46, tailLen, 16),
        matGearboxAlloy
      );
      tail.rotation.z = -Math.PI * 0.5;
      tail.position.set((mainRearX - 56 + tailEndX) * 0.5, crankY, 0);

      const turret = addMesh(
        new THREE.BoxGeometry(82, 54, 68),
        isBgh ? matBilletSilver : matCastAlloy
      );
      turret.position.set(tailEndX + 42, crankY + 50, 0);

      const lever = addMesh(new THREE.CylinderGeometry(7, 9, 170, 10), matChrome);
      lever.position.set(tailEndX + 34, crankY + 140, 0);
      lever.rotation.z = 0.14;

      const yoke = addMesh(new THREE.CylinderGeometry(25, 25, 78, 14), matChrome);
      yoke.rotation.z = Math.PI * 0.5;
      yoke.position.set(tailEndX - 32, crankY, 0);
    } else if (gearboxType === 'zf-s5') {
      // ZF S5-18/3 Group 4 Rally Dog-Leg 5-Speed (finned split alloy case + top turret)
      const mainLen = 250;
      const mainRearX = bellRearX - mainLen;
      const mainCase = addMesh(
        new THREE.CylinderGeometry(102, 94, mainLen, 14),
        matGearboxAlloy
      );
      mainCase.rotation.z = -Math.PI * 0.5;
      mainCase.position.set((bellRearX + mainRearX) * 0.5, crankY + 12, 0);

      // Cooling ribs along ZF case
      for (let r = 0; r < 6; r++) {
        const rib = addMesh(
          new THREE.BoxGeometry(10, 198, 198),
          matCastAlloy
        );
        rib.position.set(bellRearX - 30 - r * 36, crankY + 12, 0);
      }

      const tailLen = 270;
      const tailEndX = mainRearX - tailLen;
      const tail = addMesh(
        new THREE.CylinderGeometry(86, 48, tailLen, 16),
        matGearboxAlloy
      );
      tail.rotation.z = -Math.PI * 0.5;
      tail.position.set((mainRearX + tailEndX) * 0.5, crankY + 4, 0);

      const turret = addMesh(new THREE.BoxGeometry(84, 58, 72), matBilletSilver);
      turret.position.set(tailEndX + 24, crankY + 52, 0);

      const lever = addMesh(new THREE.CylinderGeometry(8, 9, 175, 10), matChrome);
      lever.position.set(tailEndX + 16, crankY + 142, 0);
      lever.rotation.z = 0.14;

      const yoke = addMesh(new THREE.CylinderGeometry(26, 26, 80, 14), matChrome);
      yoke.rotation.z = Math.PI * 0.5;
      yoke.position.set(tailEndX - 34, crankY, 0);
    } else if (gearboxType === 'mx5-nc6') {
      // Mazda MX-5 NC (AZ6) 6-Speed Vertical Kit (ribbed alloy case + rear shift extension frame)
      const mainLen = 235;
      const mainRearX = bellRearX - mainLen;
      const mainCase = addMesh(
        new THREE.CylinderGeometry(104, 96, mainLen, 16),
        matGearboxAlloy
      );
      mainCase.rotation.z = -Math.PI * 0.5;
      mainCase.position.set((bellRearX + mainRearX) * 0.5, crankY + 10, 0);

      for (let r = 0; r < 5; r++) {
        const rib = addMesh(new THREE.BoxGeometry(9, 196, 204), matCastAlloy);
        rib.position.set(bellRearX - 32 - r * 42, crankY + 10, 0);
      }

      const tailLen = 315;
      const tailEndX = mainRearX - tailLen;
      const tail = addMesh(
        new THREE.CylinderGeometry(88, 48, tailLen, 16),
        matGearboxAlloy
      );
      tail.rotation.z = -Math.PI * 0.5;
      tail.position.set((mainRearX + tailEndX) * 0.5, crankY + 2, 0);

      // NC aluminum shifter ladder cage & turret
      const turretCage = addMesh(new THREE.BoxGeometry(110, 56, 88), matBilletSilver);
      turretCage.position.set(tailEndX + 36, crankY + 52, 0);

      const lever = addMesh(new THREE.CylinderGeometry(7, 9, 160, 10), matChrome);
      lever.position.set(tailEndX + 26, crankY + 136, 0);
      lever.rotation.z = 0.12;

      const yoke = addMesh(new THREE.CylinderGeometry(26, 26, 82, 14), matChrome);
      yoke.rotation.z = Math.PI * 0.5;
      yoke.position.set(tailEndX - 34, crankY, 0);

      // Tight Amber Callout: NC 6-speed wider bell/mid-case cheeks vs standard Gr.4 tunnel
      addHighlightBox(
        engineGroup,
        trackGeo,
        matTightAmber,
        matClashLineAmber,
        bellRearX - 95,
        crankY + 10,
        0,
        245,
        204,
        204
      );
    } else if (gearboxType === 'quaife-qbe60g') {
      // Quaife QBE60G 6-Speed Inline Sequential (80 mm centers billet/ribbed alloy case + drum + tall pull-lever)
      // Hydraulic concentric slave cylinder feed block at bellhousing wall
      const cscFeed = addMesh(new THREE.BoxGeometry(36, 24, 24), matFordBlue);
      cscFeed.position.set(bellFrontX - 48, crankY + bellFrontRadius - 12, -28);

      const mainLen = 255;
      const mainRearX = bellRearX - mainLen;
      const mainCase = addMesh(
        new THREE.BoxGeometry(mainLen, 188, 166),
        matBilletSilver
      );
      mainCase.position.set((bellRearX + mainRearX) * 0.5, crankY + 8, 0);

      // CNC billet top reinforcement ribs & rotary sequential drum selector cover (+Z)
      for (let r = 0; r < 5; r++) {
        const rib = addMesh(new THREE.BoxGeometry(12, 198, 174), matCastAlloy);
        rib.position.set(bellRearX - 32 - r * 48, crankY + 8, 0);
      }
      const drumCover = addMesh(new THREE.CylinderGeometry(42, 42, 34, 16), matFordBlue);
      drumCover.rotation.x = Math.PI * 0.5;
      drumCover.position.set(bellRearX - 135, crankY + 42, 92);

      const tailLen = 285;
      const tailEndX = mainRearX - tailLen;
      const tail = addMesh(
        new THREE.CylinderGeometry(84, 46, tailLen, 16),
        matGearboxAlloy
      );
      tail.rotation.z = -Math.PI * 0.5;
      tail.position.set((mainRearX + tailEndX) * 0.5, crankY, 0);

      // Machined billet sequential shift tower + load-cell rod + tall rally lever + anodized blue knob
      const seqTurret = addMesh(new THREE.BoxGeometry(92, 68, 72), matBilletSilver);
      seqTurret.position.set(tailEndX + 38, crankY + 58, 0);

      const rodPot = addMesh(new THREE.CylinderGeometry(12, 12, 64, 10), matDarkPlastic);
      rodPot.rotation.z = Math.PI * 0.5;
      rodPot.position.set(tailEndX + 92, crankY + 58, 36);

      const seqLever = addMesh(new THREE.CylinderGeometry(9, 10, 265, 12), matBilletSilver);
      seqLever.position.set(tailEndX + 26, crankY + 195, 0);
      seqLever.rotation.z = 0.08;

      const seqKnob = addMesh(new THREE.CylinderGeometry(16, 14, 54, 14), matFordBlue);
      seqKnob.position.set(tailEndX + 16, crankY + 325, 0);
      seqKnob.rotation.z = 0.08;

      const yoke = addMesh(new THREE.CylinderGeometry(26, 26, 80, 14), matChrome);
      yoke.rotation.z = Math.PI * 0.5;
      yoke.position.set(tailEndX - 34, crankY, 0);
    } else {
      // BorgWarner / Tremec T5 5-Speed
      const mainLen = 240;
      const mainRearX = bellRearX - mainLen;
      const mainCase = addMesh(
        new THREE.BoxGeometry(mainLen, 215, 184),
        matGearboxAlloy
      );
      mainCase.position.set((bellRearX + mainRearX) * 0.5, crankY + 12, 0);

      const topCover = addMesh(
        new THREE.BoxGeometry(212, 34, 146),
        matCastAlloy
      );
      topCover.position.set((bellRearX + mainRearX) * 0.5, crankY + 120, 0);

      const tailLen = 365;
      const tailEndX = mainRearX - tailLen;
      const tail = addMesh(
        new THREE.CylinderGeometry(92, 52, tailLen, 16),
        matGearboxAlloy
      );
      tail.rotation.z = -Math.PI * 0.5;
      tail.position.set((mainRearX + tailEndX) * 0.5, crankY, 0);

      const turret = addMesh(new THREE.BoxGeometry(88, 62, 74), matBilletSilver);
      turret.position.set(tailEndX + 55, crankY + 62, 0);

      const lever = addMesh(new THREE.CylinderGeometry(8, 9, 165, 10), matChrome);
      lever.position.set(tailEndX + 47, crankY + 146, 0);
      lever.rotation.z = 0.15;

      const yoke = addMesh(new THREE.CylinderGeometry(28, 28, 84, 14), matChrome);
      yoke.rotation.z = Math.PI * 0.5;
      yoke.position.set(tailEndX - 36, crankY, 0);

      // T5 Top Shift Cover clash vs Gr.4 tunnel spine (shown whenever T5 is selected on non-YB preset)
      if (preset !== 'ford-yb-t5') {
        addHighlightBox(
          engineGroup,
          trackGeo,
          matClashRed,
          matClashLineRed,
          bellRearX - 120,
          floorY + 275,
          0,
          250,
          96,
          178
        );
      }
    }
  };

  // =========================================================================
  // PRESET 1: Ford Kent 1600/1700 Crossflow OHV + Kent Bellhousing + Rocket 4-Spd
  // =========================================================================
  if (preset === 'ford-xflow-rocket') {
    const blockLen = 468;
    const rearBlockX = frontAxleX - 235; // 1165 (centered squarely over WCXM @ 1400; 120 mm ahead of firewall @ 1045)
    const frontBlockX = rearBlockX + blockLen; // 1633

    // Ford Blue cast-iron OHV block
    const block = addMesh(new THREE.BoxGeometry(blockLen, 210, 178), matFordBlue);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 86, 0);
    addWcxmEngineMounts(89);

    // Crossflow iron head & chrome/alloy rocker cover
    const head = addMesh(new THREE.BoxGeometry(blockLen + 14, 78, 174), matIronBlock);
    head.position.set(rearBlockX + blockLen * 0.5, crankY + 230, 0);

    const rockerCover = addMesh(
      new THREE.BoxGeometry(blockLen - 14, 62, 128),
      matBilletSilver
    );
    rockerCover.position.set(rearBlockX + blockLen * 0.5, crankY + 298, 0);

    // Front timing chest, cast water pump, crank damper, LH alternator & V-belt triangle
    const timingCover = addMesh(new THREE.BoxGeometry(34, 195, 162), matCastAlloy);
    timingCover.position.set(frontBlockX + 17, crankY + 75, 0);

    const pulleyX = frontBlockX + 74;
    addPulley(pulleyX, crankY, 0, 62, 26, matDarkPlastic, true);
    addWaterPumpUnit(frontBlockX, crankY + 148, pulleyX, 54, 1);

    // LH (-Z) Lucas/Denso Alternator + Adjuster Bracket
    addAlternatorUnit({
      bodyX: frontBlockX - 62,
      pulleyX,
      y: crankY + 72,
      z: -162,
      sideSign: -1,
      pulleyRadius: 28,
    });

    // Kent 3-Pulley V-Belt Loop (Crank -> Water Pump -> Alternator)
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 62, 0),
      new THREE.Vector3(pulleyX, crankY + 12, 60),
      new THREE.Vector3(pulleyX, crankY + 148, 54),
      new THREE.Vector3(pulleyX, crankY + 202, 0),
      new THREE.Vector3(pulleyX, crankY + 168, -50),
      new THREE.Vector3(pulleyX, crankY + 98, -172),
      new THREE.Vector3(pulleyX, crankY + 52, -182),
      new THREE.Vector3(pulleyX, crankY - 45, -52),
    ]);

    // External RH (+Z) Kent Oil Pump Boss & Spin-On Filter + Distributor
    addSpinOnOilFilter(rearBlockX + 185, crankY + 36, 108, 1);

    // Classic Escort front-bowl Kent Sump (deep bowl sits cleanly AHEAD of WCXM @ 1400)
    const sumpMain = addMesh(new THREE.BoxGeometry(440, 52, 168), matFordBlue);
    sumpMain.position.set(rearBlockX + blockLen * 0.5, crankY - 42, 0);
    const sumpBowl = addMesh(new THREE.BoxGeometry(185, 76, 164), matFordBlue);
    sumpBowl.position.set(frontBlockX - 92, crankY - 96, 0);

    // RH (+Z) Twin Weber 40 DCOE + LH (-Z) 4-1 Header + RH Distributor
    addTwinDcoeCarbs(rearBlockX, crankY + 232, 1, 52);
    addTubularHeader(rearBlockX, crankY + 225, -1, 215, 195);

    const dizzy = addMesh(new THREE.CylinderGeometry(28, 18, 95, 14), matDarkPlastic);
    dizzy.position.set(rearBlockX + 260, crankY + 135, 118);
    dizzy.rotation.x = 0.55;

    // Kent Cast Bellhousing + Resolved Gearbox
    addFordBellAndGearbox(rearBlockX, 162, 148, 92, resolvedGearbox, matIronBlock, 1);

    addCoolingAndChargePackage({
      radX: frontAxleX + 510, // 1,910 mm: tanks/mounts <= 1,946 mm (29 mm behind Mk2 grille); >= +71 mm clear of NA pulleys
      radW: 560,
      radH: 350,
      radBotY: floorY + 195,
      fanMode: 'single-puller',
      upperTarget: new THREE.Vector3(frontBlockX + 2, crankY + 238, 45),
      lowerTarget: new THREE.Vector3(frontBlockX + 32, crankY + 105, -55),
    });
    return;
  }

  // =========================================================================
  // PRESET 2: Ford Pinto 2.0L OHC + RS2000 Alloy Bellhousing + Ford Type-9 5-Spd
  // =========================================================================
  if (preset === 'ford-pinto-t9') {
    const blockLen = 515;
    const rearBlockX = frontAxleX - 245; // 1155 (straddles WCXM @ 1400; 110 mm ahead of firewall @ 1045)
    const frontBlockX = rearBlockX + blockLen; // 1670

    const block = addMesh(new THREE.BoxGeometry(blockLen, 224, 186), matIronBlock);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 94, 0);
    addWcxmEngineMounts(93);

    const head = addMesh(new THREE.BoxGeometry(blockLen + 18, 92, 184), matIronBlock);
    head.position.set(rearBlockX + blockLen * 0.5, crankY + 252, 0);

    const camCover = addMesh(new THREE.BoxGeometry(blockLen - 10, 66, 142), matFordBlue);
    camCover.position.set(rearBlockX + blockLen * 0.5, crankY + 328, 0);

    // Competition Cut-Back Timing Belt Cover exposing Alloy Vernier Cam Gear, Auxiliary Gear & Tensioner
    const beltBackplate = addMesh(new THREE.BoxGeometry(16, 295, 174), matCastAlloy);
    beltBackplate.position.set(frontBlockX + 8, crankY + 145, 0);
    const lowerBeltCover = addMesh(new THREE.BoxGeometry(36, 145, 164), matDarkPlastic);
    lowerBeltCover.position.set(frontBlockX + 20, crankY + 72, 0);

    const timingX = frontBlockX + 34;
    addPulley(timingX, crankY + 292, 0, 56, 24, matBilletSilver, true); // Vernier OHC Cam Sprocket
    addPulley(timingX, crankY + 114, 56, 36, 22, matBilletSilver, true); // Aux/Oil Pump Shaft Gear
    addTensionerAssembly(timingX, crankY + 196, -54, -28, 22, 26, 22); // Timing Belt Tensioner Roller
    addBeltLoop(
      [
        new THREE.Vector3(timingX, crankY - 40, 0),
        new THREE.Vector3(timingX, crankY + 114, 92),
        new THREE.Vector3(timingX, crankY + 292, 56),
        new THREE.Vector3(timingX, crankY + 348, 0),
        new THREE.Vector3(timingX, crankY + 292, -56),
        new THREE.Vector3(timingX, crankY + 196, -78),
      ],
      6.5
    );

    // Front Accessory Drive: Alloy Water Pump, Crank Damper, LH Alternator, Guide Idler & V-Belt
    const pulleyX = frontBlockX + 78;
    addPulley(pulleyX, crankY, 0, 68, 26, matBilletSilver, true);
    addWaterPumpUnit(frontBlockX + 12, crankY + 142, pulleyX, 56, 1);

    addAlternatorUnit({
      bodyX: frontBlockX - 58,
      pulleyX,
      y: crankY + 68,
      z: -168,
      sideSign: -1,
      pulleyRadius: 30,
    });
    addTensionerAssembly(pulleyX, crankY + 18, -112, -24, 18, 26, 20);
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 68, 0),
      new THREE.Vector3(pulleyX, crankY + 16, 66),
      new THREE.Vector3(pulleyX, crankY + 142, 56),
      new THREE.Vector3(pulleyX, crankY + 198, 0),
      new THREE.Vector3(pulleyX, crankY + 95, -182),
      new THREE.Vector3(pulleyX, crankY + 45, -184),
      new THREE.Vector3(pulleyX, crankY - 4, -112),
    ]);

    // External RH (+Z) Aux-Driven Distributor & Spin-On Oil Filter
    const pintoDizzy = addMesh(new THREE.CylinderGeometry(28, 18, 92, 14), matDarkPlastic);
    pintoDizzy.position.set(rearBlockX + 355, crankY + 135, 118);
    pintoDizzy.rotation.x = 0.55;
    addSpinOnOilFilter(rearBlockX + 215, crankY + 36, 112, 1);

    // Ribbed Alloy RS2000 Sump (shallow front over WCXM @ 1400, rear bowl cleanly between SG2 @ 1110 & WCXM)
    const sumpShallow = addMesh(new THREE.BoxGeometry(480, 48, 178), matCastAlloy);
    sumpShallow.position.set(rearBlockX + blockLen * 0.5, crankY - 38, 0);
    const sumpBowl = addMesh(new THREE.BoxGeometry(195, 86, 184), matCastAlloy);
    sumpBowl.position.set(rearBlockX + 108, crankY - 94, 0);

    // LH (-Z) Twin Weber 45 DCOE + RH (+Z) 4-2-1 Exhaust Manifold (near RHD steering!)
    addTwinDcoeCarbs(rearBlockX + 16, crankY + 256, -1, 58);
    addTubularHeader(rearBlockX + 16, crankY + 248, 1, 245, 225);

    // RS2000 Cast-Alloy Bellhousing + Resolved Gearbox
    addFordBellAndGearbox(rearBlockX, 165, 156, 98, resolvedGearbox, matCastAlloy, -1);

    // Tight Amber Highlight: RH Exhaust Primaries vs RHD Steering Shaft
    addHighlightBox(
      engineGroup,
      trackGeo,
      matTightAmber,
      matClashLineAmber,
      rearBlockX + 125,
      crankY + 80,
      235,
      260,
      135,
      110
    );

    addCoolingAndChargePackage({
      radX: frontAxleX + 510, // 1,910 mm: tanks/mounts <= 1,946 mm (29 mm behind Mk2 grille); >= +71 mm clear of NA pulleys
      radW: 560,
      radH: 350,
      radBotY: floorY + 195,
      fanMode: 'single-puller',
      upperTarget: new THREE.Vector3(frontBlockX - 2, crankY + 245, 55),
      lowerTarget: new THREE.Vector3(frontBlockX + 15, crankY + 95, -62),
    });
    return;
  }

  // =========================================================================
  // PRESET 3: Ford / Cosworth BDA 16V Twin-Cam + Gr.4 Alloy Bell + ZF S5-18/3
  // =========================================================================
  if (preset === 'ford-bda-zf') {
    const blockLen = 485;
    const rearBlockX = frontAxleX - 235; // 1165 (centered squarely on WCXM @ 1400)
    const frontBlockX = rearBlockX + blockLen; // 1650

    const block = addMesh(new THREE.BoxGeometry(blockLen, 212, 182), matCastAlloy);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 88, 0);
    addWcxmEngineMounts(91);

    // Tall 16V Cam Carrier
    const camCarrier = addMesh(new THREE.BoxGeometry(blockLen + 16, 96, 212), matCastAlloy);
    camCarrier.position.set(rearBlockX + blockLen * 0.5, crankY + 242, 0);

    // Signature Twin Cam Covers (Crackled Red Cosworth BDA)
    for (const s of [1, -1] as const) {
      const lobe = addMesh(new THREE.BoxGeometry(blockLen + 10, 52, 82), matRedCover);
      lobe.position.set(rearBlockX + blockLen * 0.5, crankY + 314, s * 64);
    }
    const plugValley = addMesh(new THREE.BoxGeometry(blockLen, 16, 48), matDarkPlastic);
    plugValley.position.set(rearBlockX + blockLen * 0.5, crankY + 298, 0);

    // Exposed Twin Alloy Vernier Cam Pulleys, Jackshaft, Eccentric Tensioner & Toothed Gilmer Timing Belt
    const timingBackplate = addMesh(new THREE.BoxGeometry(12, 295, 198), matCastAlloy);
    timingBackplate.position.set(frontBlockX + 6, crankY + 150, 0);

    const timingX = frontBlockX + 28;
    for (const s of [1, -1] as const) {
      addPulley(timingX, crankY + 295, s * 64, 54, 24, matBilletSilver, true);
    }
    addPulley(timingX, crankY, 0, 44, 26, matBilletSilver, true); // Crank Gilmer Gear
    addPulley(timingX, crankY + 124, 58, 34, 22, matBilletSilver, true); // Jackshaft Sprocket
    addTensionerAssembly(timingX, crankY + 190, -64, -26, 22, 26, 22); // Eccentric Gilmer Tensioner
    addBeltLoop(
      [
        new THREE.Vector3(timingX, crankY - 44, 0),
        new THREE.Vector3(timingX, crankY + 124, 92),
        new THREE.Vector3(timingX, crankY + 295, 118),
        new THREE.Vector3(timingX, crankY + 349, 64),
        new THREE.Vector3(timingX, crankY + 349, -64),
        new THREE.Vector3(timingX, crankY + 295, -118),
        new THREE.Vector3(timingX, crankY + 190, -90),
      ],
      6.5
    );

    // Front Accessory Drive: Alloy Water Pump, Crank Accessory Sheave, RH Compact Race Alternator + Tensioner
    const pulleyX = frontBlockX + 76;
    addPulley(pulleyX, crankY, 0, 56, 24, matDarkPlastic, true);
    addWaterPumpUnit(frontBlockX + 12, crankY + 140, pulleyX, 50, 1);

    addAlternatorUnit({
      bodyX: frontBlockX - 65,
      pulleyX,
      y: crankY + 58,
      z: 168,
      sideSign: 1,
      pulleyRadius: 26,
      compactRace: true,
    });
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 56, 0),
      new THREE.Vector3(pulleyX, crankY + 36, 184),
      new THREE.Vector3(pulleyX, crankY + 84, 180),
      new THREE.Vector3(pulleyX, crankY + 190, 0),
      new THREE.Vector3(pulleyX, crankY + 140, -50),
      new THREE.Vector3(pulleyX, crankY, -56),
    ]);

    // Shallow Alloy Dry-Sump Pan + External 3-Stage Billet Dry-Sump Oil Pump (-Z) + Cogged Belt Drive & Guide Idler
    const drySump = addMesh(new THREE.BoxGeometry(blockLen - 10, 42, 180), matCastAlloy);
    drySump.position.set(rearBlockX + blockLen * 0.5, crankY - 36, 0);

    const scavPump = addMesh(new THREE.CylinderGeometry(38, 38, 152, 16), matBilletSilver);
    scavPump.rotation.z = Math.PI * 0.5;
    scavPump.position.set(frontBlockX - 75, crankY - 12, -155);
    const pumpManifold = addMesh(new THREE.BoxGeometry(118, 42, 46), matCastAlloy);
    pumpManifold.position.set(frontBlockX - 75, crankY - 38, -155);
    // Dry-sump pump drive cogged pulley + guide idler + dedicated cog belt
    addPulley(pulleyX + 24, crankY, 0, 42, 20, matBilletSilver, false);
    addPulley(pulleyX + 24, crankY - 12, -155, 34, 20, matBilletSilver, true);
    addTensionerAssembly(pulleyX + 24, crankY + 32, -92, 24, 12, 20, 18);
    addBeltLoop([
      new THREE.Vector3(pulleyX + 24, crankY - 44, 0),
      new THREE.Vector3(pulleyX + 24, crankY - 46, -155),
      new THREE.Vector3(pulleyX + 24, crankY - 12, -189),
      new THREE.Vector3(pulleyX + 24, crankY + 32, -92),
      new THREE.Vector3(pulleyX + 24, crankY + 42, 0),
    ]);

    // RH (+Z) Twin Weber 48 DCOE + Long Billet Trumpets + LH (-Z) Rally 4-1 Header
    addTwinDcoeCarbs(rearBlockX + 12, crankY + 245, 1, 72);
    addTubularHeader(rearBlockX + 12, crankY + 240, -1, 228, 205);

    // Group 4 Alloy Bellhousing + Resolved Gearbox
    addFordBellAndGearbox(rearBlockX, 165, 158, 102, resolvedGearbox, matCastAlloy, 1);

    addCoolingAndChargePackage({
      radX: frontAxleX + 510, // 1,910 mm: tanks/mounts <= 1,946 mm (29 mm behind Mk2 grille); >= +71 mm clear of NA pulleys
      radW: 560,
      radH: 350,
      radBotY: floorY + 195,
      fanMode: 'single-puller',
      upperTarget: new THREE.Vector3(frontBlockX - 2, crankY + 255, 50),
      lowerTarget: new THREE.Vector3(frontBlockX + 10, crankY + 95, -60),
    });
    return;
  }

  // =========================================================================
  // PRESET 4: Ford Cosworth YB 16V Turbo + YB T5 Bellhousing + BorgWarner T5
  // =========================================================================
  if (preset === 'ford-yb-t5') {
    const blockLen = 515;
    const rearBlockX = frontAxleX - 245; // 1155 (straddles WCXM @ 1400; 110 mm ahead of firewall)
    const frontBlockX = rearBlockX + blockLen; // 1670

    const block = addMesh(new THREE.BoxGeometry(blockLen, 224, 188), matIronBlock);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 94, 0);
    addWcxmEngineMounts(94);

    const head = addMesh(new THREE.BoxGeometry(blockLen + 18, 94, 218), matCastAlloy);
    head.position.set(rearBlockX + blockLen * 0.5, crankY + 252, 0);

    // Classic Red-Top Cosworth YB Twin-Cam Cover
    for (const s of [1, -1] as const) {
      const camLobe = addMesh(new THREE.BoxGeometry(blockLen + 8, 56, 84), matRedCover);
      camLobe.position.set(rearBlockX + blockLen * 0.5, crankY + 324, s * 66);
    }
    const plugCover = addMesh(new THREE.BoxGeometry(blockLen - 24, 18, 52), matBilletSilver);
    plugCover.position.set(rearBlockX + blockLen * 0.5, crankY + 314, 0);

    // Front Toothed Timing Belt Housing (Semi-Open Upper Cam Sprockets) + 6-Rib YB Ancillary Package
    const beltCover = addMesh(new THREE.BoxGeometry(38, 245, 194), matDarkPlastic);
    beltCover.position.set(frontBlockX + 20, crankY + 132, 0);

    const timingX = frontBlockX + 28;
    for (const s of [1, -1] as const) {
      addPulley(timingX, crankY + 300, s * 66, 54, 22, matBilletSilver, true);
    }
    addTensionerAssembly(timingX, crankY + 202, -66, -24, 20, 26, 20);

    // YB Multi-Rib Crank Damper, Heavy-Duty Water Pump, RH 90A Alternator, Tensioner & Lower Idler
    const pulleyX = frontBlockX + 76;
    addPulley(pulleyX, crankY, 0, 70, 28, matDarkPlastic, true);
    addWaterPumpUnit(frontBlockX + 12, crankY + 146, pulleyX, 58, 1);

    // 2WD Cosworth YB RH (+Z) Alternator mounted beneath YB inlet plenum
    addAlternatorUnit({
      bodyX: frontBlockX - 58,
      pulleyX,
      y: crankY + 84,
      z: 178,
      sideSign: 1,
      pulleyRadius: 30,
    });
    // Billet YB Serpentine Tensioner (+Z) & Lower Guide Idler (-Z)
    addTensionerAssembly(pulleyX, crankY + 188, 114, -36, -16, 28, 22);
    addTensionerAssembly(pulleyX, crankY + 72, -104, -22, 16, 28, 22);
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 70, 0),
      new THREE.Vector3(pulleyX, crankY + 54, 194),
      new THREE.Vector3(pulleyX, crankY + 114, 198),
      new THREE.Vector3(pulleyX, crankY + 188, 114),
      new THREE.Vector3(pulleyX, crankY + 204, 0),
      new THREE.Vector3(pulleyX, crankY + 146, -58),
      new THREE.Vector3(pulleyX, crankY + 72, -132),
      new THREE.Vector3(pulleyX, crankY - 12, -68),
    ]);

    // External LH (-Z) Cosworth Phase/Cam Sensor Distributor & Spin-On Oil Filter + Cooler Block
    const ybPhaseDizzy = addMesh(new THREE.CylinderGeometry(28, 18, 86, 14), matDarkPlastic);
    ybPhaseDizzy.position.set(rearBlockX + 355, crankY + 135, -118);
    ybPhaseDizzy.rotation.x = -0.55;
    addSpinOnOilFilter(rearBlockX + 225, crankY + 38, -115, -1);

    // Winged Alloy Cosworth Sump (rear bowl behind WCXM @ 1400, shallow tray over WCXM)
    const sump = addMesh(new THREE.BoxGeometry(blockLen - 16, 60, 220), matCastAlloy);
    sump.position.set(rearBlockX + blockLen * 0.5, crankY - 44, 0);
    const sumpBowl = addMesh(new THREE.BoxGeometry(195, 82, 192), matCastAlloy);
    sumpBowl.position.set(rearBlockX + 108, crankY - 96, 0);

    // RH (+Z) Cast-Alloy Cosworth YB Inlet Plenum & Curved Runners
    const plenum = addMesh(new THREE.CylinderGeometry(64, 68, 415, 16), matCastAlloy);
    plenum.rotation.z = Math.PI * 0.5;
    plenum.position.set(rearBlockX + blockLen * 0.5 + 15, crankY + 275, 225);

    for (let i = 0; i < 4; i++) {
      const rx = rearBlockX + 68 + i * 112;
      const runner = addMesh(new THREE.CylinderGeometry(20, 22, 120, 12), matCastAlloy);
      runner.rotation.x = 1.25;
      runner.position.set(rx, crankY + 260, 156);
    }
    const throttleBody = addMesh(new THREE.CylinderGeometry(36, 36, 62, 16), matBilletSilver);
    throttleBody.rotation.z = Math.PI * 0.5;
    throttleBody.position.set(frontBlockX - 24, crankY + 275, 225);

    // LH (-Z) Exhaust Manifold + Garrett T3/T34 Turbocharger + 3" Downpipe
    for (let i = 0; i < 4; i++) {
      const px = rearBlockX + 68 + i * 112;
      const p0 = new THREE.Vector3(px, crankY + 245, -104);
      const p1 = new THREE.Vector3(rearBlockX + 240, crankY + 195, -242);
      const curve = new THREE.CatmullRomCurve3([p0, p1]);
      addMesh(new THREE.TubeGeometry(curve, 12, 18, 8, false), matTurboHot);
    }

    const turbine = addMesh(new THREE.TorusGeometry(48, 26, 12, 18), matTurboHot);
    turbine.rotation.y = Math.PI * 0.5;
    turbine.position.set(rearBlockX + 225, crankY + 185, -268);

    const compressor = addMesh(new THREE.TorusGeometry(54, 28, 12, 18), matBilletSilver);
    compressor.rotation.y = Math.PI * 0.5;
    compressor.position.set(rearBlockX + 295, crankY + 185, -268);

    // Axial 76 mm Compressor Air Inlet Snorkel -> Cone Air Filter (LH cold-air pocket)
    const turboInletPos = new THREE.Vector3(rearBlockX + 322, crankY + 185, -268);
    const inletSnorkelCurve = new THREE.CatmullRomCurve3([
      turboInletPos,
      new THREE.Vector3(rearBlockX + 410, crankY + 205, -280),
      new THREE.Vector3(frontBlockX + 18, crankY + 225, -286),
    ]);
    addMesh(new THREE.TubeGeometry(inletSnorkelCurve, 16, 33, 12, false), matBilletSilver);

    const inletCoupler = addMesh(new THREE.CylinderGeometry(36, 36, 44, 14), matSiliconeBlue);
    inletCoupler.rotation.z = Math.PI * 0.5;
    inletCoupler.position.set(rearBlockX + 322, crankY + 185, -268);

    const coneFilter = addMesh(new THREE.CylinderGeometry(62, 42, 120, 16), matDarkPlastic);
    coneFilter.rotation.z = Math.PI * 0.5;
    coneFilter.position.set(frontBlockX + 76, crankY + 225, -286);

    const coneBaseFlange = addMesh(new THREE.CylinderGeometry(64, 64, 10, 16), matBilletSilver);
    coneBaseFlange.rotation.z = Math.PI * 0.5;
    coneBaseFlange.position.set(frontBlockX + 15, crankY + 225, -286);

    const coneCap = addMesh(new THREE.CylinderGeometry(44, 44, 10, 16), matBilletSilver);
    coneCap.rotation.z = Math.PI * 0.5;
    coneCap.position.set(frontBlockX + 138, crankY + 225, -286);

    // Tangential/Bottom Compressor Volute Discharge Stub -> Hot-Side Intercooler Pipe
    const compressorOutletPos = new THREE.Vector3(rearBlockX + 295, crankY + 122, -296);
    const compDischargeStub = addMesh(
      new THREE.CylinderGeometry(25, 28, 52, 12),
      matBilletSilver
    );
    compDischargeStub.rotation.x = 0.42;
    compDischargeStub.position.set(rearBlockX + 295, crankY + 148, -284);

    const ybDpStart = new THREE.Vector3(rearBlockX + 188, crankY + 185, -268);
    const ybDpEnd = new THREE.Vector3(firewallX - 185, floorY - 36, -225);
    const ybDpSpan = ybDpStart.x - ybDpEnd.x;
    const downpipeCurve = new THREE.CubicBezierCurve3(
      ybDpStart,
      new THREE.Vector3(ybDpStart.x - ybDpSpan * 0.45, ybDpStart.y, -276),
      new THREE.Vector3(ybDpEnd.x + ybDpSpan * 0.45, ybDpEnd.y, -225),
      ybDpEnd
    );
    addMesh(new THREE.TubeGeometry(downpipeCurve, 32, 34, 14, false), matHeaderStainless);

    // Cosworth YB-to-Ford Alloy Bellhousing + Resolved Gearbox
    const bellLen = 170;
    const bellRearX = rearBlockX - bellLen; // 985
    addFordBellAndGearbox(rearBlockX, bellLen, 168, 114, resolvedGearbox, matGearboxAlloy, 1);

    // Clash Callout 1: T5 Top Shift Cover vs Gr.4 Tunnel Roof (only when T5 is fitted)
    if (resolvedGearbox === 't5') {
      addHighlightBox(
        engineGroup,
        trackGeo,
        matClashRed,
        matClashLineRed,
        bellRearX - 120,
        floorY + 275,
        0,
        250,
        96,
        178
      );
    }
    // Clash Callout 2: YB T5 Bellhousing (straddling firewall @ 1045) vs Gr.4 Tunnel Mouth
    addHighlightBox(
      engineGroup,
      trackGeo,
      matClashRed,
      matClashLineRed,
      firewallX + 10,
      crankY + 8,
      148,
      180,
      235,
      68
    );
    addHighlightBox(
      engineGroup,
      trackGeo,
      matClashRed,
      matClashLineRed,
      firewallX + 10,
      crankY + 8,
      -148,
      180,
      235,
      68
    );
    // Tight Callout 3: LH Turbo Downpipe vs Bulkhead Corner / Chassis Rail
    addHighlightBox(
      engineGroup,
      trackGeo,
      matTightAmber,
      matClashLineAmber,
      firewallX + 45,
      crankY + 75,
      -268,
      165,
      180,
      115
    );

    addCoolingAndChargePackage({
      radX: frontAxleX + 452, // 1,852 mm: puller fan >= +16 mm clear of YB pulleys; +8.5 mm tank-to-FMIC gap
      radW: 560,
      radH: 350,
      radBotY: floorY + 195,
      fanMode: 'twin-puller',
      upperTarget: new THREE.Vector3(frontBlockX, crankY + 255, 55),
      lowerTarget: new THREE.Vector3(frontBlockX + 12, crankY + 95, -62),
      intercooler: {
        icX: frontAxleX + 526, // 1,926 mm: fin front 1,959.5 mm (15.5 mm behind Mk2 grille & lower valance)
        icW: 540,
        icH: 246,
        icBotY: floorY + 225,
        compressorOut: compressorOutletPos,
        throttleIn: new THREE.Vector3(frontBlockX - 24, crankY + 275, 225),
      },
    });
    return;
  }

  // =========================================================================
  // PRESET 5: Vauxhall C20XE 2.0 16V Redtop + 7° Upright Bellhousing + Type-9
  // =========================================================================
  if (preset === 'vauxhall-c20xe-t9') {
    const blockLen = 485;
    const rearBlockX = frontAxleX - 255; // 1145 (sits on WCXM @ 1400; 100 mm ahead of firewall @ 1045)
    const frontBlockX = rearBlockX + blockLen; // 1630

    const block = addMesh(new THREE.BoxGeometry(blockLen, 212, 184), matIronBlock);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 88, 0);
    addWcxmEngineMounts(92);

    const head = addMesh(new THREE.BoxGeometry(blockLen + 16, 98, 210), matCastAlloy);
    head.position.set(rearBlockX + blockLen * 0.5, crankY + 244, 0);

    const camCover = addMesh(new THREE.BoxGeometry(blockLen + 6, 44, 198), matCastAlloy);
    camCover.position.set(rearBlockX + blockLen * 0.5, crankY + 312, 0);

    // Iconic L-Shaped Redtop Spark Plug Cover + Timing Belt Cover + Front Ancillary Drive
    const redtopPlug = addMesh(new THREE.BoxGeometry(blockLen - 28, 16, 68), matRedCover);
    redtopPlug.position.set(rearBlockX + blockLen * 0.5, crankY + 338, 0);

    const redtopEnd = addMesh(new THREE.BoxGeometry(44, 295, 194), matRedCover);
    redtopEnd.position.set(frontBlockX + 24, crankY + 162, 0);

    // Front Timing Cover Water-Pump Bulge + Front-RH Thermostat Neck + SBD LH Alloy Water Rail
    const xeWpHousing = addMesh(new THREE.CylinderGeometry(48, 42, 38, 14), matCastAlloy);
    xeWpHousing.rotation.z = Math.PI * 0.5;
    xeWpHousing.position.set(frontBlockX + 26, crankY + 128, -56);
    const xeThermostat = addMesh(new THREE.CylinderGeometry(22, 24, 52, 12), matCastAlloy);
    xeThermostat.position.set(frontBlockX + 18, crankY + 235, 62);
    xeThermostat.rotation.x = 0.42;

    // Multi-Rib Crank Harmonic Damper, RH SBD Low-Mount Alternator, Auto Spring Tensioner & Guide Idler
    const pulleyX = frontBlockX + 76;
    addPulley(pulleyX, crankY, 0, 68, 26, matDarkPlastic, true);
    addAlternatorUnit({
      bodyX: frontBlockX - 58,
      pulleyX,
      y: crankY + 58,
      z: 174,
      sideSign: 1,
      pulleyRadius: 28,
      compactRace: true,
    });
    addTensionerAssembly(pulleyX, crankY + 108, 108, -32, -24, 26, 22);
    addTensionerAssembly(pulleyX, crankY + 148, -94, -26, 20, 26, 22);
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 68, 0),
      new THREE.Vector3(pulleyX, crankY + 28, 188),
      new THREE.Vector3(pulleyX, crankY + 86, 188),
      new THREE.Vector3(pulleyX, crankY + 134, 108),
      new THREE.Vector3(pulleyX, crankY + 174, -94),
      new THREE.Vector3(pulleyX, crankY + 45, -72),
    ]);

    // External Front-RH Oil Pump / Remote Filter Takeoff Block & Spin-On Filter
    addSpinOnOilFilter(frontBlockX - 65, crankY + 22, 114, 1);

    // Baffled RWD Alloy Conversion Sump (front shallow over WCXM, rear bowl behind WCXM)
    const sumpShallow = addMesh(new THREE.BoxGeometry(blockLen - 12, 48, 184), matCastAlloy);
    sumpShallow.position.set(rearBlockX + blockLen * 0.5, crankY - 38, 0);
    const sumpBowl = addMesh(new THREE.BoxGeometry(190, 78, 184), matCastAlloy);
    sumpBowl.position.set(rearBlockX + 105, crankY - 88, 0);

    // Rear Cam-Driven Distributor Housing & Cap (protrudes ~95 mm aft into Escort firewall/heater bowl @ 1045!)
    const rearDizzy = addMesh(new THREE.CylinderGeometry(42, 42, 96, 16), matDarkPlastic);
    rearDizzy.rotation.z = Math.PI * 0.5;
    rearDizzy.position.set(rearBlockX - 48, crankY + 292, -62);

    // RH (+Z) Twin Weber 45 DCOE / Jenvey Bodies + LH (-Z) SBD RWD 4-2-1 Header
    addTwinDcoeCarbs(rearBlockX + 10, crankY + 248, 1, 62);
    addTubularHeader(rearBlockX + 10, crankY + 240, -1, 225, 205);

    // 7° Upright C20XE-to-Ford Alloy Bellhousing + Resolved Gearbox
    addFordBellAndGearbox(rearBlockX, 170, 158, 98, resolvedGearbox, matCastAlloy, -1);

    // Clash Callout 1: Stock Rear Distributor vs Escort Bulkhead / Heater Shelf (x=1045..1095)
    addHighlightBox(
      engineGroup,
      trackGeo,
      matClashRed,
      matClashLineRed,
      rearBlockX - 58,
      crankY + 292,
      -62,
      110,
      108,
      108
    );
    // Tight/Clash Callout 2: 7° Upright Bellhousing vs Gr.4 Tunnel Mouth (straddling firewall @ 1045)
    addHighlightBox(
      engineGroup,
      trackGeo,
      matTightAmber,
      matClashLineAmber,
      firewallX + 5,
      crankY + 8,
      142,
      175,
      215,
      58
    );
    addHighlightBox(
      engineGroup,
      trackGeo,
      matTightAmber,
      matClashLineAmber,
      firewallX + 5,
      crankY + 8,
      -142,
      175,
      215,
      58
    );

    addCoolingAndChargePackage({
      radX: frontAxleX + 510, // 1,910 mm: tanks/mounts <= 1,946 mm (29 mm behind Mk2 grille); >= +71 mm clear of NA pulleys
      radW: 560,
      radH: 350,
      radBotY: floorY + 195,
      fanMode: 'single-puller',
      upperTarget: new THREE.Vector3(frontBlockX - 2, crankY + 245, 55),
      lowerTarget: new THREE.Vector3(frontBlockX + 15, crankY + 95, -62),
    });
    return;
  }

  // =========================================================================
  // PRESET 6: Ford Zetec-E 2.0 Blacktop 16V + Retroford Water Rail & Bellhousing
  // =========================================================================
  if (preset === 'ford-zetec-t9') {
    const blockLen = 492;
    const rearBlockX = frontAxleX - 242; // 1158 (straddles WCXM @ 1400; 113 mm ahead of firewall @ 1045)
    const frontBlockX = rearBlockX + blockLen; // 1650

    const block = addMesh(new THREE.BoxGeometry(blockLen, 214, 182), matIronBlock);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 90, 0);
    addWcxmEngineMounts(91);

    const head = addMesh(new THREE.BoxGeometry(blockLen + 14, 92, 206), matCastAlloy);
    head.position.set(rearBlockX + blockLen * 0.5, crankY + 242, 0);

    // Signature Blacktop 16V Composite Cam Cover + Recessed Lead/Coil Valley
    const blacktopCover = addMesh(new THREE.BoxGeometry(blockLen + 4, 46, 194), matDarkPlastic);
    blacktopCover.position.set(rearBlockX + blockLen * 0.5, crankY + 310, 0);
    const zetecBadgeStrip = addMesh(new THREE.BoxGeometry(blockLen - 40, 10, 56), matBilletSilver);
    zetecBadgeStrip.position.set(rearBlockX + blockLen * 0.5, crankY + 336, 0);

    // Front Timing Cover + Multi-Rib Serpentine Belt Drive (LH Compact Alternator, Central WP, Tensioner & Idler)
    const timingCover = addMesh(new THREE.BoxGeometry(40, 278, 186), matDarkPlastic);
    timingCover.position.set(frontBlockX + 20, crankY + 148, 0);

    const pulleyX = frontBlockX + 76;
    addPulley(pulleyX, crankY, 0, 68, 26, matDarkPlastic, true);
    addWaterPumpUnit(frontBlockX + 12, crankY + 136, pulleyX, 52, -1);
    addAlternatorUnit({
      bodyX: frontBlockX - 58,
      pulleyX,
      y: crankY + 72,
      z: -168,
      sideSign: -1,
      pulleyRadius: 28,
      compactRace: true,
    });
    addTensionerAssembly(pulleyX, crankY + 188, -108, -28, 20, 26, 22);
    addTensionerAssembly(pulleyX, crankY + 106, 94, -24, -18, 26, 22);
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 68, 0),
      new THREE.Vector3(pulleyX, crankY + 106, 120),
      new THREE.Vector3(pulleyX, crankY + 188, 0),
      new THREE.Vector3(pulleyX, crankY + 188, -108),
      new THREE.Vector3(pulleyX, crankY + 96, -186),
      new THREE.Vector3(pulleyX, crankY + 46, -186),
    ]);

    // Retroford / Raceline Rear-Bulkhead Blanking Plate + Alloy Water Rail routing forward on LH/top side
    const rearRailBlock = addMesh(new THREE.BoxGeometry(22, 44, 72), matBilletSilver);
    rearRailBlock.position.set(rearBlockX - 11, crankY + 235, -42);
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rearBlockX - 14, crankY + 235, -62),
      new THREE.Vector3(rearBlockX + 35, crankY + 215, -112),
      new THREE.Vector3(frontBlockX - 40, crankY + 215, -112),
      new THREE.Vector3(frontBlockX + 28, crankY + 232, -55),
    ]);
    addMesh(new THREE.TubeGeometry(railCurve, 22, 16, 10, false), matBilletSilver);

    // Retroford Shallow-Bowl Alloy RWD Sump (rear bowl behind WCXM @ 1400) + Spin-On Filter (-Z)
    const sumpShallow = addMesh(new THREE.BoxGeometry(472, 46, 178), matCastAlloy);
    sumpShallow.position.set(rearBlockX + blockLen * 0.5, crankY - 38, 0);
    const sumpBowl = addMesh(new THREE.BoxGeometry(190, 82, 180), matCastAlloy);
    sumpBowl.position.set(rearBlockX + 108, crankY - 92, 0);
    addSpinOnOilFilter(rearBlockX + 195, crankY + 34, -108, -1);

    // LH (-Z) Twin Weber 45 / ITBs & RH (+Z) 4-2-1 Exhaust Header (tight near RHD steering column)
    addTwinDcoeCarbs(rearBlockX + 14, crankY + 244, -1, 56);
    addTubularHeader(rearBlockX + 14, crankY + 238, 1, 238, 220);

    // Alloy Zetec-to-Ford Bellhousing (LH starter clears RH exhaust) + Resolved Gearbox
    addFordBellAndGearbox(rearBlockX, 165, 156, 98, resolvedGearbox, matCastAlloy, -1);

    // Tight Amber Callout: RH Exhaust Primaries vs RHD Steering Column
    addHighlightBox(
      engineGroup,
      trackGeo,
      matTightAmber,
      matClashLineAmber,
      rearBlockX + 125,
      crankY + 78,
      235,
      250,
      135,
      105
    );

    addCoolingAndChargePackage({
      radX: frontAxleX + 510, // 1,910 mm: tanks/mounts <= 1,946 mm (29 mm behind Mk2 grille); >= +71 mm clear of NA pulleys
      radW: 560,
      radH: 350,
      radBotY: floorY + 195,
      fanMode: 'single-puller',
      upperTarget: new THREE.Vector3(frontBlockX + 28, crankY + 232, -55),
      lowerTarget: new THREE.Vector3(frontBlockX + 12, crankY + 92, -60),
    });
    return;
  }

  // =========================================================================
  // PRESET 7: Ford Focus ST170 (2.0L High-Output Zetec VVT) + BGH HD Type-9
  // =========================================================================
  if (preset === 'ford-st170-t9') {
    const blockLen = 492;
    const rearBlockX = frontAxleX - 242; // 1158
    const frontBlockX = rearBlockX + blockLen; // 1650

    const block = addMesh(new THREE.BoxGeometry(blockLen, 214, 182), matIronBlock);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 90, 0);
    addWcxmEngineMounts(91);

    const head = addMesh(new THREE.BoxGeometry(blockLen + 14, 96, 208), matCastAlloy);
    head.position.set(rearBlockX + blockLen * 0.5, crankY + 244, 0);

    // Anthracite/Silver ST170 Cam Cover + Front VVT Cam-Phaser Bulge & Oil Solenoid
    const stCover = addMesh(new THREE.BoxGeometry(blockLen + 6, 48, 196), matCastAlloy);
    stCover.position.set(rearBlockX + blockLen * 0.5, crankY + 314, 0);
    const vvtBulge = addMesh(new THREE.CylinderGeometry(42, 42, 62, 16), matBilletSilver);
    vvtBulge.rotation.z = Math.PI * 0.5;
    vvtBulge.position.set(frontBlockX + 6, crankY + 306, -48);
    const vvtSolenoid = addMesh(new THREE.CylinderGeometry(16, 16, 42, 12), matFordBlue);
    vvtSolenoid.position.set(frontBlockX - 24, crankY + 344, -48);

    // Semi-open timing cover showing twin cam gears + VVT phaser + serpentine front drive
    const beltCover = addMesh(new THREE.BoxGeometry(38, 282, 188), matDarkPlastic);
    beltCover.position.set(frontBlockX + 19, crankY + 148, 0);

    const pulleyX = frontBlockX + 76;
    addPulley(pulleyX, crankY, 0, 68, 26, matBilletSilver, true);
    addWaterPumpUnit(frontBlockX + 12, crankY + 136, pulleyX, 52, -1);
    addAlternatorUnit({
      bodyX: frontBlockX - 58,
      pulleyX,
      y: crankY + 72,
      z: -168,
      sideSign: -1,
      pulleyRadius: 28,
      compactRace: true,
    });
    addTensionerAssembly(pulleyX, crankY + 188, -108, -28, 20, 26, 22);
    addTensionerAssembly(pulleyX, crankY + 106, 94, -24, -18, 26, 22);
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 68, 0),
      new THREE.Vector3(pulleyX, crankY + 106, 120),
      new THREE.Vector3(pulleyX, crankY + 188, 0),
      new THREE.Vector3(pulleyX, crankY + 188, -108),
      new THREE.Vector3(pulleyX, crankY + 96, -186),
      new THREE.Vector3(pulleyX, crankY + 46, -186),
    ]);

    // Rear Water Rail + Shallow RWD Alloy Sump + Oil Cooler Boss
    const rearRailBlock = addMesh(new THREE.BoxGeometry(22, 44, 72), matBilletSilver);
    rearRailBlock.position.set(rearBlockX - 11, crankY + 235, -42);
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rearBlockX - 14, crankY + 235, -62),
      new THREE.Vector3(rearBlockX + 35, crankY + 215, -112),
      new THREE.Vector3(frontBlockX - 40, crankY + 215, -112),
      new THREE.Vector3(frontBlockX + 28, crankY + 232, -55),
    ]);
    addMesh(new THREE.TubeGeometry(railCurve, 22, 16, 10, false), matBilletSilver);

    const sumpShallow = addMesh(new THREE.BoxGeometry(472, 46, 178), matCastAlloy);
    sumpShallow.position.set(rearBlockX + blockLen * 0.5, crankY - 38, 0);
    const sumpBowl = addMesh(new THREE.BoxGeometry(190, 82, 180), matCastAlloy);
    sumpBowl.position.set(rearBlockX + 108, crankY - 92, 0);
    addSpinOnOilFilter(rearBlockX + 195, crankY + 34, -108, -1);

    // LH (-Z) Jenvey 45 mm ITBs & Anodized Rail + RH (+Z) Big-Bore 4-2-1 Header
    addTwinDcoeCarbs(rearBlockX + 14, crankY + 246, -1, 68);
    addTubularHeader(rearBlockX + 14, crankY + 240, 1, 242, 224);

    addFordBellAndGearbox(rearBlockX, 165, 156, 98, resolvedGearbox, matCastAlloy, -1);

    addHighlightBox(
      engineGroup,
      trackGeo,
      matTightAmber,
      matClashLineAmber,
      rearBlockX + 125,
      crankY + 78,
      235,
      250,
      135,
      105
    );

    addCoolingAndChargePackage({
      radX: frontAxleX + 510, // 1,910 mm: tanks/mounts <= 1,946 mm (29 mm behind Mk2 grille); >= +71 mm clear of NA pulleys
      radW: 560,
      radH: 350,
      radBotY: floorY + 195,
      fanMode: 'single-puller',
      upperTarget: new THREE.Vector3(frontBlockX + 28, crankY + 232, -55),
      lowerTarget: new THREE.Vector3(frontBlockX + 12, crankY + 92, -60),
    });
    return;
  }

  // =========================================================================
  // PRESET 8: Ford Duratec HE 2.0 (BGH T9) & 2.0/2.3 (MX-5 NC 6-Speed) Alloy
  // External block/head packaging shared between 1,999 cc (87.5×83.1 mm) and
  // 2,261 cc (87.5×94.0 mm) Mazda MZR/LF-lineage aluminum blocks.
  // =========================================================================
  if (preset === 'ford-duratec-nc6' || preset === 'ford-duratec-20-t9') {
    const blockLen = 468;
    const rearBlockX = frontAxleX - 235; // 1165 (short chain-driven alloy block; 120 mm clear of firewall)
    const frontBlockX = rearBlockX + blockLen; // 1633

    // All-Aluminum Duratec HE block & taller-deck twin-cam head
    const block = addMesh(new THREE.BoxGeometry(blockLen, 222, 184), matCastAlloy);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 94, 0);
    addWcxmEngineMounts(92);

    const head = addMesh(new THREE.BoxGeometry(blockLen + 14, 96, 206), matCastAlloy);
    head.position.set(rearBlockX + blockLen * 0.5, crankY + 250, 0);

    const duratecCover = addMesh(new THREE.BoxGeometry(blockLen + 4, 48, 192), matDarkPlastic);
    duratecCover.position.set(rearBlockX + blockLen * 0.5, crankY + 320, 0);

    // Cast-Alloy Front Timing-Chain Cover + Multi-Rib Serpentine Front Drive (RH Compact Alternator)
    const chainCover = addMesh(new THREE.BoxGeometry(36, 292, 188), matCastAlloy);
    chainCover.position.set(frontBlockX + 18, crankY + 150, 0);

    const pulleyX = frontBlockX + 74;
    addPulley(pulleyX, crankY, 0, 68, 26, matDarkPlastic, true);
    addWaterPumpUnit(frontBlockX + 10, crankY + 140, pulleyX, 52, 1);
    addAlternatorUnit({
      bodyX: frontBlockX - 58,
      pulleyX,
      y: crankY + 68,
      z: 170,
      sideSign: 1,
      pulleyRadius: 28,
      compactRace: true,
    });
    addTensionerAssembly(pulleyX, crankY + 184, 108, -28, -20, 26, 22);
    addTensionerAssembly(pulleyX, crankY + 96, -92, -22, 18, 26, 22);
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 68, 0),
      new THREE.Vector3(pulleyX, crankY + 42, 186),
      new THREE.Vector3(pulleyX, crankY + 92, 188),
      new THREE.Vector3(pulleyX, crankY + 184, 108),
      new THREE.Vector3(pulleyX, crankY + 192, 0),
      new THREE.Vector3(pulleyX, crankY + 96, -118),
    ]);

    // Raceline/Retroford Side Coolant Water Rail + Shallow RWD Wet Sump
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rearBlockX - 8, crankY + 236, 54),
      new THREE.Vector3(rearBlockX + 45, crankY + 218, 108),
      new THREE.Vector3(frontBlockX - 30, crankY + 218, 108),
      new THREE.Vector3(frontBlockX + 26, crankY + 236, 55),
    ]);
    addMesh(new THREE.TubeGeometry(railCurve, 22, 16, 10, false), matBilletSilver);

    const sumpShallow = addMesh(new THREE.BoxGeometry(448, 44, 180), matCastAlloy);
    sumpShallow.position.set(rearBlockX + blockLen * 0.5, crankY - 36, 0);
    const sumpBowl = addMesh(new THREE.BoxGeometry(186, 78, 180), matCastAlloy);
    sumpBowl.position.set(rearBlockX + 102, crankY - 90, 0);
    addSpinOnOilFilter(rearBlockX + 188, crankY + 34, 112, 1);

    // Ports Reversed vs Zetec: RH (+Z) Jenvey ITBs + LH (-Z) 4-2-1 Header (clear of RHD steering!)
    addTwinDcoeCarbs(rearBlockX + 10, crankY + 252, 1, 66);
    addTubularHeader(rearBlockX + 10, crankY + 244, -1, 222, 205);

    // Vertical CNC Adapter/Bellhousing + Resolved Gearbox (default MX-5 NC 6-Speed)
    addFordBellAndGearbox(rearBlockX, 165, 158, 102, resolvedGearbox, matCastAlloy, 1);

    addCoolingAndChargePackage({
      radX: frontAxleX + 510, // 1,910 mm: tanks/mounts <= 1,946 mm (29 mm behind Mk2 grille); >= +71 mm clear of NA pulleys
      radW: 560,
      radH: 350,
      radBotY: floorY + 195,
      fanMode: 'single-puller',
      upperTarget: new THREE.Vector3(frontBlockX + 26, crankY + 236, 55),
      lowerTarget: new THREE.Vector3(frontBlockX + 10, crankY + 94, -58),
    });
    return;
  }

  // =========================================================================
  // PRESET 9: Millington Diamond Series 2.0/2.5 All-Alloy + Quaife QBE60G 6-Seq
  // =========================================================================
  if (preset === 'ford-millington-qbe60g') {
    const blockLen = 478;
    const rearBlockX = frontAxleX - 235; // 1165 (WCXM-lug competition alloy block)
    const frontBlockX = rearBlockX + blockLen; // 1643

    const block = addMesh(new THREE.BoxGeometry(blockLen, 212, 182), matBilletSilver);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 88, 0);
    addWcxmEngineMounts(92);

    const camCarrier = addMesh(new THREE.BoxGeometry(blockLen + 14, 96, 214), matCastAlloy);
    camCarrier.position.set(rearBlockX + blockLen * 0.5, crankY + 242, 0);

    // Signature Millington Wrinkle-Black / Machined-Rib Twin Cam Covers & Plug Valley
    for (const s of [1, -1] as const) {
      const lobe = addMesh(new THREE.BoxGeometry(blockLen + 8, 52, 82), matDarkPlastic);
      lobe.position.set(rearBlockX + blockLen * 0.5, crankY + 314, s * 65);
      const rib = addMesh(new THREE.BoxGeometry(blockLen - 14, 6, 30), matBilletSilver);
      rib.position.set(rearBlockX + blockLen * 0.5, crankY + 342, s * 65);
    }
    const plugValley = addMesh(new THREE.BoxGeometry(blockLen - 12, 16, 50), matFordBlue);
    plugValley.position.set(rearBlockX + blockLen * 0.5, crankY + 300, 0);

    // Exposed Billet Vernier Cam Gears, Crank Gilmer Gear, Tensioner & Toothed Timing Belt
    const timingBackplate = addMesh(new THREE.BoxGeometry(12, 296, 198), matCastAlloy);
    timingBackplate.position.set(frontBlockX + 6, crankY + 150, 0);

    const timingX = frontBlockX + 28;
    for (const s of [1, -1] as const) {
      addPulley(timingX, crankY + 296, s * 65, 54, 24, matBilletSilver, true);
    }
    addPulley(timingX, crankY, 0, 44, 26, matBilletSilver, true);
    addTensionerAssembly(timingX, crankY + 190, -64, -26, 22, 26, 22);
    addBeltLoop(
      [
        new THREE.Vector3(timingX, crankY - 44, 0),
        new THREE.Vector3(timingX, crankY + 125, 86),
        new THREE.Vector3(timingX, crankY + 296, 119),
        new THREE.Vector3(timingX, crankY + 350, 65),
        new THREE.Vector3(timingX, crankY + 350, -65),
        new THREE.Vector3(timingX, crankY + 296, -119),
        new THREE.Vector3(timingX, crankY + 190, -90),
      ],
      6.5
    );

    // Front Accessory Drive + RH Compact Race Alternator + LH 3-Stage Dry-Sump Scavenge Pump
    const pulleyX = frontBlockX + 76;
    addPulley(pulleyX, crankY, 0, 56, 24, matDarkPlastic, true);
    addWaterPumpUnit(frontBlockX + 12, crankY + 140, pulleyX, 50, 1);
    addAlternatorUnit({
      bodyX: frontBlockX - 65,
      pulleyX,
      y: crankY + 58,
      z: 168,
      sideSign: 1,
      pulleyRadius: 26,
      compactRace: true,
    });
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 56, 0),
      new THREE.Vector3(pulleyX, crankY + 36, 184),
      new THREE.Vector3(pulleyX, crankY + 84, 180),
      new THREE.Vector3(pulleyX, crankY + 190, 0),
      new THREE.Vector3(pulleyX, crankY + 140, -50),
      new THREE.Vector3(pulleyX, crankY, -56),
    ]);

    const drySump = addMesh(new THREE.BoxGeometry(blockLen - 10, 40, 180), matBilletSilver);
    drySump.position.set(rearBlockX + blockLen * 0.5, crankY - 35, 0);
    const scavPump = addMesh(new THREE.CylinderGeometry(38, 38, 152, 16), matBilletSilver);
    scavPump.rotation.z = Math.PI * 0.5;
    scavPump.position.set(frontBlockX - 75, crankY - 12, -155);
    addPulley(pulleyX + 24, crankY, 0, 42, 20, matBilletSilver, false);
    addPulley(pulleyX + 24, crankY - 12, -155, 34, 20, matBilletSilver, true);
    addTensionerAssembly(pulleyX + 24, crankY + 32, -92, 24, 12, 20, 18);
    addBeltLoop([
      new THREE.Vector3(pulleyX + 24, crankY - 44, 0),
      new THREE.Vector3(pulleyX + 24, crankY - 46, -155),
      new THREE.Vector3(pulleyX + 24, crankY - 12, -189),
      new THREE.Vector3(pulleyX + 24, crankY + 32, -92),
      new THREE.Vector3(pulleyX + 24, crankY + 42, 0),
    ]);

    // RH (+Z) 50 mm Roller-Barrel Slide Throttles + Trumpets & LH (-Z) Big-Bore 4-2-1 Header
    addTwinDcoeCarbs(rearBlockX + 12, crankY + 246, 1, 74);
    addTubularHeader(rearBlockX + 12, crankY + 240, -1, 228, 205);

    // Millington-to-Ford Gr.4 Alloy Bellhousing + Resolved Gearbox (Default: Quaife QBE60G 6-Spd Seq)
    addFordBellAndGearbox(rearBlockX, 165, 158, 102, resolvedGearbox, matCastAlloy, 1);

    addCoolingAndChargePackage({
      radX: frontAxleX + 510, // 1,910 mm: tanks/mounts <= 1,946 mm (29 mm behind Mk2 grille); >= +71 mm clear of NA pulleys
      radW: 560,
      radH: 350,
      radBotY: floorY + 195,
      fanMode: 'single-puller',
      upperTarget: new THREE.Vector3(frontBlockX - 2, crankY + 255, 50),
      lowerTarget: new THREE.Vector3(frontBlockX + 10, crankY + 95, -60),
    });
    return;
  }

  // =========================================================================
  // PRESET 10: Ford 1.0L EcoBoost 3-Cylinder ("Fox", Pre-2018 Wet-Belt) + Type-9
  // Verified Ford Component Sales: 999 cc (71.9x82.0 mm), 86–97 kg dry,
  // bare 472 L x 612 W x 679 H mm. 90° CCW rotated to longitudinal RWD:
  //   LH (-Z) = integrated head exhaust port & compact turbo (clear of RHD col.)
  //   RH (+Z) = composite intake plenum & electronic throttle body
  // =========================================================================
  if (preset === 'ford-ecoboost-10-i3') {
    const blockLen = 355;
    const rearBlockX = frontAxleX - 210; // 1190 (145 mm ahead of firewall @ 1045)
    const frontBlockX = rearBlockX + blockLen; // 1545

    // Cast-iron 3-cylinder Fox block + aluminum ladder frame
    const block = addMesh(new THREE.BoxGeometry(blockLen, 214, 178), matIronBlock);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 92, 0);
    addWcxmEngineMounts(90);

    // Compact DOHC 12V aluminum head with integrated water-cooled exhaust manifold
    const head = addMesh(new THREE.BoxGeometry(blockLen + 12, 88, 198), matCastAlloy);
    head.position.set(rearBlockX + blockLen * 0.5, crankY + 244, 0);

    // Composite cam cover + 3 coil-on-plug packs (signature 3-cylinder visual cue)
    const cover = addMesh(new THREE.BoxGeometry(blockLen + 4, 42, 184), matDarkPlastic);
    cover.position.set(rearBlockX + blockLen * 0.5, crankY + 308, 0);
    for (let i = 0; i < 3; i++) {
      const cx = rearBlockX + 76 + i * 102;
      const cop = addMesh(new THREE.BoxGeometry(34, 24, 34), matFordBlue);
      cop.position.set(cx, crankY + 334, 0);
      const boot = addMesh(new THREE.CylinderGeometry(12, 14, 18, 10), matDarkPlastic);
      boot.position.set(cx, crankY + 324, 0);
    }

    // Wet-belt front timing cover + compact serpentine accessory drive
    const timingCover = addMesh(new THREE.BoxGeometry(38, 286, 176), matCastAlloy);
    timingCover.position.set(frontBlockX + 19, crankY + 148, 0);

    const pulleyX = frontBlockX + 72;
    addPulley(pulleyX, crankY, 0, 62, 24, matDarkPlastic, true);
    addWaterPumpUnit(frontBlockX + 10, crankY + 132, pulleyX, 46, 1);
    addAlternatorUnit({
      bodyX: frontBlockX - 48,
      pulleyX,
      y: crankY + 72,
      z: 158,
      sideSign: 1,
      pulleyRadius: 26,
      compactRace: true,
    });
    addTensionerAssembly(pulleyX, crankY + 178, 96, -24, -18, 22, 20);
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 62, 0),
      new THREE.Vector3(pulleyX, crankY + 46, 174),
      new THREE.Vector3(pulleyX, crankY + 96, 174),
      new THREE.Vector3(pulleyX, crankY + 178, 96),
      new THREE.Vector3(pulleyX, crankY + 178, 0),
      new THREE.Vector3(pulleyX, crankY + 132, -48),
    ]);

    // Shallow pressed-alloy sump + oil filter
    const sumpShallow = addMesh(new THREE.BoxGeometry(blockLen - 6, 40, 170), matCastAlloy);
    sumpShallow.position.set(rearBlockX + blockLen * 0.5, crankY - 34, 0);
    const sumpBowl = addMesh(new THREE.BoxGeometry(156, 72, 168), matCastAlloy);
    sumpBowl.position.set(rearBlockX + 94, crankY - 82, 0);
    addSpinOnOilFilter(rearBlockX + 172, crankY + 26, 108, 1);

    // RH (+Z) Composite Intake Plenum + Electronic Throttle Body (3 curved runners)
    const plenum = addMesh(new THREE.CylinderGeometry(42, 42, blockLen - 10, 16), matDarkPlastic);
    plenum.rotation.z = Math.PI * 0.5;
    plenum.position.set(rearBlockX + blockLen * 0.5 + 10, crankY + 268, 206);
    for (let i = 0; i < 3; i++) {
      const rx = rearBlockX + 76 + i * 102;
      const runner = addMesh(new THREE.CylinderGeometry(18, 20, 108, 12), matDarkPlastic);
      runner.rotation.x = 1.28;
      runner.position.set(rx, crankY + 256, 146);
    }
    const throttlePos = new THREE.Vector3(frontBlockX - 24, crankY + 268, 206);
    const throttleBody = addMesh(new THREE.CylinderGeometry(30, 30, 56, 16), matBilletSilver);
    throttleBody.rotation.z = Math.PI * 0.5;
    throttleBody.position.copy(throttlePos);

    // LH (-Z) Integrated Exhaust Port Stub + Compact Low-Inertia Turbocharger (clear of RHD steering!)
    const exhaustStub = addMesh(new THREE.BoxGeometry(92, 54, 62), matTurboHot);
    exhaustStub.position.set(rearBlockX + blockLen * 0.5, crankY + 224, -124);

    const turbine = addMesh(new THREE.TorusGeometry(36, 20, 12, 18), matTurboHot);
    turbine.rotation.y = Math.PI * 0.5;
    turbine.position.set(rearBlockX + 168, crankY + 206, -192);

    const compressor = addMesh(new THREE.TorusGeometry(40, 21, 12, 18), matBilletSilver);
    compressor.rotation.y = Math.PI * 0.5;
    compressor.position.set(rearBlockX + 224, crankY + 206, -192);

    // Axial air inlet snorkel + compact cone filter (LH front bay)
    const inletCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rearBlockX + 244, crankY + 206, -192),
      new THREE.Vector3(frontBlockX - 18, crankY + 222, -222),
      new THREE.Vector3(frontBlockX + 68, crankY + 230, -236),
    ]);
    addMesh(new THREE.TubeGeometry(inletCurve, 14, 24, 12, false), matBilletSilver);
    const coneFilter = addMesh(new THREE.CylinderGeometry(48, 34, 96, 16), matDarkPlastic);
    coneFilter.rotation.z = Math.PI * 0.5;
    coneFilter.position.set(frontBlockX + 112, crankY + 230, -236);

    const compressorOutletPos = new THREE.Vector3(rearBlockX + 224, crankY + 158, -214);
    const compStub = addMesh(new THREE.CylinderGeometry(20, 22, 42, 12), matBilletSilver);
    compStub.rotation.x = 0.4;
    compStub.position.set(rearBlockX + 224, crankY + 178, -204);

    // 57 mm (2.25") Downpipe sweeps smoothly down LH (-Z) side, leveling horizontally at underfloor V-band
    const eb10DpStart = new THREE.Vector3(rearBlockX + 136, crankY + 206, -192);
    const eb10DpEnd = new THREE.Vector3(firewallX - 185, floorY - 36, -225);
    const eb10DpSpan = eb10DpStart.x - eb10DpEnd.x;
    const downpipeCurve = new THREE.CubicBezierCurve3(
      eb10DpStart,
      new THREE.Vector3(eb10DpStart.x - eb10DpSpan * 0.45, eb10DpStart.y, -214),
      new THREE.Vector3(eb10DpEnd.x + eb10DpSpan * 0.45, eb10DpEnd.y, -225),
      eb10DpEnd
    );
    addMesh(new THREE.TubeGeometry(downpipeCurve, 32, 28.5, 14, false), matHeaderStainless);

    // Custom CNC Adapter Plate indicator + Bellhousing + Resolved Gearbox (default Type-9)
    addFordBellAndGearbox(rearBlockX, 165, 152, 96, resolvedGearbox, matCastAlloy, 1);

    // Amber callout: Custom CNC adapter plate required (Fox I3 pattern != Zetec/Duratec)
    addHighlightBox(
      engineGroup,
      trackGeo,
      matTightAmber,
      matClashLineAmber,
      rearBlockX - 18,
      crankY,
      0,
      44,
      305,
      310
    );

    addCoolingAndChargePackage({
      radX: frontAxleX + 452, // 1,852 mm: puller fan clear of pulleys; +8.5 mm tank-to-FMIC gap
      radW: 540,
      radH: 340,
      radBotY: floorY + 195,
      fanMode: 'single-puller',
      upperTarget: new THREE.Vector3(frontBlockX + 8, crankY + 240, 52),
      lowerTarget: new THREE.Vector3(frontBlockX + 10, crankY + 95, -52),
      intercooler: {
        icX: frontAxleX + 526, // 1,926 mm: fin front 1,959.5 mm (15.5 mm behind Mk2 grille & lower valance)
        icW: 480,
        icH: 210,
        icBotY: floorY + 235,
        compressorOut: compressorOutletPos,
        throttleIn: throttlePos,
        pipeRadius: 25.4,
      },
    });
    return;
  }

  // =========================================================================
  // PRESET 11: Ford 2.3L EcoBoost I4 (Duratec/MZR family) + MX-5 NC 6-Spd
  // Verified Ford Component Sales: 2,261 cc (87.5x94.0 mm; 2.0L shares block),
  // ~140–145 kg dry, 567x509x753 bare / 643x665x746 dressed.
  // Verified Mustang S550/S650 RWD layout:
  //   RH (+Z) = integrated exhaust manifold & twin-scroll turbo (tight near RHD col.)
  //   LH (-Z) = composite intake plenum & 65 mm electronic throttle body
  // =========================================================================
  if (preset === 'ford-ecoboost-23-i4') {
    const blockLen = 472;
    const rearBlockX = frontAxleX - 235; // 1165 (120 mm clear of firewall)
    const frontBlockX = rearBlockX + blockLen; // 1637

    // High-pressure die-cast aluminum Duratec/MZR-lineage block
    const block = addMesh(new THREE.BoxGeometry(blockLen, 224, 188), matCastAlloy);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 94, 0);
    addWcxmEngineMounts(92);

    // Tall aluminum DOHC head with integrated 3-port exhaust manifold
    const head = addMesh(new THREE.BoxGeometry(blockLen + 14, 98, 212), matCastAlloy);
    head.position.set(rearBlockX + blockLen * 0.5, crankY + 252, 0);

    // Composite cam cover + 4 coil-on-plug packs + GDI high-pressure fuel pump dome
    const cover = addMesh(new THREE.BoxGeometry(blockLen + 6, 48, 198), matDarkPlastic);
    cover.position.set(rearBlockX + blockLen * 0.5, crankY + 322, 0);
    for (let i = 0; i < 4; i++) {
      const cx = rearBlockX + 70 + i * 110;
      const cop = addMesh(new THREE.BoxGeometry(36, 22, 34), matRedCover);
      cop.position.set(cx, crankY + 350, 0);
    }
    const hpfp = addMesh(new THREE.CylinderGeometry(28, 30, 56, 14), matBilletSilver);
    hpfp.position.set(rearBlockX + 52, crankY + 352, -62);

    // Cast-alloy front timing-chain cover + multi-rib serpentine drive (LH alternator)
    const chainCover = addMesh(new THREE.BoxGeometry(38, 294, 192), matCastAlloy);
    chainCover.position.set(frontBlockX + 19, crankY + 150, 0);

    const pulleyX = frontBlockX + 76;
    addPulley(pulleyX, crankY, 0, 68, 26, matDarkPlastic, true);
    addWaterPumpUnit(frontBlockX + 12, crankY + 142, pulleyX, 52, -1);
    addAlternatorUnit({
      bodyX: frontBlockX - 56,
      pulleyX,
      y: crankY + 72,
      z: -168,
      sideSign: -1,
      pulleyRadius: 28,
      compactRace: true,
    });
    addTensionerAssembly(pulleyX, crankY + 186, -108, -28, 20, 26, 22);
    addTensionerAssembly(pulleyX, crankY + 98, 92, -22, -18, 26, 22);
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 68, 0),
      new THREE.Vector3(pulleyX, crankY + 46, -186),
      new THREE.Vector3(pulleyX, crankY + 96, -186),
      new THREE.Vector3(pulleyX, crankY + 186, -108),
      new THREE.Vector3(pulleyX, crankY + 192, 0),
      new THREE.Vector3(pulleyX, crankY + 98, 118),
    ]);

    // Shallow RWD alloy sump + spin-on oil filter (LH block side)
    const sumpShallow = addMesh(new THREE.BoxGeometry(454, 46, 184), matCastAlloy);
    sumpShallow.position.set(rearBlockX + blockLen * 0.5, crankY - 38, 0);
    const sumpBowl = addMesh(new THREE.BoxGeometry(188, 82, 184), matCastAlloy);
    sumpBowl.position.set(rearBlockX + 104, crankY - 92, 0);
    addSpinOnOilFilter(rearBlockX + 188, crankY + 34, -112, -1);

    // LH (-Z) Composite Intake Plenum + 65 mm Electronic Throttle Body (Mustang driver side)
    const plenum = addMesh(new THREE.CylinderGeometry(48, 48, blockLen - 16, 16), matDarkPlastic);
    plenum.rotation.z = Math.PI * 0.5;
    plenum.position.set(rearBlockX + blockLen * 0.5 + 12, crankY + 272, -224);
    for (let i = 0; i < 4; i++) {
      const rx = rearBlockX + 68 + i * 112;
      const runner = addMesh(new THREE.CylinderGeometry(20, 22, 120, 12), matDarkPlastic);
      runner.rotation.x = -1.25;
      runner.position.set(rx, crankY + 258, -156);
    }
    const throttlePos = new THREE.Vector3(frontBlockX - 24, crankY + 272, -224);
    const throttleBody = addMesh(new THREE.CylinderGeometry(35, 35, 62, 16), matBilletSilver);
    throttleBody.rotation.z = Math.PI * 0.5;
    throttleBody.position.copy(throttlePos);

    // RH (+Z) Integrated Head Manifold Stub + Twin-Scroll Turbocharger + 2.75" Downpipe
    const manifoldStub = addMesh(new THREE.BoxGeometry(142, 64, 68), matTurboHot);
    manifoldStub.position.set(rearBlockX + 236, crankY + 216, 134);

    const turbine = addMesh(new THREE.TorusGeometry(46, 25, 12, 18), matTurboHot);
    turbine.rotation.y = Math.PI * 0.5;
    turbine.position.set(rearBlockX + 225, crankY + 188, 258);

    const compressor = addMesh(new THREE.TorusGeometry(52, 26, 12, 18), matBilletSilver);
    compressor.rotation.y = Math.PI * 0.5;
    compressor.position.set(rearBlockX + 292, crankY + 188, 258);

    // Axial air inlet snorkel + cone filter (RH front bay pocket)
    const inletCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rearBlockX + 318, crankY + 188, 258),
      new THREE.Vector3(rearBlockX + 410, crankY + 206, 272),
      new THREE.Vector3(frontBlockX + 22, crankY + 226, 276),
    ]);
    addMesh(new THREE.TubeGeometry(inletCurve, 16, 32, 12, false), matBilletSilver);
    const coneFilter = addMesh(new THREE.CylinderGeometry(60, 40, 116, 16), matDarkPlastic);
    coneFilter.rotation.z = Math.PI * 0.5;
    coneFilter.position.set(frontBlockX + 78, crankY + 226, 276);

    const compressorOutletPos = new THREE.Vector3(rearBlockX + 292, crankY + 126, 286);
    const compStub = addMesh(new THREE.CylinderGeometry(24, 27, 50, 12), matBilletSilver);
    compStub.rotation.x = -0.42;
    compStub.position.set(rearBlockX + 292, crankY + 152, 274);

    // 68 mm (2.75") RH turbo downpipe sweeps smoothly past RHD steering shaft, leveling horizontally at underfloor V-band
    const eb23DpStart = new THREE.Vector3(rearBlockX + 188, crankY + 188, 258);
    const eb23DpEnd = new THREE.Vector3(firewallX - 185, floorY - 36, 225);
    const eb23DpSpan = eb23DpStart.x - eb23DpEnd.x;
    const downpipeCurve = new THREE.CubicBezierCurve3(
      eb23DpStart,
      new THREE.Vector3(eb23DpStart.x - eb23DpSpan * 0.45, eb23DpStart.y, 268),
      new THREE.Vector3(eb23DpEnd.x + eb23DpSpan * 0.45, eb23DpEnd.y, 225),
      eb23DpEnd
    );
    addMesh(new THREE.TubeGeometry(downpipeCurve, 32, 34, 14, false), matHeaderStainless);

    // Duratec/MZR-pattern CNC 30 mm Vertical Adapter + Resolved Gearbox (default MX-5 NC 6-Spd)
    addFordBellAndGearbox(rearBlockX, 165, 158, 102, resolvedGearbox, matCastAlloy, -1);

    // Red/Amber Callout: RH Twin-Scroll Turbo & 2.75" Downpipe vs RHD Steering Shaft & Column
    addHighlightBox(
      engineGroup,
      trackGeo,
      matClashRed,
      matClashLineRed,
      rearBlockX + 155,
      crankY + 135,
      258,
      235,
      195,
      125
    );

    addCoolingAndChargePackage({
      radX: frontAxleX + 452, // 1,852 mm: puller fan +49 mm clear of 2.0 EcoBoost pulleys; +8.5 mm tank-to-FMIC gap
      radW: 560,
      radH: 350,
      radBotY: floorY + 195,
      fanMode: 'twin-puller',
      upperTarget: new THREE.Vector3(frontBlockX, crankY + 252, 56),
      lowerTarget: new THREE.Vector3(frontBlockX + 12, crankY + 94, -62),
      intercooler: {
        icX: frontAxleX + 526, // 1,926 mm: fin front 1,959.5 mm (15.5 mm behind Mk2 grille & lower valance)
        icW: 540,
        icH: 240,
        icBotY: floorY + 225,
        compressorOut: compressorOutletPos,
        throttleIn: throttlePos,
        pipeRadius: 28,
      },
    });
    return;
  }

  // =========================================================================
  // PRESET 12: Rover K-Series 1.8 (18K4F / VVC / R400) + Caterham Type-9 5-Spd
  // Verified specs: 1,796 cc (80.0x89.3 mm), 133.1 mm rod, 88.0 mm bore spacing,
  // 10.5:1 CR (std/VVC), ~93–95 kg std / ~110 kg VVC dry (~78 kg stripped race),
  // approx. 550–600 L x 500–530 W x 600 H mm dressed.
  // Verified UK RHD Caterham 7 orientation:
  //   LH (-Z, nearside/passenger) = 4-2-1 exhaust header (clear of RHD column)
  //   RH (+Z, offside/driver)     = Roller-barrel / individual throttle bodies
  // =========================================================================
  if (preset === 'rover-k18-t9') {
    const blockLen = 420; // Compact 88.0 mm bore-spacing all-alloy block
    const rearBlockX = frontAxleX - 225; // 1175 (130 mm ahead of firewall @ 1045)
    const frontBlockX = rearBlockX + blockLen; // 1595

    // LM25 All-Aluminum K-Series block + lower through-bolt bearing ladder
    const block = addMesh(new THREE.BoxGeometry(blockLen, 186, 174), matCastAlloy);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 84, 0);
    const ladder = addMesh(new THREE.BoxGeometry(blockLen + 6, 38, 182), matBilletSilver);
    ladder.position.set(rearBlockX + blockLen * 0.5, crankY - 2, 0);
    addWcxmEngineMounts(86);

    // Compact DOHC 16V aluminum cylinder head
    const head = addMesh(new THREE.BoxGeometry(blockLen + 10, 86, 198), matCastAlloy);
    head.position.set(rearBlockX + blockLen * 0.5, crankY + 220, 0);

    // Signature twin-cam alloy/composite cover + central plug valley + machined bar + VVC dome
    const camCover = addMesh(new THREE.BoxGeometry(blockLen + 6, 42, 188), matDarkPlastic);
    camCover.position.set(rearBlockX + blockLen * 0.5, crankY + 284, 0);
    for (const s of [1, -1] as const) {
      const camLobe = addMesh(new THREE.BoxGeometry(blockLen - 6, 20, 60), matCastAlloy);
      camLobe.position.set(rearBlockX + blockLen * 0.5, crankY + 308, s * 54);
    }
    const valleyPlate = addMesh(new THREE.BoxGeometry(blockLen - 22, 14, 46), matBilletSilver);
    valleyPlate.position.set(rearBlockX + blockLen * 0.5, crankY + 308, 0);
    // Compact VVC / HYD-cam front actuator housing
    const vvcHousing = addMesh(new THREE.CylinderGeometry(36, 36, 48, 16), matCastAlloy);
    vvcHousing.rotation.z = Math.PI * 0.5;
    vvcHousing.position.set(frontBlockX + 10, crankY + 278, 52);

    // Ribbed front timing belt cover + twin-cam pulley bulge
    const beltCover = addMesh(new THREE.BoxGeometry(34, 286, 178), matDarkPlastic);
    beltCover.position.set(frontBlockX + 17, crankY + 148, 0);
    const camBulge = addMesh(new THREE.BoxGeometry(36, 86, 184), matDarkPlastic);
    camBulge.position.set(frontBlockX + 18, crankY + 266, 0);

    // Front serpentine drive + compact race alternator (LH)
    const pulleyX = frontBlockX + 70;
    addPulley(pulleyX, crankY, 0, 60, 24, matBilletSilver, true);
    addWaterPumpUnit(frontBlockX + 10, crankY + 128, pulleyX, 46, -1);
    addAlternatorUnit({
      bodyX: frontBlockX - 46,
      pulleyX,
      y: crankY + 66,
      z: -158,
      sideSign: -1,
      pulleyRadius: 26,
      compactRace: true,
    });
    addTensionerAssembly(pulleyX, crankY + 170, -90, -24, 18, 22, 20);
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 60, 0),
      new THREE.Vector3(pulleyX, crankY + 42, -172),
      new THREE.Vector3(pulleyX, crankY + 90, -172),
      new THREE.Vector3(pulleyX, crankY + 170, -90),
      new THREE.Vector3(pulleyX, crankY + 172, 0),
      new THREE.Vector3(pulleyX, crankY + 128, 46),
    ]);

    // Shallow baffled Caterham-spec alloy sump + spin-on oil filter
    const sumpPan = addMesh(new THREE.BoxGeometry(blockLen - 8, 46, 174), matCastAlloy);
    sumpPan.position.set(rearBlockX + blockLen * 0.5, crankY - 40, 0);
    const sumpBowl = addMesh(new THREE.BoxGeometry(164, 58, 172), matCastAlloy);
    sumpBowl.position.set(rearBlockX + 104, crankY - 82, 0);
    addSpinOnOilFilter(rearBlockX + 186, crankY + 26, -108, -1);

    // RH (+Z, UK offside/driver) Roller-Barrel / Individual Throttle Bodies + Trumpets
    addTwinDcoeCarbs(rearBlockX + 10, crankY + 224, 1, 68);
    // LH (-Z, UK nearside/passenger) 4-2-1 Caterham-style Tubular Header (clear of RHD steering!)
    addTubularHeader(rearBlockX + 10, crankY + 218, -1, 222, 205);

    // Caterham / RWD K-Series-to-Ford Type-9 Alloy Bellhousing (with top-exit clutch arm boss)
    addFordBellAndGearbox(rearBlockX, 165, 158, 100, resolvedGearbox, matCastAlloy, -1);
    const clutchTopBoss = addMesh(new THREE.BoxGeometry(58, 36, 52), matBilletSilver);
    clutchTopBoss.position.set(rearBlockX - 74, crankY + 146, 0);
    // Tank-in-bellhousing dry-sump oil reservoir top filler cap visual cue
    const oilTankCap = addMesh(new THREE.CylinderGeometry(20, 20, 24, 14), matBrass);
    oilTankCap.position.set(rearBlockX - 118, crankY + 148, -42);

    // Amber note callout: Long input shaft / Caterham bellhousing spec reminder
    addHighlightBox(
      engineGroup,
      trackGeo,
      matTightAmber,
      matClashLineAmber,
      rearBlockX - 82,
      crankY + 16,
      0,
      165,
      290,
      305
    );

    addCoolingAndChargePackage({
      radX: frontAxleX + 510, // 1,910 mm: tanks/mounts <= 1,946 mm (29 mm behind Mk2 grille); >= +71 mm clear of NA pulleys
      radW: 540,
      radH: 340,
      radBotY: floorY + 195,
      fanMode: 'single-puller',
      upperTarget: new THREE.Vector3(frontBlockX + 10, crankY + 226, 48),
      lowerTarget: new THREE.Vector3(frontBlockX + 10, crankY + 90, -52),
    });
    return;
  }

  // =========================================================================
  // PRESET 13: Custom Rover K-Series 1.9 VHPD / Scholar EVO 4 + Twin Jenvey DTH
  // User spec: 218 bhp (162.6 kW) @ 8,000 rpm -> 143.1 lb-ft / 194.0 N·m at peak
  // Verified components:
  //   - Scholar EVO 4 1.9 block/liner conversion: 82.5 mm × 89.3 mm = 1,909.4 cc
  //     (23.81 m/s mean piston speed @ 8,000 rpm, 114.2 bhp/L; outer block unchanged)
  //   - Rover VHPD large-port casting (31.5 mm inlet / 27.0 mm exhaust valves)
  //   - Twin Jenvey DTH 45 mm (DBRVK-45 / CKRV03) on RH (+Z, UK offside/driver)
  //   - 4-2-1 stainless 63.5 mm (2.5") header on LH (-Z, UK nearside/passenger)
  // =========================================================================
  if (preset === 'rover-k19-vhpd-t9') {
    const blockLen = 420;
    const rearBlockX = frontAxleX - 225; // 1175 (130 mm ahead of firewall @ 1045)
    const frontBlockX = rearBlockX + blockLen; // 1595

    // LM25 alloy block + lower bearing ladder + Scholar EVO 4 deck/liner visual band
    const block = addMesh(new THREE.BoxGeometry(blockLen, 186, 174), matBilletSilver);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 84, 0);
    const deckBand = addMesh(new THREE.BoxGeometry(blockLen + 8, 8, 188), matIronBlock);
    deckBand.position.set(rearBlockX + blockLen * 0.5, crankY + 177, 0);
    const ladder = addMesh(new THREE.BoxGeometry(blockLen + 6, 38, 182), matCastAlloy);
    ladder.position.set(rearBlockX + blockLen * 0.5, crankY - 2, 0);
    addWcxmEngineMounts(86);

    // Rover VHPD large-port DOHC 16V aluminum cylinder head
    const head = addMesh(new THREE.BoxGeometry(blockLen + 10, 86, 200), matCastAlloy);
    head.position.set(rearBlockX + blockLen * 0.5, crankY + 220, 0);

    // Competition wrinkle-red twin-cam cover + machined ribs + blue anodized coil valley (no VVC dome — solid cams!)
    const camCover = addMesh(new THREE.BoxGeometry(blockLen + 6, 42, 188), matRedCover);
    camCover.position.set(rearBlockX + blockLen * 0.5, crankY + 284, 0);
    for (const s of [1, -1] as const) {
      const lobe = addMesh(new THREE.BoxGeometry(blockLen - 6, 20, 60), matRedCover);
      lobe.position.set(rearBlockX + blockLen * 0.5, crankY + 308, s * 54);
      const rib = addMesh(new THREE.BoxGeometry(blockLen - 16, 4, 18), matBilletSilver);
      rib.position.set(rearBlockX + blockLen * 0.5, crankY + 320, s * 54);
    }
    const valleyPlate = addMesh(new THREE.BoxGeometry(blockLen - 22, 14, 46), matFordBlue);
    valleyPlate.position.set(rearBlockX + blockLen * 0.5, crankY + 308, 0);
    for (let i = 0; i < 4; i++) {
      const cx = rearBlockX + 68 + i * 94;
      const cop = addMesh(new THREE.BoxGeometry(28, 18, 28), matDarkPlastic);
      cop.position.set(cx, crankY + 322, 0);
    }

    // Exposed billet vernier twin-cam gears + toothed race belt (signature 8,000 rpm VHPD look)
    const timingBack = addMesh(new THREE.BoxGeometry(10, 284, 182), matCastAlloy);
    timingBack.position.set(frontBlockX + 5, crankY + 146, 0);
    const timingX = frontBlockX + 24;
    for (const s of [1, -1] as const) {
      addPulley(timingX, crankY + 278, s * 54, 48, 20, matFordBlue, true);
    }
    addPulley(timingX, crankY, 0, 42, 22, matBilletSilver, true);
    addTensionerAssembly(timingX, crankY + 174, -56, -22, 18, 22, 18);
    addBeltLoop(
      [
        new THREE.Vector3(timingX, crankY - 42, 0),
        new THREE.Vector3(timingX, crankY + 118, 76),
        new THREE.Vector3(timingX, crankY + 278, 102),
        new THREE.Vector3(timingX, crankY + 326, 54),
        new THREE.Vector3(timingX, crankY + 326, -54),
        new THREE.Vector3(timingX, crankY + 278, -102),
        new THREE.Vector3(timingX, crankY + 174, -78),
      ],
      6
    );

    // Front accessory drive + compact race alternator (LH)
    const pulleyX = frontBlockX + 68;
    addPulley(pulleyX, crankY, 0, 54, 22, matDarkPlastic, true);
    addWaterPumpUnit(frontBlockX + 10, crankY + 128, pulleyX, 46, -1);
    addAlternatorUnit({
      bodyX: frontBlockX - 46,
      pulleyX,
      y: crankY + 66,
      z: -158,
      sideSign: -1,
      pulleyRadius: 26,
      compactRace: true,
    });
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 54, 0),
      new THREE.Vector3(pulleyX, crankY + 40, -172),
      new THREE.Vector3(pulleyX, crankY + 90, -172),
      new THREE.Vector3(pulleyX, crankY + 172, 0),
      new THREE.Vector3(pulleyX, crankY + 128, 46),
    ]);

    // Billet dry-sump pan + scavenge bosses + spin-on filter
    const drySump = addMesh(new THREE.BoxGeometry(blockLen - 6, 40, 174), matBilletSilver);
    drySump.position.set(rearBlockX + blockLen * 0.5, crankY - 36, 0);
    for (const bx of [rearBlockX + 95, rearBlockX + 210]) {
      const boss = addMesh(new THREE.CylinderGeometry(12, 12, 26, 12), matFordBlue);
      boss.rotation.x = Math.PI * 0.5;
      boss.position.set(bx, crankY - 36, -98);
    }
    addSpinOnOilFilter(rearBlockX + 186, crankY + 26, -108, -1);

    // RH (+Z, UK offside/driver) Twin Jenvey DTH 45 mm Throttle Bodies (2 paired billet housings + 4 trumpets + fuel rail)
    for (const pairIdx of [0, 1] as const) {
      const pairCenterX = rearBlockX + 116 + pairIdx * 188;
      // Direct-to-head CNC flange plate + paired throttle body housing
      const flange = addMesh(new THREE.BoxGeometry(156, 62, 14), matCastAlloy);
      flange.position.set(pairCenterX, crankY + 224, 108);
      const dthBody = addMesh(new THREE.BoxGeometry(150, 56, 74), matBilletSilver);
      dthBody.position.set(pairCenterX, crankY + 224, 150);

      // Paired 45 mm flared velocity trumpets
      for (const sub of [-44, 44] as const) {
        const tx = pairCenterX + sub;
        const barrel = addMesh(new THREE.CylinderGeometry(23, 25, 58, 16), matChrome);
        barrel.rotation.x = Math.PI * 0.5;
        barrel.position.set(tx, crankY + 224, 214);
        const flare = addMesh(new THREE.TorusGeometry(27, 5, 10, 18), matChrome);
        flare.rotation.y = Math.PI * 0.5;
        flare.position.set(tx, crankY + 224, 244);
        // Fuel injector boss
        const inj = addMesh(new THREE.CylinderGeometry(7, 8, 30, 10), matDarkPlastic);
        inj.position.set(tx, crankY + 258, 156);
      }
    }
    // Red anodized billet fuel rail spanning all 4 injectors + center linkage quadrant
    const fuelRail = addMesh(new THREE.BoxGeometry(366, 16, 16), matRedCover);
    fuelRail.position.set(rearBlockX + blockLen * 0.5, crankY + 272, 156);
    const linkage = addMesh(new THREE.CylinderGeometry(18, 18, 10, 14), matBilletSilver);
    linkage.rotation.z = Math.PI * 0.5;
    linkage.position.set(rearBlockX + blockLen * 0.5, crankY + 240, 184);

    // LH (-Z, UK nearside/passenger) Big-Bore 4-2-1 Stainless Header (clear of RHD steering!)
    addTubularHeader(rearBlockX + 10, crankY + 218, -1, 224, 205);

    // Caterham dry-sump tank-in-bellhousing Type-9 casting + top-exit clutch arm boss
    addFordBellAndGearbox(rearBlockX, 165, 158, 100, resolvedGearbox, matCastAlloy, -1);
    const clutchTopBoss = addMesh(new THREE.BoxGeometry(58, 36, 52), matBilletSilver);
    clutchTopBoss.position.set(rearBlockX - 74, crankY + 146, 0);
    const oilTankCap = addMesh(new THREE.CylinderGeometry(20, 20, 24, 14), matBrass);
    oilTankCap.position.set(rearBlockX - 118, crankY + 148, -42);

    // Amber callout: 218 bhp @ 8,000 rpm — Caterham bellhousing / BGH HD or QBE60G gearbox advisory
    addHighlightBox(
      engineGroup,
      trackGeo,
      matTightAmber,
      matClashLineAmber,
      rearBlockX - 82,
      crankY + 16,
      0,
      165,
      290,
      305
    );

    addCoolingAndChargePackage({
      radX: frontAxleX + 510, // 1,910 mm: tanks/mounts <= 1,946 mm (29 mm behind Mk2 grille); >= +71 mm clear of NA pulleys
      radW: 540,
      radH: 340,
      radBotY: floorY + 195,
      fanMode: 'single-puller',
      upperTarget: new THREE.Vector3(frontBlockX + 10, crankY + 226, 48),
      lowerTarget: new THREE.Vector3(frontBlockX + 10, crankY + 90, -52),
    });
    return;
  }

  // =========================================================================
  // PRESET 12: VAG 1.8T 20V (EA113 058/06A) + RWD Motorsport T5 (190 mm)
  // Core OEM geometry: 81.0×86.4 mm (1,781 cc), 88.0 mm bore spacing, 220.0 mm
  // deck height. Outer L×W×H packaging envelope is estimated for bay mockup.
  // Longitudinal orientation: RH (+Z) = turbo/exhaust, LH (-Z) = intake plenum.
  // =========================================================================
  if (preset === 'vag-18t-t5') {
    const blockLen = 464; // Estimated from 88 mm bore spacing + end walls
    const rearBlockX = frontAxleX - 235; // 1165 (120 mm clear of firewall)
    const frontBlockX = rearBlockX + blockLen; // 1629

    // Cast-iron 058/06A block (220 mm deck height) & alloy 20V DOHC head
    const block = addMesh(new THREE.BoxGeometry(blockLen, 220, 186), matIronBlock);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 94, 0);
    addWcxmEngineMounts(92);

    const head = addMesh(new THREE.BoxGeometry(blockLen + 14, 96, 212), matCastAlloy);
    head.position.set(rearBlockX + blockLen * 0.5, crankY + 250, 0);

    // Classic silver alloy VAG 20V cam cover + 4 coil-on-plug packs
    const cover = addMesh(new THREE.BoxGeometry(blockLen + 6, 44, 194), matBilletSilver);
    cover.position.set(rearBlockX + blockLen * 0.5, crankY + 318, 0);
    for (let i = 0; i < 4; i++) {
      const cx = rearBlockX + 68 + i * 108;
      const cop = addMesh(new THREE.BoxGeometry(34, 22, 32), matDarkPlastic);
      cop.position.set(cx, crankY + 344, 0);
    }

    // Front toothed timing belt cover + serpentine accessory drive (LH alternator)
    const beltCover = addMesh(new THREE.BoxGeometry(36, 286, 186), matDarkPlastic);
    beltCover.position.set(frontBlockX + 18, crankY + 148, 0);

    const pulleyX = frontBlockX + 74;
    addPulley(pulleyX, crankY, 0, 68, 26, matDarkPlastic, true);
    addWaterPumpUnit(frontBlockX + 10, crankY + 138, pulleyX, 50, -1);
    addAlternatorUnit({
      bodyX: frontBlockX - 54,
      pulleyX,
      y: crankY + 72,
      z: -168,
      sideSign: -1,
      pulleyRadius: 28,
      compactRace: true,
    });
    addTensionerAssembly(pulleyX, crankY + 184, -106, -26, 20, 26, 22);
    addTensionerAssembly(pulleyX, crankY + 96, 90, -22, -18, 26, 22);
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 68, 0),
      new THREE.Vector3(pulleyX, crankY + 46, -184),
      new THREE.Vector3(pulleyX, crankY + 96, -186),
      new THREE.Vector3(pulleyX, crankY + 184, -106),
      new THREE.Vector3(pulleyX, crankY + 190, 0),
      new THREE.Vector3(pulleyX, crankY + 96, 116),
    ]);

    // Modified longitudinal RWD alloy sump + spin-on oil filter (LH block side)
    const sumpShallow = addMesh(new THREE.BoxGeometry(448, 44, 182), matCastAlloy);
    sumpShallow.position.set(rearBlockX + blockLen * 0.5, crankY - 36, 0);
    const sumpBowl = addMesh(new THREE.BoxGeometry(186, 80, 182), matCastAlloy);
    sumpBowl.position.set(rearBlockX + 102, crankY - 90, 0);
    addSpinOnOilFilter(rearBlockX + 186, crankY + 34, -112, -1);

    // LH (-Z) Cast-Alloy Longitudinal Intake Plenum, Port Fuel Rail & 60 mm TB
    const plenum = addMesh(new THREE.CylinderGeometry(46, 48, blockLen - 18, 16), matCastAlloy);
    plenum.rotation.z = Math.PI * 0.5;
    plenum.position.set(rearBlockX + blockLen * 0.5 + 10, crankY + 268, -222);
    for (let i = 0; i < 4; i++) {
      const rx = rearBlockX + 66 + i * 110;
      const runner = addMesh(new THREE.CylinderGeometry(20, 22, 118, 12), matCastAlloy);
      runner.rotation.x = -1.24;
      runner.position.set(rx, crankY + 256, -154);
    }
    const fuelRail = addMesh(new THREE.BoxGeometry(364, 14, 16), matBilletSilver);
    fuelRail.position.set(rearBlockX + blockLen * 0.5 + 10, crankY + 286, -148);
    const throttlePos = new THREE.Vector3(frontBlockX - 24, crankY + 268, -222);
    const throttleBody = addMesh(new THREE.CylinderGeometry(33, 33, 60, 16), matBilletSilver);
    throttleBody.rotation.z = Math.PI * 0.5;
    throttleBody.position.copy(throttlePos);

    // RH (+Z) Exhaust Manifold + K03/K04 Turbocharger + 2.5" (63.5 mm) Downpipe
    for (let i = 0; i < 4; i++) {
      const px = rearBlockX + 66 + i * 110;
      const p0 = new THREE.Vector3(px, crankY + 242, 106);
      const p1 = new THREE.Vector3(rearBlockX + 230, crankY + 194, 240);
      addMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, p1]), 12, 17, 8, false), matTurboHot);
    }
    const turbine = addMesh(new THREE.TorusGeometry(44, 24, 12, 18), matTurboHot);
    turbine.rotation.y = Math.PI * 0.5;
    turbine.position.set(rearBlockX + 220, crankY + 188, 258);

    const compressor = addMesh(new THREE.TorusGeometry(48, 25, 12, 18), matBilletSilver);
    compressor.rotation.y = Math.PI * 0.5;
    compressor.position.set(rearBlockX + 286, crankY + 188, 258);

    const inletCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rearBlockX + 312, crankY + 188, 258),
      new THREE.Vector3(rearBlockX + 404, crankY + 206, 270),
      new THREE.Vector3(frontBlockX + 20, crankY + 224, 274),
    ]);
    addMesh(new THREE.TubeGeometry(inletCurve, 16, 30, 12, false), matBilletSilver);
    const coneFilter = addMesh(new THREE.CylinderGeometry(58, 38, 112, 16), matDarkPlastic);
    coneFilter.rotation.z = Math.PI * 0.5;
    coneFilter.position.set(frontBlockX + 76, crankY + 224, 274);

    const compressorOutletPos = new THREE.Vector3(rearBlockX + 286, crankY + 128, 284);
    const compStub = addMesh(new THREE.CylinderGeometry(23, 26, 48, 12), matBilletSilver);
    compStub.rotation.x = -0.42;
    compStub.position.set(rearBlockX + 286, crankY + 154, 272);

    // 63.5 mm (2.5") RH turbo downpipe sweeps smoothly past RHD steering shaft, leveling horizontally at underfloor V-band
    const vag18DpStart = new THREE.Vector3(rearBlockX + 184, crankY + 188, 258);
    const vag18DpEnd = new THREE.Vector3(firewallX - 185, floorY - 36, 225);
    const vag18DpSpan = vag18DpStart.x - vag18DpEnd.x;
    const downpipeCurve = new THREE.CubicBezierCurve3(
      vag18DpStart,
      new THREE.Vector3(vag18DpStart.x - vag18DpSpan * 0.45, vag18DpStart.y, 266),
      new THREE.Vector3(vag18DpEnd.x + vag18DpSpan * 0.45, vag18DpEnd.y, 225),
      vag18DpEnd
    );
    addMesh(new THREE.TubeGeometry(downpipeCurve, 32, 31.75, 14, false), matHeaderStainless);

    // RWD Motorsport 190 mm (7.48 in) VAG-to-T5 Cast-Alloy Bellhousing + 2WD T5
    addFordBellAndGearbox(rearBlockX, 190, 160, 102, resolvedGearbox, matCastAlloy, -1);

    // Red Callout: RH Turbo & Downpipe vs RHD Steering Shaft & Column
    addHighlightBox(
      engineGroup,
      trackGeo,
      matClashRed,
      matClashLineRed,
      rearBlockX + 152,
      crankY + 135,
      258,
      228,
      192,
      122
    );

    addCoolingAndChargePackage({
      radX: frontAxleX + 452, // 1,852 mm: clear of pulleys & behind Mk2 grille
      radW: 560,
      radH: 350,
      radBotY: floorY + 195,
      fanMode: 'twin-puller',
      upperTarget: new THREE.Vector3(frontBlockX, crankY + 248, 54),
      lowerTarget: new THREE.Vector3(frontBlockX + 10, crankY + 94, -60),
      intercooler: {
        icX: frontAxleX + 526, // 1,926 mm: fin front 1,959.5 mm (15.5 mm behind Mk2 grille)
        icW: 540,
        icH: 240,
        icBotY: floorY + 225,
        compressorOut: compressorOutletPos,
        throttleIn: throttlePos,
        pipeRadius: 28,
      },
    });
    return;
  }

  // =========================================================================
  // PRESET 13: VAG 2.0T EA888 Gen 2 (CCZB/CDNC) + BorgWarner T5 (190 mm nom.)
  // Core OEM geometry: 82.5×92.8 mm (1,984 cc), 88.0 mm bore spacing, 220.0 mm
  // deck height. Outer L×W×H packaging envelope is estimated for bay mockup.
  // Note: EA888 rear bolt pattern differs from 1.8T (custom bellhousing req.).
  // =========================================================================
  if (preset === 'vag-20t-ea888-t5') {
    const blockLen = 468; // Estimated from 88 mm bore spacing + end walls
    const rearBlockX = frontAxleX - 235; // 1165 (120 mm clear of firewall)
    const frontBlockX = rearBlockX + blockLen; // 1633

    // Closed-deck cast-iron EA888 Gen 2 block (220 mm deck) & alloy 16V head
    const block = addMesh(new THREE.BoxGeometry(blockLen, 220, 190), matIronBlock);
    block.position.set(rearBlockX + blockLen * 0.5, crankY + 94, 0);
    addWcxmEngineMounts(92);

    const head = addMesh(new THREE.BoxGeometry(blockLen + 14, 98, 214), matCastAlloy);
    head.position.set(rearBlockX + blockLen * 0.5, crankY + 251, 0);

    // Dark composite cam cover + 4 red Audi/VW R8 coil-on-plug packs + GDI HPFP
    const cover = addMesh(new THREE.BoxGeometry(blockLen + 6, 46, 198), matDarkPlastic);
    cover.position.set(rearBlockX + blockLen * 0.5, crankY + 321, 0);
    for (let i = 0; i < 4; i++) {
      const cx = rearBlockX + 68 + i * 110;
      const cop = addMesh(new THREE.BoxGeometry(36, 22, 34), matRedCover);
      cop.position.set(cx, crankY + 348, 0);
    }
    const hpfp = addMesh(new THREE.CylinderGeometry(28, 30, 54, 14), matBilletSilver);
    hpfp.position.set(rearBlockX + 54, crankY + 350, -64);

    // Cast front timing-chain cover + multi-rib serpentine drive (LH alternator)
    const chainCover = addMesh(new THREE.BoxGeometry(38, 294, 192), matCastAlloy);
    chainCover.position.set(frontBlockX + 19, crankY + 150, 0);

    const pulleyX = frontBlockX + 76;
    addPulley(pulleyX, crankY, 0, 68, 26, matDarkPlastic, true);
    addWaterPumpUnit(frontBlockX + 12, crankY + 140, pulleyX, 52, -1);
    addAlternatorUnit({
      bodyX: frontBlockX - 56,
      pulleyX,
      y: crankY + 72,
      z: -168,
      sideSign: -1,
      pulleyRadius: 28,
      compactRace: true,
    });
    addTensionerAssembly(pulleyX, crankY + 186, -108, -28, 20, 26, 22);
    addTensionerAssembly(pulleyX, crankY + 98, 92, -22, -18, 26, 22);
    addBeltLoop([
      new THREE.Vector3(pulleyX, crankY - 68, 0),
      new THREE.Vector3(pulleyX, crankY + 46, -186),
      new THREE.Vector3(pulleyX, crankY + 96, -186),
      new THREE.Vector3(pulleyX, crankY + 186, -108),
      new THREE.Vector3(pulleyX, crankY + 192, 0),
      new THREE.Vector3(pulleyX, crankY + 98, 118),
    ]);

    // RWD shallow alloy sump + top-mounted EA888 oil filter housing (LH front)
    const sumpShallow = addMesh(new THREE.BoxGeometry(452, 46, 184), matCastAlloy);
    sumpShallow.position.set(rearBlockX + blockLen * 0.5, crankY - 38, 0);
    const sumpBowl = addMesh(new THREE.BoxGeometry(188, 82, 184), matCastAlloy);
    sumpBowl.position.set(rearBlockX + 104, crankY - 92, 0);
    addSpinOnOilFilter(rearBlockX + 190, crankY + 36, -112, -1);

    // LH (-Z) Composite Intake Manifold & 60 mm Electronic Throttle Body
    const plenum = addMesh(new THREE.CylinderGeometry(48, 48, blockLen - 16, 16), matDarkPlastic);
    plenum.rotation.z = Math.PI * 0.5;
    plenum.position.set(rearBlockX + blockLen * 0.5 + 12, crankY + 272, -224);
    for (let i = 0; i < 4; i++) {
      const rx = rearBlockX + 68 + i * 110;
      const runner = addMesh(new THREE.CylinderGeometry(20, 22, 120, 12), matDarkPlastic);
      runner.rotation.x = -1.25;
      runner.position.set(rx, crankY + 258, -156);
    }
    const throttlePos = new THREE.Vector3(frontBlockX - 24, crankY + 272, -224);
    const throttleBody = addMesh(new THREE.CylinderGeometry(35, 35, 62, 16), matBilletSilver);
    throttleBody.rotation.z = Math.PI * 0.5;
    throttleBody.position.copy(throttlePos);

    // RH (+Z) Exhaust Manifold + K03/IHI Turbocharger + 2.75" (68 mm) Downpipe
    for (let i = 0; i < 4; i++) {
      const px = rearBlockX + 68 + i * 110;
      const p0 = new THREE.Vector3(px, crankY + 244, 108);
      const p1 = new THREE.Vector3(rearBlockX + 234, crankY + 192, 242);
      addMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, p1]), 12, 18, 8, false), matTurboHot);
    }
    const turbine = addMesh(new THREE.TorusGeometry(46, 25, 12, 18), matTurboHot);
    turbine.rotation.y = Math.PI * 0.5;
    turbine.position.set(rearBlockX + 225, crankY + 188, 258);

    const compressor = addMesh(new THREE.TorusGeometry(52, 26, 12, 18), matBilletSilver);
    compressor.rotation.y = Math.PI * 0.5;
    compressor.position.set(rearBlockX + 292, crankY + 188, 258);

    const inletCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rearBlockX + 318, crankY + 188, 258),
      new THREE.Vector3(rearBlockX + 410, crankY + 206, 272),
      new THREE.Vector3(frontBlockX + 22, crankY + 226, 276),
    ]);
    addMesh(new THREE.TubeGeometry(inletCurve, 16, 32, 12, false), matBilletSilver);
    const coneFilter = addMesh(new THREE.CylinderGeometry(60, 40, 116, 16), matDarkPlastic);
    coneFilter.rotation.z = Math.PI * 0.5;
    coneFilter.position.set(frontBlockX + 78, crankY + 226, 276);

    const compressorOutletPos = new THREE.Vector3(rearBlockX + 292, crankY + 126, 286);
    const compStub = addMesh(new THREE.CylinderGeometry(24, 27, 50, 12), matBilletSilver);
    compStub.rotation.x = -0.42;
    compStub.position.set(rearBlockX + 292, crankY + 152, 274);

    // 68 mm (2.75") RH turbo downpipe sweeps smoothly past RHD steering shaft, leveling horizontally at underfloor V-band
    const vag20DpStart = new THREE.Vector3(rearBlockX + 188, crankY + 188, 258);
    const vag20DpEnd = new THREE.Vector3(firewallX - 185, floorY - 36, 225);
    const vag20DpSpan = vag20DpStart.x - vag20DpEnd.x;
    const downpipeCurve = new THREE.CubicBezierCurve3(
      vag20DpStart,
      new THREE.Vector3(vag20DpStart.x - vag20DpSpan * 0.45, vag20DpStart.y, 268),
      new THREE.Vector3(vag20DpEnd.x + vag20DpSpan * 0.45, vag20DpEnd.y, 225),
      vag20DpEnd
    );
    addMesh(new THREE.TubeGeometry(downpipeCurve, 32, 34, 14, false), matHeaderStainless);

    // Nominal 190 mm custom EA888-to-T5 adapter/bellhousing + 2WD T5
    addFordBellAndGearbox(rearBlockX, 190, 160, 102, resolvedGearbox, matCastAlloy, -1);

    // Red Callout: RH Turbo & 2.75" Downpipe vs RHD Steering Shaft & Column
    addHighlightBox(
      engineGroup,
      trackGeo,
      matClashRed,
      matClashLineRed,
      rearBlockX + 155,
      crankY + 135,
      258,
      235,
      195,
      125
    );

    addCoolingAndChargePackage({
      radX: frontAxleX + 452, // 1,852 mm: clear of pulleys & behind Mk2 grille
      radW: 560,
      radH: 350,
      radBotY: floorY + 195,
      fanMode: 'twin-puller',
      upperTarget: new THREE.Vector3(frontBlockX, crankY + 252, 56),
      lowerTarget: new THREE.Vector3(frontBlockX + 12, crankY + 94, -62),
      intercooler: {
        icX: frontAxleX + 526, // 1,926 mm: fin front 1,959.5 mm (15.5 mm behind Mk2 grille)
        icW: 540,
        icH: 240,
        icBotY: floorY + 225,
        compressorOut: compressorOutletPos,
        throttleIn: throttlePos,
        pipeRadius: 28,
      },
    });
  }
}
