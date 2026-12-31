import type {
  BracketDesignInput,
  BracketDesignResult,
  CageAssemblyInput,
  CageAssemblyResult,
  JointProfileInput,
  JointProfileResult,
  PanelFormingInput,
  PanelFormingResult,
  PlateRollInput,
  PlateRollResult,
  SheetBendInput,
  SheetBendResult,
  ShrinkStretchInput,
  ShrinkStretchResult,
  TubeBendInput,
  TubeBendResult,
  UnitSystem,
} from '../types/engineering';
import type { CarProfile } from './carProfileStorage';
import type { SavedProjectRecord } from './projectStorage';
import {
  readEngineeringRefsSnapshot,
  readWiringLoomSnapshot,
} from './projectStorage';
import {
  calculateColdCrankThermal,
  calculateMotorsportPinoutSheet,
  ColdCrankInput,
  createDefaultColdCrankInput,
  createDefaultPinoutChannels,
  MotorsportPinoutChannel,
} from './coldCrankPinoutMath';
import {
  calculateFrontKinematics,
  createDefaultFrontKinematicsInput,
  FrontKinematicsInput,
} from './frontKinematicsMath';
import {
  CadScriptArtifact,
  generateBrakeBellCadQueryScript,
  generateBrakeBellOpenScadScript,
  generateHeaderFlangeCadQueryScript,
  generateHeaderFlangeOpenScadScript,
  generateRadialAdapterCadQueryScript,
  generateRadialAdapterOpenScadScript,
} from './hardwareCadScriptExporter';
import { buildZipBytes, ZipEntryInput } from './zipArchive';
import {
  createDefaultSheetNestConfig,
  loadSheetNestConfig,
  SheetNestConfig,
} from './workshopBridge';
import { calculateSheetNesting } from './sheetNestingMath';
import {
  buildSheetNestDXFString,
  buildSheetNestPdf,
} from './sheetNestingExporters';
import {
  createDefaultCncGcodeConfig,
  generateCncGcode,
} from './cncGcodePostProcessor';
import { buildWorkshopBuildPacketPdf } from './workshopBuildPacketPdf';
import {
  buildBracketCadDocument,
  buildPanelFormingCadDocument,
  buildRollingCadDocument,
  buildSheetCadDocument,
  buildShrinkStretchCadDocument,
  serializeCadDocument,
} from './cadExporter';
import {
  buildBracketStepIgesString,
  buildCageStepIgesString,
  buildJointStepIgesString,
  buildPanelFormingStepIgesString,
  buildRollingStepIgesString,
  buildSheetStepIgesString,
  buildShrinkStretchStepIgesString,
  buildTubeStepIgesString,
} from './stepIgesExporter';
import {
  calculateChassisGusset,
  createDefaultWorkshopFabState,
} from './workshopFabMath';
import { buildChassisGussetDXFString } from './workshopFabExporters';
import {
  createDefaultPerformanceSimInput,
  PerformanceSimInput,
  simulateVehiclePerformance,
  syncPerformanceInputFromCarAndTransmission,
} from './performanceSimMath';
import {
  BrakeSystemInput,
  calculateBrakeSystem,
  createDefaultBrakeSystemInput,
  syncBrakeInputFromCarProfile,
} from './brakeSystemMath';

export interface CarBuildPackWorkspacePayload {
  unit?: UnitSystem;
  sheetNestConfig?: SheetNestConfig;
  sheetInput?: SheetBendInput;
  sheetResult?: SheetBendResult;
  rollingInput?: PlateRollInput;
  rollingResult?: PlateRollResult;
  shrinkStretchInput?: ShrinkStretchInput;
  shrinkStretchResult?: ShrinkStretchResult;
  panelFormingInput?: PanelFormingInput;
  panelFormingResult?: PanelFormingResult;
  bracketInput?: BracketDesignInput;
  bracketResult?: BracketDesignResult;
  tubeInput?: TubeBendInput;
  tubeResult?: TubeBendResult;
  jointInput?: JointProfileInput;
  jointResult?: JointProfileResult;
  cageInput?: CageAssemblyInput;
  cageResult?: CageAssemblyResult;
  performanceSimInput?: PerformanceSimInput;
  brakeSystemInput?: BrakeSystemInput;
}

export interface CarBuildPackOptions {
  coldCrankInput?: ColdCrankInput;
  pinoutChannels?: MotorsportPinoutChannel[];
  frontKinematicsInput?: FrontKinematicsInput;
  performanceSimInput?: PerformanceSimInput;
  brakeSystemInput?: BrakeSystemInput;
  engineeringRefsSnapshot?: Record<string, unknown>;
  wiringLoomSnapshot?: Record<string, unknown>;
  workspace?: CarBuildPackWorkspacePayload;
}

export interface CarBuildPackManifest {
  format: 'formmet-one-click-car-build-pack';
  version: 1;
  generatedAt: string;
  carProfile: CarProfile;
  linkedProjectCount: number;
  linkedProjects: SavedProjectRecord[];
  coldCrankSummary: {
    connectorArchitecture: string;
    starterTerminalVoltageV: number;
    starterVoltageDropV: number;
    starterDropPass: boolean;
    adiabaticTempRise10sK: number;
    recommendedStarterCableMm2: number;
    recommendedAlternatorCableMm2: number;
    recommendedAltFuseA: number;
    totalWireLengthM: number;
    totalLoomMassKg: number;
    trunkBundleDiaMm: number;
    oemConnectorCount: number;
    supersealConnectorCount: number;
    deutschConnectorCount: number;
  };
  frontKinematicsSummary: {
    architecture: string;
    staticRollCentreZMm: number;
    camberGainAt50mmBumpDeg: number;
    staticScrubRadiusMm: number;
    staticKpiDeg: number;
    frontAntiDivePct: number;
    brakeNoseDiveMm: number;
    peakJointAngleDeg: number;
  };
  performanceSummary: {
    runningMassKg: number;
    peakEngineHp: number;
    powerToWeightHpPerTonne: number;
    time0To60MphSec: number | null;
    time0To100KmhSec: number | null;
    time0To100MphSec: number | null;
    quarterMileTimeSec: number | null;
    quarterMileTrapMph: number | null;
    topSpeedMph: number;
    topSpeedKmh: number;
    topSpeedLimiter: string;
    mechCorneringG: number;
    aeroCorneringGAt100Mph: number;
    braking60To0M: number;
    braking60To0Ft: number;
    peakBrakingG: number;
  };
  brakeSystemSummary: {
    frontMcDiaIn: number;
    rearMcDiaIn: number;
    pedalRatio: number;
    balanceBarFrontPct: number;
    actualFrontBiasPct: number;
    idealFrontBiasAtTargetGPct: number;
    lockupOrder: string;
    pedalForceFor1GN: number;
    pedalTravelAtTargetGMm: number;
    frontRotorPeakTempC: number;
    thermalRiskLabel: string;
  };
  parametricCadScripts: CadScriptArtifact[];
  engineeringRefsSnapshot?: Record<string, unknown>;
  wiringLoomSnapshot?: Record<string, unknown>;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugifyCar(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 42) || 'vehicle'
  );
}

/**
 * Pure Car Build Pack manifest generator — aggregates Car Profile, Linked Projects,
 * Cold-Crank Thermal & Pinout, Front Kinematics, and Parametric CadQuery/OpenSCAD scripts.
 * Zero browser DOM dependencies so it can be unit tested directly.
 */
export function buildCarBuildPackManifest(
  car: CarProfile,
  linkedProjects: SavedProjectRecord[],
  options: CarBuildPackOptions = {}
): CarBuildPackManifest {
  const ccInput = options.coldCrankInput ?? createDefaultColdCrankInput();
  const channels = options.pinoutChannels ?? createDefaultPinoutChannels();
  const thermal = calculateColdCrankThermal(ccInput);
  const pinout = calculateMotorsportPinoutSheet(channels, ccInput.connectorArchitecture);

  const fkInput: FrontKinematicsInput = options.frontKinematicsInput ?? {
    ...createDefaultFrontKinematicsInput(),
    frontTrackMm: car.frontTrackMm,
    wheelbaseMm: car.wheelbaseMm,
    cgHeightMm: car.cgHeightMm,
    loadedTireRadiusMm: car.tireRadiusMm,
    wheelRimInnerDiaMm: car.wheelBarrelInnerDiaMm,
    frontBrakeBiasPct: car.frontBrakeBiasPct,
    brakeDecelG: car.targetDecelG,
    vehicleMassKg: car.vehicleMassKg,
  };
  const fkRes = calculateFrontKinematics(fkInput);

  // Auto-generate parametric CadQuery (.py) & OpenSCAD (.scad) scripts tailored to this Car Profile
  const bellParams = {
    partLabel: `${car.name} Front Ø${car.frontDiscDiaMm}mm`,
    materialGrade: 'EN AW-7075-T651',
    bellOuterDiaMm: Math.max(170, Math.round(car.frontDiscDiaMm * 0.62)),
    hubFaceDiaMm: car.hubFlangeDiaMm,
    hubSpigotDiaMm: car.hubSpigotDiaMm,
    hubPcdMm: car.hubPcdMm,
    hubStudCount: car.hubNumStuds,
    hubStudHoleDiaMm: car.hubStudHoleDiaMm,
    rotorBoltPcdMm: Math.max(150, Math.round(car.frontDiscDiaMm * 0.56)),
    rotorBoltCount: 12,
    rotorBoltHoleDiaMm: 8.4,
    bellOffsetHeightMm: 38,
    mountingFlangeThickMm: 8,
    rotorFlangeThickMm: 8,
    barrelWallThickMm: 5.5,
  };
  const adapterParams = {
    caliperName: `${car.name} Front Radial`,
    materialGrade: 'EN AW-7075-T651',
    adapterLengthMm: Math.max(140, car.knuckleLugsCentersMm + 52),
    adapterHeightMm: 38,
    adapterThicknessMm: 16,
    knuckleCentersMm: car.knuckleLugsCentersMm,
    knuckleBoltDiaMm: car.knuckleBoltDiaMm,
    caliperCentersMm: 152,
    caliperBoltDiaMm: 10,
    radialOffsetMm: 28,
  };
  const flangeParams = {
    engineLabel: `${car.name} ${car.cylinders}-Cyl`,
    materialGrade: 'EN 1.4301 (304SS)',
    portCount: Math.max(2, Math.min(6, car.cylinders === 8 ? 4 : car.cylinders)),
    portPitchMm: 92,
    primaryTubeOdMm: car.targetHp >= 280 ? 44.5 : 41.3,
    flangeThicknessMm: 10,
    flangeHeightMm: 68,
    studOffsetXMm: 30,
    studOffsetYMm: 20,
    studHoleDiaMm: 9.0,
  };

  const parametricCadScripts: CadScriptArtifact[] = [
    generateBrakeBellCadQueryScript(bellParams),
    generateBrakeBellOpenScadScript(bellParams),
    generateRadialAdapterCadQueryScript(adapterParams),
    generateRadialAdapterOpenScadScript(adapterParams),
    generateHeaderFlangeCadQueryScript(flangeParams),
    generateHeaderFlangeOpenScadScript(flangeParams),
  ];

  const brakeIn: BrakeSystemInput =
    options.brakeSystemInput ??
    options.workspace?.brakeSystemInput ??
    syncBrakeInputFromCarProfile(createDefaultBrakeSystemInput(), car);
  const brakeRes = calculateBrakeSystem(brakeIn);

  const perfIn: PerformanceSimInput =
    options.performanceSimInput ??
    options.workspace?.performanceSimInput ??
    syncPerformanceInputFromCarAndTransmission(
      createDefaultPerformanceSimInput(),
      car,
      undefined,
      { frontBrakeBiasPct: brakeRes.actualFrontBiasPct }
    );
  const perfRes = simulateVehiclePerformance(perfIn);
  const thermalRiskLabel =
    brakeRes.frontRotorPeakRepeatedC >= 680
      ? 'High Fade Risk (>680 °C)'
      : brakeRes.frontRotorPeakRepeatedC >= 520
        ? 'Track Duty (520–680 °C)'
        : 'Safe Thermal Margin';

  return {
    format: 'formmet-one-click-car-build-pack',
    version: 1,
    generatedAt: new Date().toISOString(),
    carProfile: car,
    linkedProjectCount: linkedProjects.length,
    linkedProjects,
    coldCrankSummary: {
      connectorArchitecture: ccInput.connectorArchitecture,
      starterTerminalVoltageV: Number(thermal.starterTerminalVoltageV.toFixed(2)),
      starterVoltageDropV: Number(thermal.starterVoltageDropV.toFixed(2)),
      starterDropPass: thermal.starterDropPass,
      adiabaticTempRise10sK: Number(thermal.adiabaticTempRise10sK.toFixed(1)),
      recommendedStarterCableMm2: thermal.recommendedStarterCableMm2,
      recommendedAlternatorCableMm2: thermal.recommendedAlternatorCableMm2,
      recommendedAltFuseA: thermal.recommendedAltFuseA,
      totalWireLengthM: pinout.totalWireLengthM,
      totalLoomMassKg: pinout.totalLoomMassKg,
      trunkBundleDiaMm: pinout.trunkBundleDiaMm,
      oemConnectorCount: pinout.oemCount,
      supersealConnectorCount: pinout.supersealCount,
      deutschConnectorCount: pinout.deutschCount,
    },
    frontKinematicsSummary: {
      architecture: fkInput.architecture,
      staticRollCentreZMm: fkRes.staticRollCentreZMm,
      camberGainAt50mmBumpDeg: fkRes.camberGainAt50mmBumpDeg,
      staticScrubRadiusMm: fkRes.staticScrubRadiusMm,
      staticKpiDeg: fkRes.staticKpiDeg,
      frontAntiDivePct: fkRes.frontAntiDivePct,
      brakeNoseDiveMm: fkRes.brakeNoseDiveMm,
      peakJointAngleDeg: fkRes.peakJointAngleDeg,
    },
    performanceSummary: {
      runningMassKg: perfRes.runningMassKg,
      peakEngineHp: Number(perfRes.peakEngineHp.toFixed(1)),
      powerToWeightHpPerTonne: Number(perfRes.powerToWeightHpPerTonne.toFixed(1)),
      time0To60MphSec:
        perfRes.zeroTo60MphSec !== null ? Number(perfRes.zeroTo60MphSec.toFixed(2)) : null,
      time0To100KmhSec:
        perfRes.zeroTo100KmhSec !== null ? Number(perfRes.zeroTo100KmhSec.toFixed(2)) : null,
      time0To100MphSec:
        perfRes.zeroTo100MphSec !== null ? Number(perfRes.zeroTo100MphSec.toFixed(2)) : null,
      quarterMileTimeSec:
        perfRes.quarterMileTimeSec !== null ? Number(perfRes.quarterMileTimeSec.toFixed(2)) : null,
      quarterMileTrapMph:
        perfRes.quarterMileTrapMph !== null ? Number(perfRes.quarterMileTrapMph.toFixed(1)) : null,
      topSpeedMph: Number(perfRes.topSpeedMph.toFixed(1)),
      topSpeedKmh: Number(perfRes.topSpeedKmh.toFixed(1)),
      topSpeedLimiter: perfRes.topSpeedLimiter,
      mechCorneringG: Number(perfRes.mechCorneringG.toFixed(2)),
      aeroCorneringGAt100Mph: Number(perfRes.aeroCorneringGAt100Mph.toFixed(2)),
      braking60To0M: Number(perfRes.braking60To0M.toFixed(1)),
      braking60To0Ft: Number(perfRes.braking60To0Ft.toFixed(1)),
      peakBrakingG: Number(perfRes.peakBrakingG.toFixed(2)),
    },
    brakeSystemSummary: {
      frontMcDiaIn: brakeIn.frontMcDiaIn,
      rearMcDiaIn: brakeIn.rearMcDiaIn,
      pedalRatio: brakeIn.pedalRatio,
      balanceBarFrontPct: brakeIn.balanceBarFrontPct,
      actualFrontBiasPct: Number(brakeRes.actualFrontBiasPct.toFixed(1)),
      idealFrontBiasAtTargetGPct: Number(brakeRes.idealFrontBiasAtTargetG.toFixed(1)),
      lockupOrder: brakeRes.lockupOrder,
      pedalForceFor1GN: Math.round(brakeRes.pedalForceFor1G_N),
      pedalTravelAtTargetGMm: Number(brakeRes.pedalTravelAtThreshold_Mm.toFixed(1)),
      frontRotorPeakTempC: Math.round(brakeRes.frontRotorPeakRepeatedC),
      thermalRiskLabel,
    },
    parametricCadScripts,
    engineeringRefsSnapshot: options.engineeringRefsSnapshot,
    wiringLoomSnapshot: options.wiringLoomSnapshot,
  };
}

/**
 * Generates a print-ready HTML/PDF Car Build Dossier combining vehicle spec,
 * kinematics, cold-crank electrical/pinout summary, linked projects, quote, and CAD manifest.
 */
export function buildCarBuildPackDossierHtml(manifest: CarBuildPackManifest): string {
  const {
    carProfile: car,
    coldCrankSummary: cc,
    frontKinematicsSummary: fk,
    performanceSummary: perf,
    brakeSystemSummary: brk,
  } = manifest;
  const hpPerTonne = Math.round((car.targetHp / Math.max(1, car.vehicleMassKg)) * 1000);
  const frontKg = Math.round(car.vehicleMassKg * (car.staticFrontPct / 100));
  const rearKg = Math.round(car.vehicleMassKg - frontKg);

  const projectsHtml =
    manifest.linkedProjects.length > 0
      ? manifest.linkedProjects
          .map(
            (p) => `<tr>
              <td><strong>${escapeHtml(p.name)}</strong></td>
              <td class="mono">${escapeHtml(p.activeTab)}</td>
              <td class="mono">${escapeHtml(p.updatedAt.slice(0, 10))}</td>
            </tr>`
          )
          .join('')
      : `<tr><td colspan="3" class="muted">No individual projects linked yet — active workshop state embedded in JSON bundle.</td></tr>`;

  const cadListHtml = manifest.parametricCadScripts
    .map(
      (s) => `<tr>
        <td class="mono"><strong>${escapeHtml(s.filename)}</strong></td>
        <td>${escapeHtml(s.partTitle)}</td>
        <td>${s.language === 'cadquery-python' ? 'Python CadQuery 2.x' : 'OpenSCAD'}</td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>FormMetal One-Click Car Build Pack · ${escapeHtml(car.name)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 22px; font-size: 11px; line-height: 1.45; }
    .banner { background: #0f172a; color: #fff; padding: 14px 18px; border-radius: 6px; display: flex; justify-content: space-between; align-items: center; }
    .banner h1 { font-size: 18px; margin: 0; }
    .banner .sub { color: #cbd5e1; font-size: 11px; margin-top: 2px; }
    .banner .right { text-align: right; font-family: ui-monospace, monospace; font-size: 10px; color: #cbd5e1; }
    h2 { font-size: 12.5px; margin: 18px 0 6px 0; border-bottom: 1.5px solid #0f172a; padding-bottom: 3px; text-transform: uppercase; letter-spacing: 0.04em; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 12px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 5px; padding: 8px 10px; background: #f8fafc; }
    .kpi .lbl { font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .kpi .val { font-size: 14px; font-weight: 700; font-family: ui-monospace, monospace; margin-top: 2px; }
    .kpi .note { font-size: 9.5px; color: #475569; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; }
    th { background: #f1f5f9; font-size: 9.5px; text-transform: uppercase; color: #334155; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .muted { color: #64748b; }
    .check-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-top: 8px; }
    .check-box { border: 1px solid #cbd5e1; border-radius: 4px; padding: 8px; background: #fff; }
    @media print { body { margin: 10mm; } }
  </style>
</head>
<body>
  <div class="banner">
    <div>
      <h1>CAR BUILD DOSSIER · ${escapeHtml(car.name)}</h1>
      <div class="sub">${escapeHtml(car.classOrSeries || 'Motorsport / Fabrication Build')} ${car.customerOrDriver ? `· Driver / Owner: ${escapeHtml(car.customerOrDriver)}` : ''}</div>
    </div>
    <div class="right">
      CHASSIS: ${escapeHtml(car.chassisNo || 'N/A')}<br/>
      DATE: ${manifest.generatedAt.slice(0, 10)}<br/>
      STANDARDS: SI (ISO / DIN / SAE)
    </div>
  </div>

  <div class="kpis">
    <div class="kpi">
      <div class="lbl">Curb / Race Mass</div>
      <div class="val">${car.vehicleMassKg} kg</div>
      <div class="note">${car.staticFrontPct}% F (${frontKg} kg) / ${100 - car.staticFrontPct}% R (${rearKg} kg)</div>
    </div>
    <div class="kpi">
      <div class="lbl">Power &amp; Ratio</div>
      <div class="val">${car.targetHp} HP (${hpPerTonne} HP/t)</div>
      <div class="note">${car.engineTorqueNm} N·m · ${car.engineDisplacementCc} cc · ${car.cylinders} cyl</div>
    </div>
    <div class="kpi">
      <div class="lbl">Chassis &amp; Hub Spec</div>
      <div class="val">${car.wheelbaseMm} mm WB</div>
      <div class="note">Track F ${car.frontTrackMm} / R ${car.rearTrackMm} mm · ${car.hubNumStuds}×${car.hubPcdMm} · Ø${car.hubSpigotDiaMm} spigot</div>
    </div>
    <div class="kpi">
      <div class="lbl">Brakes &amp; Wheels</div>
      <div class="val">F Ø${car.frontDiscDiaMm} / R Ø${car.rearDiscDiaMm} mm</div>
      <div class="note">${car.wheelRimDiaIn}" Rim (Barrel Ø${car.wheelBarrelInnerDiaMm} mm) · Bias ${car.frontBrakeBiasPct}% F</div>
    </div>
  </div>

  <h2>1. Front Suspension Kinematics Summary (${escapeHtml(fk.architecture)})</h2>
  <table>
    <thead>
      <tr>
        <th>Static Roll Centre Z</th>
        <th>Camber Gain (+50 mm Bump)</th>
        <th>Scrub Radius</th>
        <th>Static KPI</th>
        <th>Side-View Anti-Dive</th>
        <th>Brake Dive @ ${car.targetDecelG}g</th>
        <th>Peak Joint Angle</th>
      </tr>
    </thead>
    <tbody>
      <tr class="mono">
        <td>${fk.staticRollCentreZMm} mm</td>
        <td>${fk.camberGainAt50mmBumpDeg >= 0 ? '+' : ''}${fk.camberGainAt50mmBumpDeg}°</td>
        <td>${fk.staticScrubRadiusMm} mm</td>
        <td>${fk.staticKpiDeg}°</td>
        <td>${fk.frontAntiDivePct}%</td>
        <td>${fk.brakeNoseDiveMm} mm</td>
        <td>${fk.peakJointAngleDeg}°</td>
      </tr>
    </tbody>
  </table>

  <h2>2. Cold-Crank Electrical, Alternator &amp; Connector Architecture</h2>
  <table>
    <thead>
      <tr>
        <th>Connector Mix</th>
        <th>Starter V @ Cold Crank</th>
        <th>Starter Drop / Rec Cable</th>
        <th>10 s Adiabatic Rise</th>
        <th>Alt. Cable &amp; Fuse</th>
        <th>Loom Wire Total &amp; Mass</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>${escapeHtml(cc.connectorArchitecture)}</strong><br/><span class="muted">OEM: ${cc.oemConnectorCount} · Superseal: ${cc.supersealConnectorCount} · Deutsch: ${cc.deutschConnectorCount}</span></td>
        <td class="mono">${cc.starterTerminalVoltageV} V</td>
        <td class="mono">${cc.starterVoltageDropV} V (${cc.starterDropPass ? 'PASS' : 'CHECK'}) · ${cc.recommendedStarterCableMm2} mm²</td>
        <td class="mono">+${cc.adiabaticTempRise10sK} K</td>
        <td class="mono">${cc.recommendedAlternatorCableMm2} mm² · ${cc.recommendedAltFuseA} A MIDI/MEGA</td>
        <td class="mono">${cc.totalWireLengthM} m · ${cc.totalLoomMassKg} kg (Ø${cc.trunkBundleDiaMm} mm trunk)</td>
      </tr>
    </tbody>
  </table>

  <h2>2B. Estimated Vehicle Performance &amp; Hydraulic Brake System</h2>
  <table>
    <thead>
      <tr>
        <th>0–60 mph / 0–100 km/h</th>
        <th>0–100 mph</th>
        <th>¼ Mile (Trap)</th>
        <th>Top Speed (Vmax)</th>
        <th>Cornering G (Mech / 100 mph)</th>
        <th>60–0 mph Braking</th>
      </tr>
    </thead>
    <tbody>
      <tr class="mono">
        <td>${perf.time0To60MphSec !== null ? `${perf.time0To60MphSec.toFixed(2)} s` : '—'} / ${perf.time0To100KmhSec !== null ? `${perf.time0To100KmhSec.toFixed(2)} s` : '—'}</td>
        <td>${perf.time0To100MphSec !== null ? `${perf.time0To100MphSec.toFixed(2)} s` : '—'}</td>
        <td>${perf.quarterMileTimeSec !== null ? `${perf.quarterMileTimeSec.toFixed(2)} s` : '—'}${perf.quarterMileTrapMph !== null ? ` (${perf.quarterMileTrapMph.toFixed(1)} mph)` : ''}</td>
        <td>${perf.topSpeedMph.toFixed(1)} mph (${perf.topSpeedKmh.toFixed(0)} km/h)</td>
        <td>${perf.mechCorneringG.toFixed(2)} G / ${perf.aeroCorneringGAt100Mph.toFixed(2)} G</td>
        <td>${perf.braking60To0M.toFixed(1)} m (${perf.braking60To0Ft.toFixed(0)} ft · ${perf.peakBrakingG.toFixed(2)} G)</td>
      </tr>
    </tbody>
  </table>
  <table>
    <thead>
      <tr>
        <th>Dual Master Cylinders &amp; Pedal</th>
        <th>Actual vs Ideal Front Bias</th>
        <th>Lockup Margin</th>
        <th>1.0 g Pedal Effort</th>
        <th>Pedal Travel @ Target g</th>
        <th>Front Rotor Peak Temp</th>
      </tr>
    </thead>
    <tbody>
      <tr class="mono">
        <td>F ${brk.frontMcDiaIn.toFixed(3)}&quot; / R ${brk.rearMcDiaIn.toFixed(3)}&quot; · ${brk.pedalRatio.toFixed(1)}:1 · Bar ${brk.balanceBarFrontPct}% F</td>
        <td>${brk.actualFrontBiasPct.toFixed(1)}% vs ${brk.idealFrontBiasAtTargetGPct.toFixed(1)}%</td>
        <td>${escapeHtml(brk.lockupOrder)}</td>
        <td>${brk.pedalForceFor1GN} N (${Math.round(brk.pedalForceFor1GN * 0.224809)} lbf)</td>
        <td>${brk.pedalTravelAtTargetGMm.toFixed(1)} mm</td>
        <td>${brk.frontRotorPeakTempC} °C (${escapeHtml(brk.thermalRiskLabel)})</td>
      </tr>
    </tbody>
  </table>

  <h2>3. Linked Workshop Projects &amp; Estimate</h2>
  ${
    car.lastQuoteSummary
      ? `<p><strong>Attached Shop Quote (${escapeHtml(car.lastQuoteSummary.quoteRef)}):</strong> ${escapeHtml(car.lastQuoteSummary.jobTitle)} — <strong>${escapeHtml(car.lastQuoteSummary.currency)}${car.lastQuoteSummary.grandTotal.toFixed(2)}</strong> (${car.lastQuoteSummary.itemCount} line items, updated ${escapeHtml(car.lastQuoteSummary.updatedAt.slice(0, 10))})</p>`
      : ''
  }
  <table>
    <thead>
      <tr><th>Project Name</th><th>Primary Workspace</th><th>Last Updated</th></tr>
    </thead>
    <tbody>${projectsHtml}</tbody>
  </table>

  <h2>4. Bundled Parametric CAD Scripts (Embedded in .zip &amp; .bundle.json · Strictly SI mm)</h2>
  <table>
    <thead>
      <tr><th>Script Filename</th><th>Hardware Part</th><th>CAD Engine</th></tr>
    </thead>
    <tbody>${cadListHtml}</tbody>
  </table>

  <h2>5. Workshop &amp; Scrutineering Sign-Off</h2>
  <div class="check-grid">
    <div class="check-box">☐ All suspension &amp; brake fasteners torqued + torque-witness paint marked (ISO 898-1)</div>
    <div class="check-box">☐ FIA 6-pole kill switch cuts ignition AND dumps alternator via 3 Ω 50 W resistor</div>
    <div class="check-box">☐ Wheel-to-caliper barrel (&gt;3 mm) &amp; spoke (&gt;2 mm) clearances verified at full lock</div>
    <div class="check-box">☐ Fluid lines, fuel cell vents, fire extinguisher &amp; harness angles scrutineered</div>
  </div>
  ${car.notes ? `<p style="margin-top:10px;"><strong>Build Notes:</strong> ${escapeHtml(car.notes)}</p>` : ''}
</body>
</html>`;
}

/**
 * Pure non-DOM Complete Car Build Pack `.zip` archive generator.
 * Packages Dossier HTML, JSON Manifest, Multi-Page Workshop Build Packet PDF,
 * Kerf-Compensated Nested CNC DXF + Sheet PDF, Individual 2D Flat DXFs,
 * 3D STEP AP214 Solids, and Parametric CadQuery (.py) / OpenSCAD (.scad) scripts.
 */
export function buildCarBuildPackZipBytes(
  car: CarProfile,
  linkedProjects: SavedProjectRecord[],
  options: CarBuildPackOptions = {}
): { zipBytes: Uint8Array; manifest: CarBuildPackManifest; entryNames: string[] } {
  const manifest = buildCarBuildPackManifest(car, linkedProjects, options);
  const ws = options.workspace ?? {};
  const unit: UnitSystem = ws.unit ?? 'mm';

  const entries: ZipEntryInput[] = [];

  // 00. Core Dossier, Manifest & Performance/Brake CSV Summary
  entries.push({
    name: '00-BUILD-DOSSIER.html',
    data: buildCarBuildPackDossierHtml(manifest),
  });
  entries.push({
    name: '00-BUILD-MANIFEST.json',
    data: JSON.stringify(manifest, null, 2),
  });
  const pSum = manifest.performanceSummary;
  const bSum = manifest.brakeSystemSummary;
  const perfBrakeCsvLines = [
    'Category,Metric,Value,Unit',
    `Vehicle,Car Profile,"${car.name.replace(/"/g, '""')}",`,
    `Performance,Running Mass,${pSum.runningMassKg},kg`,
    `Performance,Peak Engine Power,${pSum.peakEngineHp},hp`,
    `Performance,Power-to-Weight,${pSum.powerToWeightHpPerTonne},hp/tonne`,
    `Performance,0-60 mph,${pSum.time0To60MphSec ?? 'N/A'},s`,
    `Performance,0-100 km/h,${pSum.time0To100KmhSec ?? 'N/A'},s`,
    `Performance,0-100 mph,${pSum.time0To100MphSec ?? 'N/A'},s`,
    `Performance,Quarter Mile Time,${pSum.quarterMileTimeSec ?? 'N/A'},s`,
    `Performance,Quarter Mile Trap,${pSum.quarterMileTrapMph ?? 'N/A'},mph`,
    `Performance,Top Speed (mph),${pSum.topSpeedMph},mph`,
    `Performance,Top Speed (km/h),${pSum.topSpeedKmh},km/h`,
    `Performance,Top Speed Limiter,${pSum.topSpeedLimiter},`,
    `Performance,Mechanical Cornering G,${pSum.mechCorneringG},G`,
    `Performance,Cornering G at 100 mph,${pSum.aeroCorneringGAt100Mph},G`,
    `Performance,60-0 mph Braking Distance,${pSum.braking60To0M},m`,
    `Performance,Peak Braking Decel,${pSum.peakBrakingG},G`,
    `Brakes,Front Master Cylinder,${bSum.frontMcDiaIn},in`,
    `Brakes,Rear Master Cylinder,${bSum.rearMcDiaIn},in`,
    `Brakes,Pedal Ratio,${bSum.pedalRatio},:1`,
    `Brakes,Balance Bar Front Split,${bSum.balanceBarFrontPct},%`,
    `Brakes,Actual Front Brake Bias,${bSum.actualFrontBiasPct},%`,
    `Brakes,Ideal Front Bias at Target G,${bSum.idealFrontBiasAtTargetGPct},%`,
    `Brakes,Lockup Order,"${bSum.lockupOrder.replace(/"/g, '""')}",`,
    `Brakes,1.0G Pedal Effort,${bSum.pedalForceFor1GN},N`,
    `Brakes,Pedal Travel at Target G,${bSum.pedalTravelAtTargetGMm},mm`,
    `Brakes,Front Rotor Peak Temp,${bSum.frontRotorPeakTempC},C`,
    `Brakes,Thermal Risk,"${bSum.thermalRiskLabel.replace(/"/g, '""')}",`,
  ];
  entries.push({
    name: '01-PERFORMANCE-AND-BRAKE-SUMMARY.csv',
    data: perfBrakeCsvLines.join('\n'),
  });

  // 01. Printable Workshop Build Packet PDF
  try {
    const packetPdf = buildWorkshopBuildPacketPdf({
      carProfile: car,
      linkedProjects,
      unit,
      cageInput: ws.cageInput,
      cageResult: ws.cageResult,
      tubeInput: ws.tubeInput,
      tubeResult: ws.tubeResult,
      jointInput: ws.jointInput,
      jointResult: ws.jointResult,
      bracketInput: ws.bracketInput,
      bracketResult: ws.bracketResult,
      sheetInput: ws.sheetInput,
      sheetResult: ws.sheetResult,
      rollingInput: ws.rollingInput,
      rollingResult: ws.rollingResult,
    });
    const pdfBuf = packetPdf.output('arraybuffer');
    entries.push({
      name: '01-WORKSHOP-BUILD-PACKET.pdf',
      data: new Uint8Array(pdfBuf),
    });
  } catch {
    // Skip PDF if jsPDF environment fails
  }

  // 02. Laser / Plasma Nesting & Individual 2D Flat Pattern DXFs
  const nestCfg = ws.sheetNestConfig ?? createDefaultSheetNestConfig();
  const nestRes = calculateSheetNesting(nestCfg);
  if (nestRes.totalPartsPlaced > 0) {
    entries.push({
      name: '02-LASER-PLASMA-DXF/Nested-Sheet-AllSheets.dxf',
      data: buildSheetNestDXFString(nestCfg, nestRes),
    });
    try {
      const nestPdf = buildSheetNestPdf(nestCfg, nestRes, unit);
      entries.push({
        name: '02-LASER-PLASMA-DXF/Nested-Sheet-Layout.pdf',
        data: new Uint8Array(nestPdf.output('arraybuffer')),
      });
    } catch {
      // Ignore PDF failure
    }

    // Industrial CNC Plasma & Laser G-Code Programs
    for (let sIdx = 0; sIdx < nestRes.sheets.length; sIdx++) {
      const sheet = nestRes.sheets[sIdx];
      const gcodePlasma = generateCncGcode(
        sheet,
        createDefaultCncGcodeConfig('plasma', unit),
        sIdx
      );
      entries.push({
        name: `02-LASER-PLASMA-DXF/GCODE-CNC-PLASMA-Sheet-${sIdx + 1}.tap`,
        data: gcodePlasma.gcode,
      });
      const gcodeLaser = generateCncGcode(
        sheet,
        createDefaultCncGcodeConfig('laser', unit),
        sIdx
      );
      entries.push({
        name: `02-LASER-PLASMA-DXF/GCODE-CNC-LASER-Sheet-${sIdx + 1}.gcode`,
        data: gcodeLaser.gcode,
      });
    }
  }

  const pushDxfDoc = (relName: string, content: Uint8Array | string) => {
    entries.push({
      name: `02-LASER-PLASMA-DXF/${relName}`,
      data: content,
    });
  };

  if (ws.sheetInput && ws.sheetResult) {
    pushDxfDoc(
      '01-Sheet-Bend-Flat.dxf',
      serializeCadDocument(buildSheetCadDocument(ws.sheetInput, ws.sheetResult, unit, '2d'), 'dxf')
    );
  }
  if (ws.rollingInput && ws.rollingResult) {
    pushDxfDoc(
      '02-Plate-Roll-Blank.dxf',
      serializeCadDocument(
        buildRollingCadDocument(ws.rollingInput, ws.rollingResult, unit, '2d'),
        'dxf'
      )
    );
  }
  if (ws.panelFormingInput && ws.panelFormingResult) {
    pushDxfDoc(
      '03-Panel-Forming-Blank.dxf',
      serializeCadDocument(
        buildPanelFormingCadDocument(ws.panelFormingInput, ws.panelFormingResult, unit, '2d'),
        'dxf'
      )
    );
  }
  if (ws.bracketInput && ws.bracketResult) {
    pushDxfDoc(
      '04-Bracket-Flat-Pattern.dxf',
      serializeCadDocument(
        buildBracketCadDocument(ws.bracketInput, ws.bracketResult, unit, '2d'),
        'dxf'
      )
    );
  }
  if (ws.shrinkStretchInput && ws.shrinkStretchResult) {
    pushDxfDoc(
      '05-Shrink-Stretch-Blank.dxf',
      serializeCadDocument(
        buildShrinkStretchCadDocument(ws.shrinkStretchInput, ws.shrinkStretchResult, unit, '2d'),
        'dxf'
      )
    );
  }

  // Chassis gusset DXF from active/saved engineeringRefs snapshot or default
  const defWf = createDefaultWorkshopFabState();
  const savedWf = (options.engineeringRefsSnapshot?.workshopFab as Record<string, unknown> | undefined) ?? {};
  const gussetIn = {
    ...defWf.gusset,
    ...((savedWf.gusset as Partial<typeof defWf.gusset> | undefined) ?? {}),
  };
  const gussetRes = calculateChassisGusset(gussetIn);
  pushDxfDoc('06-Chassis-Gusset.dxf', buildChassisGussetDXFString(gussetIn, gussetRes, unit));

  // 03. 3D CAD STEP AP214 Solid Models
  const pushStep = (relName: string, content: string) => {
    entries.push({
      name: `03-3D-CAD-STEP/${relName}`,
      data: content,
    });
  };

  if (ws.cageInput && ws.cageResult) {
    pushStep(
      '01-Rollcage-Assembly.step',
      buildCageStepIgesString(ws.cageInput, ws.cageResult, unit, 'step').content
    );
  }
  if (ws.tubeInput && ws.tubeResult) {
    pushStep(
      '02-Tube-Bend.step',
      buildTubeStepIgesString(ws.tubeInput, ws.tubeResult, unit, 'step').content
    );
  }
  if (ws.jointInput && ws.jointResult) {
    pushStep(
      '03-Tube-Joint-Cope.step',
      buildJointStepIgesString(ws.jointInput, ws.jointResult, unit, 'step').content
    );
  }
  if (ws.bracketInput && ws.bracketResult) {
    pushStep(
      '04-Bracket-Solid.step',
      buildBracketStepIgesString(ws.bracketInput, ws.bracketResult, unit, 'step').content
    );
  }
  if (ws.sheetInput && ws.sheetResult) {
    pushStep(
      '05-Sheet-Bend.step',
      buildSheetStepIgesString(ws.sheetInput, ws.sheetResult, unit, 'step').content
    );
  }
  if (ws.rollingInput && ws.rollingResult) {
    pushStep(
      '06-Plate-Roll.step',
      buildRollingStepIgesString(ws.rollingInput, ws.rollingResult, unit, 'step').content
    );
  }
  if (ws.panelFormingInput && ws.panelFormingResult) {
    pushStep(
      '07-Panel-Forming.step',
      buildPanelFormingStepIgesString(ws.panelFormingInput, ws.panelFormingResult, unit, 'step').content
    );
  }
  if (ws.shrinkStretchInput && ws.shrinkStretchResult) {
    pushStep(
      '08-Shrink-Stretch.step',
      buildShrinkStretchStepIgesString(ws.shrinkStretchInput, ws.shrinkStretchResult, unit, 'step').content
    );
  }

  // 04. Parametric CadQuery (.py) & OpenSCAD (.scad) Hardware Scripts
  for (const script of manifest.parametricCadScripts) {
    entries.push({
      name: `04-PARAMETRIC-CAD-SCRIPTS/${script.filename}`,
      data: script.content,
    });
  }

  const zipBytes = buildZipBytes(entries);
  return {
    zipBytes,
    manifest,
    entryNames: entries.map((e) => e.name),
  };
}

function triggerBinaryDownload(bytes: Uint8Array, mime: string, filename: string): void {
  const blob = new Blob([bytes as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}

function readLocalStorageSnapshots(workspace?: CarBuildPackWorkspacePayload): CarBuildPackOptions {
  let savedColdCrank: { input?: ColdCrankInput; channels?: MotorsportPinoutChannel[] } | undefined;
  let savedFrontKinematics: FrontKinematicsInput | undefined;
  let sheetNestConfig: SheetNestConfig | undefined = workspace?.sheetNestConfig;

  if (typeof window !== 'undefined') {
    try {
      const rawCc = window.localStorage.getItem('formmet.coldCrankPinout.v1');
      if (rawCc) savedColdCrank = JSON.parse(rawCc);
    } catch {
      // Ignore storage read error
    }
    try {
      const rawFk = window.localStorage.getItem('formmet.frontKinematics.v1');
      if (rawFk) savedFrontKinematics = JSON.parse(rawFk);
    } catch {
      // Ignore storage read error
    }
    if (!sheetNestConfig) {
      sheetNestConfig = loadSheetNestConfig();
    }
  }

  return {
    coldCrankInput: savedColdCrank?.input,
    pinoutChannels: savedColdCrank?.channels,
    frontKinematicsInput: savedFrontKinematics,
    engineeringRefsSnapshot: readEngineeringRefsSnapshot(),
    wiringLoomSnapshot: readWiringLoomSnapshot(),
    workspace: {
      ...workspace,
      sheetNestConfig,
    },
  };
}

/**
 * True One-Click Complete Car Build Pack (.zip) Export:
 * Bundles Build Dossier HTML, Manifest JSON, Multi-Page Workshop Build Packet PDF,
 * Kerf-Compensated Nested CNC DXF + Sheet Map PDF, 2D Flat DXFs, 3D STEP AP214 Models,
 * and Parametric CadQuery/OpenSCAD scripts into a single organised `.zip` download.
 */
export function exportCompleteCarBuildPackZip(
  car: CarProfile,
  linkedProjects: SavedProjectRecord[],
  workspace?: CarBuildPackWorkspacePayload
): { manifest: CarBuildPackManifest; entryNames: string[] } {
  const opts = readLocalStorageSnapshots(workspace);
  const { zipBytes, manifest, entryNames } = buildCarBuildPackZipBytes(
    car,
    linkedProjects,
    opts
  );
  const slug = slugifyCar(car.name);
  triggerBinaryDownload(
    zipBytes,
    'application/zip',
    `formmet-car-build-pack-${slug}.zip`
  );
  return { manifest, entryNames };
}

/**
 * Backwards-compatible One-Click Car Build Pack entry point — now downloads the unified
 * `.zip` batch archive containing Dossier, JSON Manifest, PDF Build Packet, Nested DXFs,
 * 3D STEP solids, and Parametric CAD Scripts.
 */
export function exportOneClickCarBuildPack(
  car: CarProfile,
  linkedProjects: SavedProjectRecord[],
  workspace?: CarBuildPackWorkspacePayload
): CarBuildPackManifest {
  const { manifest } = exportCompleteCarBuildPackZip(car, linkedProjects, workspace);
  return manifest;
}
