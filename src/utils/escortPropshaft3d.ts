import * as THREE from 'three';
import {
  EscortDrivelineAngleType,
  EscortEnginePreset,
  EscortGearboxType,
  EscortPropshaftSpecType,
  SuggestedSolutionAction,
} from '../types/engineering';
import { resolveEscortGearboxType } from './escortEngineMockups3d';

export interface EscortPropshaftSpecInfo {
  id: EscortPropshaftSpecType;
  label: string;
  shortLabel: string;
  tubeOdMm: number;
  wallMm: number;
  material: 'steel' | 'alloy';
  isTwoPiece: boolean;
  ujSeries: string;
  balanceGrade: string;
  summary: string;
}

export const ESCORT_PROPSHAFT_SPEC_OPTIONS: EscortPropshaftSpecInfo[] = [
  {
    id: 'one-piece-hd-steel',
    label: '1-Piece HD Steel (Ø63.5×2.0 mm / 2.5" CDS)',
    shortLabel: '1-Pc 2.5" Steel',
    tubeOdMm: 63.5,
    wallMm: 2.0,
    material: 'steel',
    isTwoPiece: false,
    ujSeries: '1310 HD Forged / GKN Solid',
    balanceGrade: 'ISO 1940 G6.3 @ 7,500 RPM',
    summary:
      'Classic Boreham / Bailey Gr.4 1-piece shaft. Clean tunnel clearance; check critical whirling speed above ~6,500 shaft RPM with 5th overdrive.',
  },
  {
    id: 'one-piece-3in-steel',
    label: '1-Piece Large-Tube Steel (Ø76.2×2.0 mm / 3.0")',
    shortLabel: '1-Pc 3.0" Steel',
    tubeOdMm: 76.2,
    wallMm: 2.0,
    material: 'steel',
    isTwoPiece: false,
    ujSeries: '1310 / 1350 HD Competition',
    balanceGrade: 'ISO 1940 G6.3 @ 8,500 RPM',
    summary:
      'Raises critical whirling speed by ~21% for YB Turbo & LS V8 builds; requires checking Gr.4 rear tunnel & safety-hoop clearance.',
  },
  {
    id: 'one-piece-alloy',
    label: '1-Piece 6061-T6 Alloy (Ø76.2×3.2 mm / 3.0")',
    shortLabel: '1-Pc 3.0" Alloy',
    tubeOdMm: 76.2,
    wallMm: 3.2,
    material: 'alloy',
    isTwoPiece: false,
    ujSeries: '1350 Billet / Forged Yokes',
    balanceGrade: 'ISO 1940 G2.5 @ 9,000 RPM',
    summary:
      'Drops ~3.4 kg rotational inertia for crisper transient throttle response and higher critical speed; watch rear tunnel pinch on 3.0" OD.',
  },
  {
    id: 'two-piece-centre-bearing',
    label: '2-Piece w/ Centre Bearing (Ø50.8×2.0 mm)',
    shortLabel: '2-Pc Centre Brg',
    tubeOdMm: 50.8,
    wallMm: 2.0,
    material: 'steel',
    isTwoPiece: true,
    ujSeries: '3× 1310 HD + Billet Carrier',
    balanceGrade: 'ISO 1940 G6.3 @ 10,000+ RPM',
    summary:
      'Halves unsupported tube span via tunnel-mounted elastomer carrier bearing, pushing critical whirling speed above 18,000 RPM.',
  },
  {
    id: 'none',
    label: 'No Propshaft Mockup',
    shortLabel: 'No Propshaft',
    tubeOdMm: 0,
    wallMm: 0,
    material: 'steel',
    isTwoPiece: false,
    ujSeries: 'None',
    balanceGrade: 'N/A',
    summary: 'Hides propshaft, UJs, companion flange & safety hoops.',
  },
];

export interface EscortDrivelineAngleInfo {
  id: EscortDrivelineAngleType;
  label: string;
  shortLabel: string;
  gearboxTailDownDeg: number;
  pinionNoseUpDeg: number;
  summary: string;
}

export const ESCORT_DRIVELINE_ANGLE_OPTIONS: EscortDrivelineAngleInfo[] = [
  {
    id: 'matched-parallel',
    label: 'Parallel Z-Axis (3.2° Tail-Dn / 3.2° Nose-Up)',
    shortLabel: 'Parallel (0° Err)',
    gearboxTailDownDeg: 3.2,
    pinionNoseUpDeg: 3.2,
    summary:
      'Gearbox axis and Atlas pinion axis are parallel, giving ~1.5°–2.0° working UJ angle for needle lubrication and <0.2° phase cancellation error.',
  },
  {
    id: 'anti-squat-nose-down',
    label: 'Torque Wind-Up Comp (Pinion -2° Static)',
    shortLabel: 'Wind-Up (-2°)',
    gearboxTailDownDeg: 3.2,
    pinionNoseUpDeg: 1.2,
    summary:
      'Sets Atlas pinion 2° nose-down statically so full-throttle axle wind-up brings UJ angles into parallel cancellation under load.',
  },
  {
    id: 'zero-inline',
    label: 'Flat Engine / W-Opposed (+1.5° Pinion)',
    shortLabel: 'Unmatched (W-Err)',
    gearboxTailDownDeg: 0.0,
    pinionNoseUpDeg: 1.5,
    summary:
      'Demonstrates common swap setup error: flat 0° engine/box vs nose-up pinion creates non-cancelling W-angles & driveline boom.',
  },
];

export interface EscortPropshaftAnalysis {
  spec: EscortPropshaftSpecInfo;
  anglePreset: EscortDrivelineAngleInfo;
  gearboxLabel: string;
  gearboxType: string;
  ujToUjLengthMm: number;
  ujToUjLengthIn: number;
  weldToWeldTubeMm: number;
  frontSpanMm: number;
  rearSpanMm: number;
  frontUjDeg: number;
  rearUjDeg: number;
  centreUjDeg: number;
  ujMismatchDeg: number;
  peakTravelUjDeg: number;
  slipYokePlungeMm: number;
  recommendedSplineFreeMm: number;
  criticalSpeedRpm: number;
  safeContinuousRpm: number;
  maxDrivelineRpm: number;
  criticalSpeedMarginPct: number;
  tunnelClearanceMm: number;
  status: 'clear' | 'tight' | 'interference';
  criticalNotes: string[];
  suggestedSolution?: SuggestedSolutionAction;
}

export function getEscortGearboxOutputAnchor(
  enginePreset: EscortEnginePreset,
  frontAxleX: number,
  rideHeightMm: number,
  gearboxOption: EscortGearboxType = 'matched-default'
): { yokeUjX: number; crankY: number; gearboxName: string; maxEngineRpm: number; topGearRatio: number } {
  const crankY = rideHeightMm + 185;
  if (enginePreset === 'gm-ls-60-t5' && gearboxOption === 'matched-default') {
    return {
      yokeUjX: frontAxleX - 1107,
      crankY,
      gearboxName: 'Tremec T5 5-Spd (0.68 OD)',
      maxEngineRpm: 6800,
      topGearRatio: 0.68,
    };
  }

  let rearBlockX = frontAxleX - 235;
  let bellLen = 165;
  let maxEngineRpm = 8000;

  switch (enginePreset) {
    case 'ford-xflow-rocket':
      rearBlockX = frontAxleX - 235;
      bellLen = 162;
      maxEngineRpm = 7600;
      break;
    case 'ford-pinto-t9':
      rearBlockX = frontAxleX - 245;
      bellLen = 165;
      maxEngineRpm = 7500;
      break;
    case 'ford-bda-zf':
      rearBlockX = frontAxleX - 235;
      bellLen = 165;
      maxEngineRpm = 8800;
      break;
    case 'ford-yb-t5':
      rearBlockX = frontAxleX - 245;
      bellLen = 170;
      maxEngineRpm = 7600;
      break;
    case 'ford-zetec-t9':
      rearBlockX = frontAxleX - 242;
      bellLen = 165;
      maxEngineRpm = 7400;
      break;
    case 'ford-st170-t9':
      rearBlockX = frontAxleX - 242;
      bellLen = 165;
      maxEngineRpm = 7800;
      break;
    case 'ford-duratec-20-t9':
      rearBlockX = frontAxleX - 235;
      bellLen = 165;
      maxEngineRpm = 7500;
      break;
    case 'ford-duratec-nc6':
      rearBlockX = frontAxleX - 235;
      bellLen = 165;
      maxEngineRpm = 8200;
      break;
    case 'ford-ecoboost-10-i3':
      rearBlockX = frontAxleX - 210;
      bellLen = 165;
      maxEngineRpm = 6500;
      break;
    case 'ford-ecoboost-23-i4':
      rearBlockX = frontAxleX - 235;
      bellLen = 165;
      maxEngineRpm = 6800;
      break;
    case 'ford-millington-qbe60g':
      rearBlockX = frontAxleX - 235;
      bellLen = 165;
      maxEngineRpm = 9000;
      break;
    case 'rover-k18-t9':
      rearBlockX = frontAxleX - 225;
      bellLen = 165;
      maxEngineRpm = 7200;
      break;
    case 'rover-k19-vhpd-t9':
      rearBlockX = frontAxleX - 225;
      bellLen = 165;
      maxEngineRpm = 8000;
      break;
    case 'vauxhall-c20xe-t9':
      rearBlockX = frontAxleX - 255;
      bellLen = 170;
      maxEngineRpm = 8000;
      break;
    case 'vag-18t-t5':
      rearBlockX = frontAxleX - 235;
      bellLen = 190; // RWD Motorsport VAG 1.8T-to-T5 bellhousing (7.48 in / 190 mm)
      maxEngineRpm = 7300; // 6,800 stock rev-cut ceiling + 500 rpm
      break;
    case 'vag-20t-ea888-t5':
      rearBlockX = frontAxleX - 235;
      bellLen = 190; // Nominal T5 depth (custom EA888 bellhousing/adapter required)
      maxEngineRpm = 7300; // 6,800 stock CCZB hard cut + 500 rpm
      break;
    case 'gm-ls-60-t5':
      rearBlockX = frontAxleX - 290;
      bellLen = 165;
      maxEngineRpm = 6800;
      break;
    case 'none':
    default:
      rearBlockX = frontAxleX - 235;
      bellLen = 162;
      maxEngineRpm = 8000;
      break;
  }

  const resolvedGbox = resolveEscortGearboxType(enginePreset, gearboxOption);
  switch (resolvedGbox) {
    case 'rocket':
      return {
        yokeUjX: rearBlockX - bellLen - 575,
        crankY,
        gearboxName:
          enginePreset === 'none'
            ? 'Gr.4 Reference (Rocket / ZF)'
            : 'Ford Type-E Rocket 4-Spd (1:1)',
        maxEngineRpm,
        topGearRatio: 1.0,
      };
    case 'type9':
      return {
        yokeUjX: rearBlockX - bellLen - 654,
        crankY,
        gearboxName: 'Ford Type-9 5-Spd (0.82 OD)',
        maxEngineRpm,
        topGearRatio: 0.82,
      };
    case 'bgh-type9':
      return {
        yokeUjX: rearBlockX - bellLen - 654,
        crankY,
        gearboxName: 'BGH HD Type-9 5-Spd (E6/E7/E8 · 0.82 OD worst-case)',
        maxEngineRpm,
        topGearRatio: 0.82,
      };
    case 'zf-s5':
      return {
        yokeUjX: rearBlockX - bellLen - 570,
        crankY,
        gearboxName: 'ZF S5-18/3 Dog-Leg 5-Spd (1:1)',
        maxEngineRpm,
        topGearRatio: 1.0,
      };
    case 'mx5-nc6':
      return {
        yokeUjX: rearBlockX - 790,
        crankY,
        gearboxName: 'Mazda MX-5 NC 6-Spd (0.843 OD)',
        maxEngineRpm,
        topGearRatio: 0.843,
      };
    case 'quaife-qbe60g':
      return {
        yokeUjX: rearBlockX - bellLen - 590,
        crankY,
        gearboxName: 'Quaife QBE60G 6-Spd Sequential (1:1)',
        maxEngineRpm,
        topGearRatio: 1.0,
      };
    case 't5':
    default:
      return {
        yokeUjX: rearBlockX - bellLen - 657,
        crankY,
        gearboxName: 'BorgWarner / Tremec T5 5-Spd (0.80 OD)',
        maxEngineRpm,
        topGearRatio: 0.8,
      };
  }
}

export function calculateEscortPropshaftAnalysis(params: {
  enginePreset: EscortEnginePreset;
  gearboxOption?: EscortGearboxType;
  propshaftSpec: EscortPropshaftSpecType;
  drivelineAngle: EscortDrivelineAngleType;
  frontAxleX?: number;
  rearAxleX?: number;
  rideHeightMm?: number;
  travelMm?: number;
  isWattsLinkage?: boolean;
  skipSuggestion?: boolean;
}): EscortPropshaftAnalysis {
  const {
    enginePreset,
    gearboxOption = 'matched-default',
    propshaftSpec,
    drivelineAngle,
    frontAxleX = 1400,
    rearAxleX = -1000,
    rideHeightMm = 135,
    travelMm = 0,
    isWattsLinkage = false,
    skipSuggestion = false,
  } = params;

  const spec =
    ESCORT_PROPSHAFT_SPEC_OPTIONS.find((o) => o.id === propshaftSpec) ??
    ESCORT_PROPSHAFT_SPEC_OPTIONS[0];
  const anglePreset =
    ESCORT_DRIVELINE_ANGLE_OPTIONS.find((o) => o.id === drivelineAngle) ??
    ESCORT_DRIVELINE_ANGLE_OPTIONS[0];

  const gbox = getEscortGearboxOutputAnchor(
    enginePreset,
    frontAxleX,
    rideHeightMm,
    gearboxOption
  );
  const axleCenterY = rideHeightMm + 175;
  const pinionStaticX = rearAxleX + 165; // Atlas pinion flange UJ trunnion
  const pinionStaticY = axleCenterY - 24; // Atlas hypoid offset (-24 mm below axle centerline)

  const L_4LINK = 620;
  const computeAtTravel = (tMm: number) => {
    const clampedT = Math.max(-80, Math.min(80, tMm));
    const dxRear = Math.sqrt(Math.max(1000, L_4LINK * L_4LINK - clampedT * clampedT)) - L_4LINK;
    const dzRear = isWattsLinkage
      ? 0
      : Math.sqrt(Math.max(10000, 920 * 920 - clampedT * clampedT)) - 920;

    // Slight pinion pitch change (~1.1 deg / 80 mm) from 4-link geometry
    const dynPinionPitchDeg = (clampedT / 80) * -0.9;

    const pFront = new THREE.Vector3(gbox.yokeUjX, gbox.crankY, 0);
    const pRear = new THREE.Vector3(pinionStaticX + dxRear, pinionStaticY + clampedT, dzRear);

    // Gearbox output direction pointing rearward (-X), pitched down by gearboxTailDownDeg
    const gRad = THREE.MathUtils.degToRad(anglePreset.gearboxTailDownDeg);
    const dirGbox = new THREE.Vector3(-Math.cos(gRad), -Math.sin(gRad), 0).normalize();

    // Pinion rear-facing direction (-X): nose-up means rearward direction points down (-Y)
    const pRad = THREE.MathUtils.degToRad(anglePreset.pinionNoseUpDeg + dynPinionPitchDeg);
    const dirPinionRear = new THREE.Vector3(-Math.cos(pRad), -Math.sin(pRad), 0).normalize();

    if (spec.isTwoPiece) {
      // Centre bearing fixed to transmission tunnel bridge at x = -280 mm, slight step down
      const pMid = new THREE.Vector3(
        (gbox.yokeUjX + pinionStaticX) * 0.52,
        gbox.crankY - 18,
        0
      );
      const v1 = pMid.clone().sub(pFront);
      const v2 = pRear.clone().sub(pMid);
      const u1 = v1.clone().normalize();
      const u2 = v2.clone().normalize();
      const a1 = THREE.MathUtils.radToDeg(dirGbox.angleTo(u1));
      const aMid = THREE.MathUtils.radToDeg(u1.angleTo(u2));
      const a2 = THREE.MathUtils.radToDeg(u2.angleTo(dirPinionRear));
      return {
        totalLenMm: v1.length() + v2.length(),
        frontSpanMm: v1.length(),
        rearSpanMm: v2.length(),
        frontUjDeg: a1,
        centreUjDeg: aMid,
        rearUjDeg: a2,
        mismatchDeg: Math.abs(a1 - a2 + aMid * 0.35),
      };
    }

    const vShaft = pRear.clone().sub(pFront);
    const uShaft = vShaft.clone().normalize();
    const frontDeg = THREE.MathUtils.radToDeg(dirGbox.angleTo(uShaft));
    const rearDeg = THREE.MathUtils.radToDeg(uShaft.angleTo(dirPinionRear));

    // Check Z-vs-W mode in vertical XY plane for true torsional cancellation
    const shaftSlope = Math.atan2(uShaft.y, -uShaft.x); // rad
    const gboxSlope = -gRad;
    const pinionSlope = -pRad;
    const signedDiff1 = shaftSlope - gboxSlope;
    const signedDiff2 = pinionSlope - shaftSlope;
    // In Z-configuration, signedDiff1 and signedDiff2 have OPPOSITE signs -> sum near 0 cancels!
    // In W-configuration (same signs), angles ADD instead of cancelling!
    const compoundResidualDeg = THREE.MathUtils.radToDeg(
      Math.abs(signedDiff1 + signedDiff2)
    );

    return {
      totalLenMm: vShaft.length(),
      frontSpanMm: vShaft.length(),
      rearSpanMm: 0,
      frontUjDeg: frontDeg,
      centreUjDeg: 0,
      rearUjDeg: rearDeg,
      mismatchDeg: compoundResidualDeg,
    };
  };

  const staticMetrics = computeAtTravel(travelMm);
  const bumpMetrics = computeAtTravel(80);
  const droopMetrics = computeAtTravel(-80);
  const staticZero = computeAtTravel(0);

  const minLen = Math.min(staticZero.totalLenMm, bumpMetrics.totalLenMm, droopMetrics.totalLenMm);
  const maxLen = Math.max(staticZero.totalLenMm, bumpMetrics.totalLenMm, droopMetrics.totalLenMm);
  const slipYokePlungeMm = Number((maxLen - minLen).toFixed(1));
  const recommendedSplineFreeMm = Math.max(20, Math.ceil(slipYokePlungeMm + 16));

  // Euler-Bernoulli first critical whirling speed (pin-pin hollow shaft):
  // N_cr = (30 * PI / L^2) * sqrt( E * (D^2 + d^2) / (16 * rho) )
  const criticalSpanMm = spec.isTwoPiece
    ? Math.max(staticZero.frontSpanMm, staticZero.rearSpanMm)
    : staticZero.totalLenMm;
  const spanM = Math.max(0.35, (criticalSpanMm - 80) / 1000); // weld-to-weld tube length in m
  const odM = (spec.tubeOdMm || 63.5) / 1000;
  const idM = Math.max(0.01, odM - (2 * (spec.wallMm || 2.0)) / 1000);
  const E = spec.material === 'alloy' ? 68.9e9 : 205e9;
  const rho = spec.material === 'alloy' ? 2700 : 7850;
  const criticalSpeedRpm =
    spec.id === 'none'
      ? 0
      : Math.round(
          ((30 * Math.PI) / (spanM * spanM)) *
            Math.sqrt((E * (odM * odM + idM * idM)) / (16 * rho))
        );
  const safeContinuousRpm = Math.round(criticalSpeedRpm * 0.8);
  const maxDrivelineRpm = Math.round(gbox.maxEngineRpm / gbox.topGearRatio);
  const criticalSpeedMarginPct =
    criticalSpeedRpm > 0
      ? Number((((safeContinuousRpm - maxDrivelineRpm) / maxDrivelineRpm) * 100).toFixed(1))
      : 0;

  // Tunnel clearance: Gr.4 tunnel width tapers to ±102 mm (204 mm total) near rear floor arch
  // Safety hoop (6 mm wall) wraps shaft + radial air gap
  const tubeRadiusMm = spec.tubeOdMm * 0.5;
  const tunnelHalfWidthMinMm = 102;
  const tunnelClearanceMm =
    spec.id === 'none'
      ? 90
      : Number((tunnelHalfWidthMinMm - (tubeRadiusMm + 28)).toFixed(1));

  const peakTravelUjDeg = Number(
    Math.max(
      staticMetrics.frontUjDeg,
      staticMetrics.rearUjDeg,
      bumpMetrics.frontUjDeg,
      bumpMetrics.rearUjDeg,
      droopMetrics.frontUjDeg,
      droopMetrics.rearUjDeg
    ).toFixed(2)
  );

  const criticalNotes: string[] = [];
  let status: 'clear' | 'tight' | 'interference' = 'clear';

  if (spec.id !== 'none') {
    if (criticalSpeedMarginPct < 0) {
      status = 'interference';
      criticalNotes.push(
        `CRITICAL WHIRL ALERT: 80% safe shaft speed (${safeContinuousRpm.toLocaleString()} RPM) is below max ${gbox.gearboxName} overdrive speed (${maxDrivelineRpm.toLocaleString()} RPM) over ${Math.round(criticalSpanMm - 80)} mm span. Upgrade to Ø76.2 mm (3") tube or 2-Piece Centre Bearing shaft.`
      );
    } else if (criticalSpeedMarginPct < 15) {
      if (status === 'clear') status = 'tight';
      criticalNotes.push(
        `Tight critical speed reserve (+${criticalSpeedMarginPct}% to 80% limit @ ${safeContinuousRpm.toLocaleString()} RPM). Spin-balance dynamically to ${spec.balanceGrade} with yokes in-phase.`
      );
    } else {
      criticalNotes.push(
        `Healthy critical whirling margin: ${criticalSpeedRpm.toLocaleString()} RPM critical (${safeContinuousRpm.toLocaleString()} RPM 80% safe vs ${maxDrivelineRpm.toLocaleString()} RPM peak).`
      );
    }

    if (staticMetrics.mismatchDeg > 1.5) {
      status = 'interference';
      criticalNotes.push(
        `UJ PHASE / ANGLE MISMATCH (${staticMetrics.mismatchDeg.toFixed(1)}°): Exceeds 1.5° cancellation limit — causes booming vibration & accelerated needle-roller wear. Shim gearbox mount or set Atlas pinion parallel.`
      );
    } else if (
      staticMetrics.frontUjDeg < 0.5 ||
      staticMetrics.rearUjDeg < 0.5
    ) {
      if (status === 'clear') status = 'tight';
      criticalNotes.push(
        `LOW UJ WORKING ANGLE (<0.5°): Needle rollers will not rotate inside cups, causing false brinelling. Target 1.0°–3.0° parallel offset.`
      );
    }

    if (spec.tubeOdMm >= 75) {
      if (status === 'clear') status = 'tight';
      criticalNotes.push(
        `Ø76.2 mm (3.0") large-tube propshaft + MSA safety catcher hoop leaves ~${tunnelClearanceMm} mm/side inside the rear tunnel throat — trim seat-belt anchor studs & handbrake clevis.`
      );
    }

    criticalNotes.push(
      `Yokes MUST be welded strictly in-phase (0° clocking). Leave ${recommendedSplineFreeMm} mm free plunge on gearbox slip yoke (${slipYokePlungeMm} mm kinematic plunge across ±80 mm travel) + bolt-in front/rear FIA safety hoops.`
    );
  }

  let suggestedSolution: SuggestedSolutionAction | undefined;
  if (!skipSuggestion && spec.id !== 'none' && status !== 'clear') {
    const hdCandidate = calculateEscortPropshaftAnalysis({
      enginePreset,
      gearboxOption,
      propshaftSpec: 'one-piece-hd-steel',
      drivelineAngle: 'matched-parallel',
      frontAxleX,
      rearAxleX,
      rideHeightMm,
      travelMm: 0,
      isWattsLinkage,
      skipSuggestion: true,
    });
    if (hdCandidate.status === 'clear') {
      const onlyAngleIssue = spec.id === 'one-piece-hd-steel';
      suggestedSolution = {
        id: 'propshaft-hd-parallel',
        label: onlyAngleIssue
          ? 'Set Parallel Z-Axis Driveline Angles'
          : 'Fit 1-Pc 2.5" Steel Shaft & Parallel UJs',
        description: onlyAngleIssue
          ? 'Aligns gearbox tail (-3.2°) and Atlas pinion (+3.2°) in parallel Z-configuration (<0.2° UJ cancellation error).'
          : 'Switches to 1-Piece Ø63.5 mm (2.5") HD Steel shaft with parallel 3.2° Z-axis UJs for clean tunnel clearance & Balanced OK speed margin.',
        patch: {
          escortPropshaftSpec: 'one-piece-hd-steel',
          escortDrivelineAngle: 'matched-parallel',
        },
      };
    } else {
      suggestedSolution = {
        id: 'propshaft-two-piece-parallel',
        label: 'Fit 2-Pc Centre-Bearing Shaft & Parallel UJs',
        description:
          'Splits unsupported span via tunnel carrier bearing (pushing critical speed >18,000 RPM, +48 mm tunnel clearance) and aligns UJs to 3.2° parallel Z-axis.',
        patch: {
          escortPropshaftSpec: 'two-piece-centre-bearing',
          escortDrivelineAngle: 'matched-parallel',
        },
      };
    }
  }

  return {
    spec,
    anglePreset,
    gearboxLabel: gbox.gearboxName,
    gearboxType: gbox.gearboxName,
    ujToUjLengthMm: Number(staticMetrics.totalLenMm.toFixed(1)),
    ujToUjLengthIn: Number((staticMetrics.totalLenMm / 25.4).toFixed(2)),
    weldToWeldTubeMm: Math.max(200, Math.round(staticMetrics.totalLenMm - 96)),
    frontSpanMm: Number(staticMetrics.frontSpanMm.toFixed(1)),
    rearSpanMm: Number(staticMetrics.rearSpanMm.toFixed(1)),
    frontUjDeg: Number(staticMetrics.frontUjDeg.toFixed(2)),
    rearUjDeg: Number(staticMetrics.rearUjDeg.toFixed(2)),
    centreUjDeg: Number(staticMetrics.centreUjDeg.toFixed(2)),
    ujMismatchDeg: Number(staticMetrics.mismatchDeg.toFixed(2)),
    peakTravelUjDeg,
    slipYokePlungeMm,
    recommendedSplineFreeMm,
    criticalSpeedRpm,
    safeContinuousRpm,
    maxDrivelineRpm,
    criticalSpeedMarginPct,
    tunnelClearanceMm,
    status,
    criticalNotes,
    suggestedSolution,
  };
}

export interface EscortPropshaftController {
  updateTravel: (dxRear: number, travelMm: number, dzRear: number) => void;
}

export interface EscortPropshaft3DContext {
  cageRoot: THREE.Group;
  rearAxleParent: THREE.Group;
  rideHeightMm: number;
  frontAxleX: number;
  rearAxleX: number;
  enginePreset: EscortEnginePreset;
  gearboxOption?: EscortGearboxType;
  propshaftSpec: EscortPropshaftSpecType;
  drivelineAngle: EscortDrivelineAngleType;
  isSoftwareGl: boolean;
  disposableGeos: THREE.BufferGeometry[];
  disposableMats: THREE.Material[];
  matBracketSteel: THREE.Material;
  matAxleCase: THREE.Material;
  matBilletSilver: THREE.Material;
  matChrome: THREE.Material;
  matGoldCad: THREE.Material;
}

const _upY = new THREE.Vector3(0, 1, 0);
const _vFront = new THREE.Vector3();
const _vRear = new THREE.Vector3();
const _vDir = new THREE.Vector3();

export function buildEscortPropshaft3D(
  ctx: EscortPropshaft3DContext
): EscortPropshaftController | null {
  const {
    cageRoot,
    rearAxleParent,
    rideHeightMm,
    frontAxleX,
    rearAxleX,
    enginePreset,
    gearboxOption = 'matched-default',
    propshaftSpec,
    drivelineAngle,
    isSoftwareGl,
    disposableGeos,
    disposableMats,
    matBracketSteel,
    matAxleCase,
    matBilletSilver,
    matChrome,
    matGoldCad,
  } = ctx;

  if (propshaftSpec === 'none') return null;

  const spec =
    ESCORT_PROPSHAFT_SPEC_OPTIONS.find((o) => o.id === propshaftSpec) ??
    ESCORT_PROPSHAFT_SPEC_OPTIONS[0];
  const angleInfo =
    ESCORT_DRIVELINE_ANGLE_OPTIONS.find((o) => o.id === drivelineAngle) ??
    ESCORT_DRIVELINE_ANGLE_OPTIONS[0];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  const matShaftTube = trackMat(
    new THREE.MeshStandardMaterial(
      spec.material === 'alloy'
        ? { color: 0xdbeafe, metalness: 0.9, roughness: 0.2 }
        : { color: 0x1e293b, metalness: 0.55, roughness: 0.34 }
    )
  );
  const matHoopSteel = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b, // High-vis zinc/amber safety catcher hoops
      metalness: 0.45,
      roughness: 0.38,
    })
  );
  const matCarrierRubber = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.06,
      roughness: 0.86,
    })
  );

  const gbox = getEscortGearboxOutputAnchor(
    enginePreset,
    frontAxleX,
    rideHeightMm,
    gearboxOption
  );
  const axleCenterY = rideHeightMm + 175;
  const pinionFlangeX = rearAxleX + 148;
  const pinionUjStaticX = rearAxleX + 165;
  const pinionY = axleCenterY - 24;

  // 1. Atlas Differential Pinion Snout, Oil Seal & 4-Bolt Companion Flange (moves with rearAxleParent)
  const pinionNeck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(36, 46, 56, 16)),
    matAxleCase
  );
  pinionNeck.rotation.z = Math.PI * 0.5;
  pinionNeck.position.set(rearAxleX + 112, pinionY, 0);
  pinionNeck.castShadow = !isSoftwareGl;

  const companionFlange = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(48, 48, 16, 18)),
    matBilletSilver
  );
  companionFlange.rotation.z = Math.PI * 0.5;
  companionFlange.position.set(pinionFlangeX, pinionY, 0);

  const flangeBoltGeo = trackGeo(new THREE.CylinderGeometry(4.5, 4.5, 24, 6));
  flangeBoltGeo.rotateZ(Math.PI * 0.5);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const b = new THREE.Mesh(flangeBoltGeo, matGoldCad);
    b.position.set(pinionFlangeX + 3, pinionY + Math.sin(a) * 34, Math.cos(a) * 34);
    rearAxleParent.add(b);
  }
  rearAxleParent.add(pinionNeck, companionFlange);

  // Reference Gearbox Tailseal Collar when Chassis Only (enginePreset === 'none')
  if (enginePreset === 'none') {
    const refTail = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(42, 34, 68, 16)),
      matBracketSteel
    );
    refTail.rotation.z = -Math.PI * 0.5;
    refTail.position.set(gbox.yokeUjX + 64, gbox.crankY, 0);
    cageRoot.add(refTail);
  }

  // Helper: Build a detailed 1310/1350 Cross-Pin UJ Assembly + Yoke Ears + Needle Cups
  const buildUJJoint = (
    yokeRadius = 26,
    axisMode: 'horizontal' | 'vertical' = 'vertical'
  ): THREE.Group => {
    const grp = new THREE.Group();
    const spiderCore = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(16, 44, 16)),
      matGoldCad
    );
    const spiderCross = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(16, 16, 44)),
      matGoldCad
    );
    const earGeo = trackGeo(new THREE.BoxGeometry(36, 10, 22));
    const earTop = new THREE.Mesh(earGeo, matBilletSilver);
    earTop.position.set(0, yokeRadius, 0);
    const earBot = new THREE.Mesh(earGeo, matBilletSilver);
    earBot.position.set(0, -yokeRadius, 0);
    const earSideA = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(36, 22, 10)),
      matBilletSilver
    );
    earSideA.position.set(0, 0, yokeRadius);
    const earSideB = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(36, 22, 10)),
      matBilletSilver
    );
    earSideB.position.set(0, 0, -yokeRadius);

    // 4 needle-roller bearing caps
    const capGeo = trackGeo(new THREE.CylinderGeometry(10, 10, 8, 12));
    for (const dy of [-yokeRadius + 2, yokeRadius - 2]) {
      const c = new THREE.Mesh(capGeo, matChrome);
      c.position.set(0, dy, 0);
      grp.add(c);
    }
    const capZGeo = trackGeo(new THREE.CylinderGeometry(10, 10, 8, 12));
    capZGeo.rotateX(Math.PI * 0.5);
    for (const dz of [-yokeRadius + 2, yokeRadius - 2]) {
      const c = new THREE.Mesh(capZGeo, matChrome);
      c.position.set(0, 0, dz);
      grp.add(c);
    }

    if (axisMode === 'horizontal') {
      grp.rotation.x = Math.PI * 0.25;
    }
    grp.add(spiderCore, spiderCross, earTop, earBot, earSideA, earSideB);
    return grp;
  };

  // Helper: Build a Bolt-In Motorsport UK / FIA Steel Propshaft Safety Catcher Loop
  const addSafetyCatcherLoop = (loopX: number, centerY: number, innerClearR: number) => {
    const loopGrp = new THREE.Group();
    loopGrp.position.set(loopX, centerY, 0);
    const hoopR = innerClearR + 14;
    const strap = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(hoopR, 5.5, 8, 24)),
      matHoopSteel
    );
    strap.rotation.y = Math.PI * 0.5;
    loopGrp.add(strap);

    // Side mounting gusset tabs & bolts anchoring catcher loop up to tunnel cheeks (±112 mm)
    for (const s of [1, -1] as const) {
      const tab = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(28, 34, 18)),
        matBracketSteel
      );
      tab.position.set(0, 12, s * (hoopR + 8));
      const bolt = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(5, 5, 22, 6)),
        matGoldCad
      );
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(0, 18, s * (hoopR + 12));
      loopGrp.add(tab, bolt);
    }
    cageRoot.add(loopGrp);
  };

  const tubeRadius = spec.tubeOdMm * 0.5;
  const frontStatic = new THREE.Vector3(gbox.yokeUjX, gbox.crankY, 0);
  const rearStatic = new THREE.Vector3(pinionUjStaticX, pinionY, 0);
  const staticSpan = frontStatic.distanceTo(rearStatic);

  // Chromed Splined Front Slip Yoke Barrel sliding inside gearbox tailhousing seal
  const slipBarrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(23, 23, 86, 16)),
    matChrome
  );
  slipBarrel.rotation.z = Math.PI * 0.5;
  slipBarrel.rotation.y = THREE.MathUtils.degToRad(angleInfo.gearboxTailDownDeg);
  slipBarrel.position.set(gbox.yokeUjX + 34, gbox.crankY, 0);
  cageRoot.add(slipBarrel);

  // Twin Bolt-In Safety Catcher Hoops (Front UJ + Rear Atlas Nose)
  addSafetyCatcherLoop(gbox.yokeUjX - 115, gbox.crankY - 6, tubeRadius);
  addSafetyCatcherLoop(pinionUjStaticX + 120, pinionY + 6, tubeRadius);

  const frontUJ = buildUJJoint(27, 'vertical');
  frontUJ.position.copy(frontStatic);
  const rearUJ = buildUJJoint(27, 'vertical');
  rearUJ.position.copy(rearStatic);
  cageRoot.add(frontUJ, rearUJ);

  // Build helper for a balanced propshaft tube + tapered weld yokes + balance weights
  const makeShaftSection = (sectionLen: number): THREE.Group => {
    const secGrp = new THREE.Group();
    const usableTubeLen = Math.max(80, sectionLen - 96);

    const tubeMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(tubeRadius, tubeRadius, usableTubeLen, 20)),
      matShaftTube
    );
    tubeMesh.castShadow = !isSoftwareGl;
    secGrp.add(tubeMesh);

    // Tapered forged weld-on end cones transitioning tube OD -> UJ yoke neck
    const coneTop = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(23, tubeRadius, 36, 18)),
      matBilletSilver
    );
    coneTop.position.y = usableTubeLen * 0.5 + 18;

    const coneBot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(tubeRadius, 23, 36, 18)),
      matBilletSilver
    );
    coneBot.position.y = -(usableTubeLen * 0.5 + 18);

    // TIG-welded dynamic balance trim weights + yellow phasing index stripe
    const weightGeo = trackGeo(new THREE.BoxGeometry(16, 26, 4));
    const wtA = new THREE.Mesh(weightGeo, matChrome);
    wtA.position.set(0, usableTubeLen * 0.5 - 28, tubeRadius + 1.5);
    const wtB = new THREE.Mesh(weightGeo, matChrome);
    wtB.position.set(tubeRadius + 1.5, -(usableTubeLen * 0.5 - 28), 0);
    wtB.rotation.y = Math.PI * 0.5;

    const phaseStripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4, usableTubeLen - 40, 2)),
      matHoopSteel
    );
    phaseStripe.position.set(0, 0, tubeRadius + 0.8);

    secGrp.add(coneTop, coneBot, wtA, wtB, phaseStripe);
    return secGrp;
  };

  if (spec.isTwoPiece) {
    // 2-Piece Propshaft with Tunnel-Mounted Centre Carrier Bearing + 3rd Centre UJ
    const pMid = new THREE.Vector3(
      (gbox.yokeUjX + pinionUjStaticX) * 0.52,
      gbox.crankY - 18,
      0
    );
    const frontLenStatic = frontStatic.distanceTo(pMid);
    const rearLenStatic = pMid.distanceTo(rearStatic);

    // Tunnel Crossmember Bridge + Rubber-Isolated Billet Centre Bearing Carrier
    const carrierBridge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(54, 18, 224)),
      matBracketSteel
    );
    carrierBridge.position.set(pMid.x, pMid.y + 42, 0);

    const carrierHoop = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(48, 48, 36, 18)),
      matBilletSilver
    );
    carrierHoop.rotation.z = Math.PI * 0.5;
    carrierHoop.position.copy(pMid);

    const carrierDonut = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(40, 40, 40, 18)),
      matCarrierRubber
    );
    carrierDonut.rotation.z = Math.PI * 0.5;
    carrierDonut.position.copy(pMid);
    cageRoot.add(carrierBridge, carrierHoop, carrierDonut);

    const frontSec = makeShaftSection(frontLenStatic);
    _vDir.subVectors(pMid, frontStatic).normalize();
    frontSec.position.copy(frontStatic).add(pMid).multiplyScalar(0.5);
    frontSec.quaternion.setFromUnitVectors(_upY, _vDir);

    const centreUJ = buildUJJoint(25, 'vertical');
    centreUJ.position.copy(pMid);

    const rearSec = makeShaftSection(rearLenStatic);
    _vDir.subVectors(rearStatic, pMid).normalize();
    rearSec.position.copy(pMid).add(rearStatic).multiplyScalar(0.5);
    rearSec.quaternion.setFromUnitVectors(_upY, _vDir);

    cageRoot.add(frontSec, centreUJ, rearSec);

    return {
      updateTravel: (dxRear: number, travelMm: number, dzRear: number) => {
        _vRear.set(pinionUjStaticX + dxRear, pinionY + travelMm, dzRear);
        _vDir.subVectors(_vRear, pMid);
        const curRearLen = _vDir.length();
        if (curRearLen < 40) return;

        rearSec.position.copy(pMid).add(_vRear).multiplyScalar(0.5);
        _vDir.normalize();
        rearSec.quaternion.setFromUnitVectors(_upY, _vDir);
        rearSec.scale.set(1, curRearLen / Math.max(1, rearLenStatic), 1);

        rearUJ.position.copy(_vRear);
        rearUJ.quaternion.setFromUnitVectors(_upY, _vDir);
      },
    };
  }

  // 1-Piece Competition Propshaft (Steel 2.5", Steel 3.0", or 6061-T6 Alloy 3.0")
  const mainSec = makeShaftSection(staticSpan);
  _vDir.subVectors(rearStatic, frontStatic).normalize();
  mainSec.position.copy(frontStatic).add(rearStatic).multiplyScalar(0.5);
  mainSec.quaternion.setFromUnitVectors(_upY, _vDir);
  cageRoot.add(mainSec);

  return {
    updateTravel: (dxRear: number, travelMm: number, dzRear: number) => {
      _vRear.set(pinionUjStaticX + dxRear, pinionY + travelMm, dzRear);
      const dy = _vRear.y - frontStatic.y;
      const dz = _vRear.z;
      const horizSq = Math.max(1000, staticSpan * staticSpan - dy * dy - dz * dz);
      const exactFrontX = _vRear.x + Math.sqrt(horizSq);
      const plungeShiftX = exactFrontX - frontStatic.x;

      _vFront.set(exactFrontX, frontStatic.y, 0);
      slipBarrel.position.x = gbox.yokeUjX + 34 + plungeShiftX;

      _vDir.subVectors(_vRear, _vFront);
      if (_vDir.lengthSq() < 1600) return;

      mainSec.position.copy(_vFront).add(_vRear).multiplyScalar(0.5);
      _vDir.normalize();
      mainSec.quaternion.setFromUnitVectors(_upY, _vDir);

      frontUJ.position.copy(_vFront);
      frontUJ.quaternion.setFromUnitVectors(_upY, _vDir);
      rearUJ.position.copy(_vRear);
      rearUJ.quaternion.setFromUnitVectors(_upY, _vDir);
    },
  };
}
