// ============================================================================
// CUSTOM CAR WORKSHOP ENGINEERING MATH — PART B (REFS 39–43)
// Ref 39: Bonnet / Fender Louvre Layout & Punch Guide
// Ref 40: Custom Alloy Fuel Tank / Boot-Floor Cell Designer
// Ref 41: Wheel-Tub & Arch Clearance Sweeper
// Ref 42: Brake & Fuel Hardline Flare & Fitting Reference
// Ref 43: Plasma / Oxy-Fuel Cutting Parameters & Kerf Guide
// ============================================================================

export type CustomWorkshopToolIdB =
  | 'louvre-layout-guide'
  | 'custom-fuel-tank'
  | 'wheel-tub-arch-sweeper'
  | 'hardline-flare-fittings'
  | 'plasma-oxy-cutting';

// ============================================================================
// REF 39: BONNET / FENDER LOUVRE LAYOUT & PUNCH GUIDE
// ============================================================================

export type LouvreSheetAlloy = 'mild-steel' | 'aluminum-3003' | 'aluminum-5052' | 'stainless-304';

export interface LouvreLayoutInput {
  panelZoneWidthMm: number; // Usable flat panel width
  panelZoneLengthMm: number; // Usable flat panel length (front to rear)
  louvreWidthMm: number; // Die mouth width (e.g. 50.8, 76.2, 101.6 mm)
  louvreDepthMm: number; // Dome front-to-back footprint (typically 18–26 mm)
  louvreMouthHeightMm: number; // Open vent mouth rise (typically 6–11 mm)
  columns: number;
  rowsPerColumn: number;
  rowPitchMm: number; // Center-to-center pitch along length
  columnGapMm: number; // Flat web between adjacent columns
  staggerPct: number; // 0 = aligned, 50 = brick-staggered alternate columns
  taperAngleDeg: number; // Optional fan/taper angle following bonnet crease (deg)
  sheetThicknessMm: number;
  sheetAlloy: LouvreSheetAlloy;
}

export interface LouvrePunchPoint {
  index: number;
  col: number;
  row: number;
  cxMm: number;
  cyMm: number;
  angleDeg: number;
}

export interface LouvreLayoutResult {
  totalLouvres: number;
  points: LouvrePunchPoint[];
  patternWidthMm: number;
  patternLengthMm: number;
  sideMarginMm: number;
  endMarginMm: number;
  flatWebBetweenRowsMm: number;
  singleVentAreaCm2: number;
  totalVentAreaCm2: number;
  totalVentAreaIn2: number;
  openAreaPct: number;
  pressForceKn: number;
  pressForceUsTons: number;
  fitsPanel: boolean;
  warnings: string[];
  notes: string[];
}

export function createDefaultLouvreLayoutInput(): LouvreLayoutInput {
  return {
    panelZoneWidthMm: 460,
    panelZoneLengthMm: 520,
    louvreWidthMm: 76.2, // 3" classic hot-rod / motorsport louvre die
    louvreDepthMm: 22,
    louvreMouthHeightMm: 8.5,
    columns: 3,
    rowsPerColumn: 10,
    rowPitchMm: 38,
    columnGapMm: 34,
    staggerPct: 0,
    taperAngleDeg: 0,
    sheetThicknessMm: 1.2,
    sheetAlloy: 'mild-steel',
  };
}

export function calculateLouvreLayout(input: LouvreLayoutInput): LouvreLayoutResult {
  const cols = Math.max(1, Math.min(12, Math.round(input.columns)));
  const rows = Math.max(1, Math.min(35, Math.round(input.rowsPerColumn)));
  const w = Math.max(20, input.louvreWidthMm);
  const d = Math.max(10, input.louvreDepthMm);
  const h = Math.max(3, input.louvreMouthHeightMm);
  const rowPitch = Math.max(d + 4, input.rowPitchMm);
  const colPitch = w + Math.max(8, input.columnGapMm);

  const staggerMm = (Math.max(0, Math.min(50, input.staggerPct)) / 100) * rowPitch;
  const patternWidthMm = cols * w + (cols - 1) * Math.max(8, input.columnGapMm);
  const patternLengthMm = (rows - 1) * rowPitch + d + (cols > 1 ? staggerMm : 0);

  const sideMarginMm = (input.panelZoneWidthMm - patternWidthMm) / 2;
  const endMarginMm = (input.panelZoneLengthMm - patternLengthMm) / 2;
  const flatWebBetweenRowsMm = rowPitch - d;

  const points: LouvrePunchPoint[] = [];
  let idx = 1;
  const startX = (input.panelZoneWidthMm - patternWidthMm) / 2 + w / 2;
  const startY = (input.panelZoneLengthMm - patternLengthMm) / 2 + d / 2;
  const centerX = input.panelZoneWidthMm / 2;

  for (let c = 0; c < cols; c++) {
    const colBaseX = startX + c * colPitch;
    const colOffsetY = c % 2 === 1 ? staggerMm : 0;
    const relFromCenter = cols > 1 ? (colBaseX - centerX) / (patternWidthMm / 2) : 0;
    const colAngleDeg = relFromCenter * input.taperAngleDeg;
    const tanA = Math.tan((colAngleDeg * Math.PI) / 180);

    for (let r = 0; r < rows; r++) {
      const cy = startY + colOffsetY + r * rowPitch;
      const cx = colBaseX + (cy - input.panelZoneLengthMm / 2) * tanA;
      points.push({
        index: idx++,
        col: c + 1,
        row: r + 1,
        cxMm: Number(cx.toFixed(1)),
        cyMm: Number(cy.toFixed(1)),
        angleDeg: Number(colAngleDeg.toFixed(1)),
      });
    }
  }

  // Parabolic mouth open area ≈ (2/3) * width * mouthHeight
  const singleVentAreaCm2 = ((2 / 3) * w * h) / 100;
  const totalLouvres = cols * rows;
  const totalVentAreaCm2 = singleVentAreaCm2 * totalLouvres;
  const totalVentAreaIn2 = totalVentAreaCm2 / 6.4516;
  const zoneAreaCm2 = Math.max(1, (input.panelZoneWidthMm * input.panelZoneLengthMm) / 100);
  const openAreaPct = (totalVentAreaCm2 / zoneAreaCm2) * 100;

  // Punch tonnage: shear across louvre mouth width + stretch-forming dome
  const shearStrengthMpa: Record<LouvreSheetAlloy, number> = {
    'mild-steel': 320,
    'aluminum-3003': 115,
    'aluminum-5052': 165,
    'stainless-304': 460,
  };
  const tau = shearStrengthMpa[input.sheetAlloy];
  // Progressive shear (0.72× due to die shear rake) + stretch forming (≈ 35% of shear load)
  const shearForceN = w * input.sheetThicknessMm * tau * 0.72;
  const formForceN = w * input.sheetThicknessMm * tau * 0.36 * (h / 8);
  const pressForceKn = (shearForceN + formForceN) / 1000;
  const pressForceUsTons = pressForceKn / 8.8964;

  const fitsPanel = sideMarginMm >= 18 && endMarginMm >= 18;
  const warnings: string[] = [];
  const notes: string[] = [];

  if (!fitsPanel) {
    warnings.push(
      `Pattern margins (${sideMarginMm.toFixed(0)} mm side / ${endMarginMm.toFixed(0)} mm end) are below 18 mm die-flange clearance — reduce rows/columns or enlarge panel zone.`
    );
  }
  if (flatWebBetweenRowsMm < 12) {
    warnings.push(
      `Flat web between louvre rows (${flatWebBetweenRowsMm.toFixed(1)} mm) is tight (< 12 mm) — high risk of panel bowing / oil-canning.`
    );
  }
  if (input.columnGapMm < 20) {
    warnings.push(
      `Column gap (${input.columnGapMm} mm) is narrow (< 20 mm) — verify lower die body width clears previously punched domes.`
    );
  }
  if (input.sheetThicknessMm > 1.6 && input.sheetAlloy === 'mild-steel') {
    warnings.push(`Steel over 1.6 mm (16 ga) causes heavy springback & high die edge wear.`);
  }

  notes.push(
    `Punch from the outside row inward or alternate every second louvre to balance sheet shrinkage and prevent banana bowing.`
  );
  notes.push(
    `Run a light wipe of tapping fluid / wax on the male dome before each stroke — especially on 3003/5052 aluminum to prevent galling.`
  );

  return {
    totalLouvres,
    points,
    patternWidthMm,
    patternLengthMm,
    sideMarginMm,
    endMarginMm,
    flatWebBetweenRowsMm,
    singleVentAreaCm2,
    totalVentAreaCm2,
    totalVentAreaIn2,
    openAreaPct,
    pressForceKn,
    pressForceUsTons,
    fitsPanel,
    warnings,
    notes,
  };
}

// ============================================================================
// REF 40: CUSTOM ALLOY FUEL TANK / BOOT-FLOOR CELL DESIGNER
// ============================================================================

export type FuelTankShape = 'rectangular' | 'sloped-boot';
export type FuelFluidType = 'gasoline' | 'e85' | 'diesel';

export interface CustomFuelTankInput {
  shape: FuelTankShape;
  widthMm: number; // Left-to-right width
  depthMm: number; // Front-to-back depth
  frontHeightMm: number; // Height at front bulkhead wall
  rearHeightMm: number; // Height at rear wall (used when shape === 'sloped-boot')
  wallThicknessMm: number; // Typical 2.0, 2.5, 3.0 mm 5052-H32
  bafflesWidthwise: number; // Vertical baffles running front-to-back (dividing width)
  bafflesDepthwise: number; // Vertical baffles running left-to-right (dividing depth)
  hasSumpCollector: boolean; // Bottom internal collector box with trap doors
  hasAntiSloshFoam: boolean; // Reticulated FIA explosion-suppressant foam (~3% volume loss)
  usablePct: number; // Typical 94% usable
  fuelType: FuelFluidType;
  feedAnSize: string;
  returnAnSize: string;
  ventAnSize: string;
}

export interface FuelTankPanelCut {
  part: string;
  qty: number;
  widthMm: number;
  heightMm: number;
  notes: string;
}

export interface CustomFuelTankResult {
  grossVolumeL: number;
  netUsableVolumeL: number;
  netUsableUkGal: number;
  netUsableUsGal: number;
  dryTankMassKg: number;
  fuelMassKg: number;
  wetTotalMassKg: number;
  maxUnsupportedSpanMm: number;
  totalWeldSeamM: number;
  totalSheetAreaM2: number;
  cutList: FuelTankPanelCut[];
  warnings: string[];
  notes: string[];
}

export function createDefaultCustomFuelTankInput(): CustomFuelTankInput {
  return {
    shape: 'sloped-boot',
    widthMm: 760,
    depthMm: 340,
    frontHeightMm: 260,
    rearHeightMm: 200,
    wallThicknessMm: 2.5,
    bafflesWidthwise: 2,
    bafflesDepthwise: 1,
    hasSumpCollector: true,
    hasAntiSloshFoam: true,
    usablePct: 94,
    fuelType: 'gasoline',
    feedAnSize: 'AN-8',
    returnAnSize: 'AN-6',
    ventAnSize: 'AN-6 (Rollover Valve)',
  };
}

export function calculateCustomFuelTank(input: CustomFuelTankInput): CustomFuelTankResult {
  const W = Math.max(180, input.widthMm);
  const D = Math.max(140, input.depthMm);
  const Hf = Math.max(100, input.frontHeightMm);
  const Hr = input.shape === 'sloped-boot' ? Math.max(80, input.rearHeightMm) : Hf;
  const t = Math.max(1.5, input.wallThicknessMm);

  // Internal dimensions
  const Wi = Math.max(50, W - 2 * t);
  const Di = Math.max(50, D - 2 * t);
  const Hfi = Math.max(50, Hf - 2 * t);
  const Hri = Math.max(50, Hr - 2 * t);
  const HavgI = (Hfi + Hri) / 2;

  const grossVolumeL = (Wi * Di * HavgI) / 1e6;
  const baffleVolDeductionL =
    ((input.bafflesWidthwise * Di * HavgI * t + input.bafflesDepthwise * Wi * HavgI * t) * 0.72) / 1e6;
  const foamMult = input.hasAntiSloshFoam ? 0.97 : 1.0;
  const netUsableVolumeL = Math.max(
    1,
    (grossVolumeL - baffleVolDeductionL) * foamMult * (Math.max(70, Math.min(99, input.usablePct)) / 100)
  );
  const netUsableUkGal = netUsableVolumeL / 4.54609;
  const netUsableUsGal = netUsableVolumeL / 3.78541;

  // Sloped top panel length
  const topSlopeLenMm = Math.hypot(D, Math.abs(Hf - Hr));

  const cutList: FuelTankPanelCut[] = [
    {
      part: 'Bottom Floor Plate',
      qty: 1,
      widthMm: W,
      heightMm: D,
      notes: 'Add 2× drain/sump ports if using external surge pot',
    },
    {
      part: input.shape === 'sloped-boot' ? 'Sloped Top Lid Plate' : 'Top Lid Plate',
      qty: 1,
      widthMm: W,
      heightMm: Number(topSlopeLenMm.toFixed(1)),
      notes: 'Cut sender flange, filler neck & AN-6 rollover vent bungs',
    },
    {
      part: 'Front Bulkhead Wall',
      qty: 1,
      widthMm: W,
      heightMm: Hf,
      notes: 'Outside corner butt-joint or folded flange',
    },
    {
      part: 'Rear Wall',
      qty: 1,
      widthMm: W,
      heightMm: Hr,
      notes: 'Mount weld-on pickup / return AN bungs low',
    },
    {
      part: input.shape === 'sloped-boot' ? 'Left / Right Trapezoid End Caps' : 'Left / Right End Caps',
      qty: 2,
      widthMm: D,
      heightMm: Math.max(Hf, Hr),
      notes: input.shape === 'sloped-boot' ? `Tapered ${Hf} mm front → ${Hr} mm rear` : 'Rectangular end caps',
    },
  ];

  if (input.bafflesWidthwise > 0) {
    cutList.push({
      part: 'Transverse Anti-Slosh Baffles (Front-to-Back)',
      qty: input.bafflesWidthwise,
      widthMm: Number(Di.toFixed(1)),
      heightMm: Number(Math.max(Hfi, Hri).toFixed(1)),
      notes: '20 mm corner mouse-holes bottom/top + Ø50 mm lightening holes',
    });
  }
  if (input.bafflesDepthwise > 0) {
    cutList.push({
      part: 'Longitudinal Anti-Slosh Baffles (Left-to-Right)',
      qty: input.bafflesDepthwise,
      widthMm: Number(Wi.toFixed(1)),
      heightMm: Number(HavgI.toFixed(1)),
      notes: 'Slot & tab intersect with transverse baffles',
    });
  }
  if (input.hasSumpCollector) {
    cutList.push({
      part: 'Internal Collector Sump Box (140×140×80)',
      qty: 1,
      widthMm: 560,
      heightMm: 80,
      notes: 'Fold 4-sided box around pickup with 2× Viton flapper trap doors',
    });
  }

  // Sheet surface area & mass (5052-H32 aluminum = 2680 kg/m³)
  const outerAreaMm2 =
    W * D +
    W * topSlopeLenMm +
    W * Hf +
    W * Hr +
    2 * D * ((Hf + Hr) / 2);
  const baffleAreaMm2 =
    (input.bafflesWidthwise * Di * HavgI + input.bafflesDepthwise * Wi * HavgI) * 0.72 +
    (input.hasSumpCollector ? 560 * 80 : 0);
  const totalSheetAreaM2 = (outerAreaMm2 + baffleAreaMm2) / 1e6;
  const dryTankMassKg = totalSheetAreaM2 * (t / 1000) * 2680 + 0.85; // +0.85 kg for bungs, cap, sender & weld bead

  const fuelDensityKgL: Record<FuelFluidType, number> = {
    gasoline: 0.745,
    e85: 0.785,
    diesel: 0.835,
  };
  const fuelMassKg = netUsableVolumeL * fuelDensityKgL[input.fuelType];
  const wetTotalMassKg = dryTankMassKg + fuelMassKg;

  const spanW = W / (input.bafflesWidthwise + 1);
  const spanD = D / (input.bafflesDepthwise + 1);
  const maxUnsupportedSpanMm = Math.max(spanW, spanD);

  // Total outer perimeter TIG seam length + tack/stitch welds on baffles
  const outerSeamsMm = 4 * W + 2 * D + 2 * topSlopeLenMm + 2 * Hf + 2 * Hr;
  const baffleSeamsMm = (input.bafflesWidthwise * (Di + HavgI) + input.bafflesDepthwise * (Wi + HavgI)) * 0.5;
  const totalWeldSeamM = (outerSeamsMm + baffleSeamsMm) / 1000;

  const warnings: string[] = [];
  const notes: string[] = [];

  if (maxUnsupportedSpanMm > 320 && t < 3.0) {
    warnings.push(
      `Unsupported panel span (${maxUnsupportedSpanMm.toFixed(0)} mm) exceeds 320 mm for ${t} mm alloy — add an extra baffle or step up to 3.0 mm 5052-H32 to prevent fatigue cracking.`
    );
  }
  if (input.bafflesWidthwise === 0 && W > 420) {
    warnings.push(
      `Wide tank (${W} mm) has zero widthwise baffles — severe cornering fuel surge & slosh weight shift.`
    );
  }
  if (t < 2.0) {
    warnings.push(`Wall thickness under 2.0 mm is not recommended for structural automotive fuel cells.`);
  }
  if (input.fuelType === 'e85' && input.hasAntiSloshFoam) {
    notes.push(
      `E85 Alert: use ONLY blue/black alcohol-compatible ester-free FIA foam — standard yellow gasoline foam disintegrates in E85.`
    );
  }

  notes.push(
    `Pressure-test completed TIG seams to 0.25–0.35 bar (4–5 psi) max with soapy water — never exceed 0.5 bar on a flat-sided tank.`
  );
  notes.push(
    `Mount tank using padded alloy straps & neoprene isolation strips; never hard-bolt thin tank walls directly to a flexing floor.`
  );

  return {
    grossVolumeL,
    netUsableVolumeL,
    netUsableUkGal,
    netUsableUsGal,
    dryTankMassKg,
    fuelMassKg,
    wetTotalMassKg,
    maxUnsupportedSpanMm,
    totalWeldSeamM,
    totalSheetAreaM2,
    cutList,
    warnings,
    notes,
  };
}

// ============================================================================
// REF 41: WHEEL-TUB & ARCH CLEARANCE SWEEPER
// ============================================================================

export interface WheelTubSweeperInput {
  tireWidthMm: number; // e.g. 245
  aspectRatioPct: number; // e.g. 40
  rimDiaIn: number; // e.g. 17
  wheelWidthIn: number; // e.g. 9.0
  wheelOffsetEtMm: number; // Positive ET pulls wheel inward
  scrubRadiusMm: number; // Steering pivot horizontal offset from tire center (front only)
  maxSteerAngleDeg: number; // 0 for rear wheel tub; 32–55° for front/drift
  bumpTravelMm: number; // Upward wheel travel to full bump stop
  droopTravelMm: number; // Downward droop travel
  staticCamberDeg: number; // Negative = top tilted inward (e.g. -2.5)
  camberGainDegPer100Mm: number; // Additional negative camber gain per 100 mm bump (e.g. -1.8)
  safetyClearanceMm: number; // Radial & lateral clearance margin (typically 15–20 mm)
  currentInnerRailFromHubMm: number; // Distance from hub mounting face inward to chassis rail/tub wall
  currentOuterArchFromHubMm: number; // Distance from hub mounting face outward to fender lip
}

export interface WheelTubSweeperResult {
  tireOuterDiaMm: number;
  tireRadiusMm: number;
  sidewallHeightMm: number;
  effectiveSectionWidthMm: number;
  backspacingMm: number;
  frontspacingMm: number;
  staticInnerTireFromHubMm: number;
  staticOuterTireFromHubMm: number;
  sweptInnerMaxFromHubMm: number;
  sweptOuterMaxFromHubMm: number;
  sweptForeAftRadiusMm: number;
  requiredTubRadiusMm: number;
  requiredTubInnerWidthMm: number;
  requiredTubBlankArcLenMm: number;
  innerClearanceMarginMm: number;
  outerArchMarginMm: number;
  archFlareNeededMm: number;
  innerNotchNeededMm: number;
  warnings: string[];
  notes: string[];
}

export function createDefaultWheelTubSweeperInput(): WheelTubSweeperInput {
  return {
    tireWidthMm: 245,
    aspectRatioPct: 40,
    rimDiaIn: 17,
    wheelWidthIn: 9.0,
    wheelOffsetEtMm: 22,
    scrubRadiusMm: 28,
    maxSteerAngleDeg: 38,
    bumpTravelMm: 85,
    droopTravelMm: 65,
    staticCamberDeg: -2.2,
    camberGainDegPer100Mm: -1.6,
    safetyClearanceMm: 18,
    currentInnerRailFromHubMm: 155,
    currentOuterArchFromHubMm: 120,
  };
}

export function calculateWheelTubSweeper(input: WheelTubSweeperInput): WheelTubSweeperResult {
  const rimDiaMm = input.rimDiaIn * 25.4;
  const sidewallHeightMm = input.tireWidthMm * (input.aspectRatioPct / 100);
  const tireOuterDiaMm = rimDiaMm + 2 * sidewallHeightMm;
  const tireRadiusMm = tireOuterDiaMm / 2;

  // Rim width slightly influences mounted section width
  const wheelWidthMm = input.wheelWidthIn * 25.4;
  const effectiveSectionWidthMm = Math.max(input.tireWidthMm, wheelWidthMm + 12);
  const halfTireW = effectiveSectionWidthMm / 2;

  const backspacingMm = wheelWidthMm / 2 + input.wheelOffsetEtMm + 12.7; // +0.5" rim flange
  const frontspacingMm = wheelWidthMm / 2 - input.wheelOffsetEtMm + 12.7;

  // Static inner & outer tire edges relative to hub mounting face (inward positive, outward positive)
  const staticInnerTireFromHubMm = halfTireW + input.wheelOffsetEtMm;
  const staticOuterTireFromHubMm = halfTireW - input.wheelOffsetEtMm;

  // Sweep tire corners across steering angles [-maxSteer, +maxSteer] and bump/droop camber
  const maxSteerRad = (Math.max(0, Math.min(62, input.maxSteerAngleDeg)) * Math.PI) / 180;
  const bumpCamberRad =
    ((input.staticCamberDeg + (input.camberGainDegPer100Mm * input.bumpTravelMm) / 100) * Math.PI) /
    180;
  const staticCamberRad = (input.staticCamberDeg * Math.PI) / 180;

  // Negative camber tilts the top of the tire inward (+), positive camber tilts it outward (-)
  const camberInwardShiftBumpMm = tireRadiusMm * Math.sin(-bumpCamberRad);
  const camberInwardShiftStaticMm = tireRadiusMm * Math.sin(-staticCamberRad);

  // Steering sweep in plan view around kingpin pivot:
  // Pivot is located inward from wheel centerline by scrubRadiusMm (approx at hub center)
  // Tire corners relative to kingpin pivot (x = fore/aft, y = lateral inward positive):
  // Wheel center lateral y_c = -scrubRadius (outward from kingpin), corners at (±R, y_c ± halfTireW)
  const yCenter = -input.scrubRadiusMm;
  const corners: Array<[number, number]> = [
    [tireRadiusMm, yCenter + halfTireW],
    [tireRadiusMm, yCenter - halfTireW],
    [-tireRadiusMm, yCenter + halfTireW],
    [-tireRadiusMm, yCenter - halfTireW],
  ];

  let maxInwardFromPivot = yCenter + halfTireW;
  let maxOutwardFromPivot = -(yCenter - halfTireW);
  let maxForeAft = tireRadiusMm;

  const steps = maxSteerRad > 0 ? 24 : 0;
  for (let i = -steps; i <= steps; i++) {
    const a = steps > 0 ? (i / steps) * maxSteerRad : 0;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    for (const [cx, cy] of corners) {
      const rx = cx * ca - cy * sa;
      const ry = cx * sa + cy * ca;
      if (ry > maxInwardFromPivot) maxInwardFromPivot = ry;
      if (-ry > maxOutwardFromPivot) maxOutwardFromPivot = -ry;
      if (Math.abs(rx) > maxForeAft) maxForeAft = Math.abs(rx);
    }
  }

  // Convert pivot-relative back to hub-face-relative (wheel center is at +ET inward from hub face)
  const steerExtraInwardMm = Math.max(0, maxInwardFromPivot - (yCenter + halfTireW));
  const steerExtraOutwardMm = Math.max(0, maxOutwardFromPivot - -(yCenter - halfTireW));

  // Worst-case inner excursion occurs at full bump + full lock + camber tilt inward
  const sweptInnerMaxFromHubMm =
    staticInnerTireFromHubMm + steerExtraInwardMm + camberInwardShiftBumpMm;
  // Worst-case outer excursion occurs near static/droop camber + full lock
  const sweptOuterMaxFromHubMm =
    staticOuterTireFromHubMm + steerExtraOutwardMm - camberInwardShiftStaticMm * 0.35;

  const sweptForeAftRadiusMm = maxForeAft;
  const requiredTubRadiusMm = sweptForeAftRadiusMm + input.safetyClearanceMm;
  const requiredTubInnerWidthMm =
    sweptInnerMaxFromHubMm + input.safetyClearanceMm + Math.max(0, sweptOuterMaxFromHubMm);

  // Semicircular tub wrapper arc length (180° arch + 2× 50 mm vertical legs to floor)
  const requiredTubBlankArcLenMm = Math.PI * requiredTubRadiusMm + 100;

  const innerClearanceMarginMm =
    input.currentInnerRailFromHubMm - (sweptInnerMaxFromHubMm + input.safetyClearanceMm);
  const outerArchMarginMm =
    input.currentOuterArchFromHubMm - (sweptOuterMaxFromHubMm + input.safetyClearanceMm);

  const innerNotchNeededMm = innerClearanceMarginMm < 0 ? Math.abs(innerClearanceMarginMm) : 0;
  const archFlareNeededMm = outerArchMarginMm < 0 ? Math.abs(outerArchMarginMm) : 0;

  const warnings: string[] = [];
  const notes: string[] = [];

  if (innerNotchNeededMm > 0) {
    warnings.push(
      `Tire hits inner rail/tub by ${innerNotchNeededMm.toFixed(0)} mm (including ${input.safetyClearanceMm} mm safety buffer). Mini-tub / chassis notch inward by at least ${Math.ceil(innerNotchNeededMm)} mm or reduce wheel ET.`
    );
  }
  if (archFlareNeededMm > 0) {
    warnings.push(
      `Tire protrudes past outer fender lip by ${archFlareNeededMm.toFixed(0)} mm. Roll/pull arch, fit +${Math.ceil(archFlareNeededMm)} mm bubble/box flares, or increase wheel ET.`
    );
  }
  if (input.maxSteerAngleDeg >= 45 && input.scrubRadiusMm > 35) {
    notes.push(
      `High lock (${input.maxSteerAngleDeg}°) with ${input.scrubRadiusMm} mm scrub radius swings tire corners aggressively fore/aft — check firewall seam and front caster bar clearance.`
    );
  }

  notes.push(
    `Fabricate replacement wheel-tub band from 1.2 mm (18 ga) mild steel or 1.6 mm 3003 aluminum: strip length ${Math.round(requiredTubBlankArcLenMm)} mm × width ${Math.round(sweptInnerMaxFromHubMm + input.safetyClearanceMm)} mm.`
  );
  notes.push(
    `Always cycle suspension through full bump without springs (with bump-stop compressed) at full lock left & right before final welding.`
  );

  return {
    tireOuterDiaMm,
    tireRadiusMm,
    sidewallHeightMm,
    effectiveSectionWidthMm,
    backspacingMm,
    frontspacingMm,
    staticInnerTireFromHubMm,
    staticOuterTireFromHubMm,
    sweptInnerMaxFromHubMm,
    sweptOuterMaxFromHubMm,
    sweptForeAftRadiusMm,
    requiredTubRadiusMm,
    requiredTubInnerWidthMm,
    requiredTubBlankArcLenMm,
    innerClearanceMarginMm,
    outerArchMarginMm,
    archFlareNeededMm,
    innerNotchNeededMm,
    warnings,
    notes,
  };
}

// ============================================================================
// REF 42: BRAKE & FUEL HARDLINE FLARE & FITTING REFERENCE
// ============================================================================

export type HardlineTubeSizeId =
  | '3/16-in'
  | '1/4-in'
  | '5/16-in'
  | '3/8-in'
  | '1/2-in'
  | '6mm'
  | '8mm'
  | '10mm';

export type HardlineMaterialId =
  | 'cunifer-90-10'
  | 'bundy-steel'
  | 'stainless-304-seamless'
  | 'alloy-3003-fuel';

export type HardlineFlareType =
  | 'sae-45-double'
  | 'din-iso-bubble'
  | 'an-jic-37-single';

export interface HardlineFlareInput {
  tubeSizeId: HardlineTubeSizeId;
  materialId: HardlineMaterialId;
  flareType: HardlineFlareType;
  systemApplication: 'hydraulic-brake' | 'efi-fuel' | 'carb-fuel' | 'oil-cooler';
  operatingPressureBar: number;
  runLengthMm: number;
  num90Bends: number;
}

export interface HardlineFittingSpecRow {
  tubeSize: string;
  odMm: number;
  anDash: string;
  sae45Thread: string;
  dinBubbleThread: string;
  an37Thread: string;
  wrenchHex: string;
  typicalUse: string;
}

export interface HardlineFlareResult {
  odMm: number;
  wallMm: number;
  idMm: number;
  burstPressureBar: number;
  safeWorkingPressureBar: number;
  pressureSafetyFactor: number;
  minBendRadiusMm: number;
  flareAllowancePerEndMm: number;
  recommendedCutLengthMm: number;
  matchingNutThreads: string;
  seatConeAngleDeg: number;
  compatibilityStatus: 'safe' | 'caution' | 'unsafe';
  warnings: string[];
  notes: string[];
  referenceMatrix: HardlineFittingSpecRow[];
}

export const HARDLINE_FITTING_MATRIX: HardlineFittingSpecRow[] = [
  {
    tubeSize: '3/16" (4.76 mm)',
    odMm: 4.76,
    anDash: 'AN-3',
    sae45Thread: '3/8"-24 UNF',
    dinBubbleThread: 'M10 × 1.0',
    an37Thread: '3/8"-24 UNF (JIC)',
    wrenchHex: '10 mm / 3/8"',
    typicalUse: 'Primary brake lines & hydraulic clutch',
  },
  {
    tubeSize: '1/4" (6.35 mm)',
    odMm: 6.35,
    anDash: 'AN-4',
    sae45Thread: '7/16"-24 UNS',
    dinBubbleThread: 'M12 × 1.0',
    an37Thread: '7/16"-20 UNF (JIC)',
    wrenchHex: '12 mm / 7/16"',
    typicalUse: 'Heavy rear brake feed / hydraulic clutch',
  },
  {
    tubeSize: '5/16" (7.94 mm)',
    odMm: 7.94,
    anDash: 'AN-5',
    sae45Thread: '1/2"-20 UNF',
    dinBubbleThread: 'M14 × 1.5',
    an37Thread: '1/2"-20 UNF (JIC)',
    wrenchHex: '14 mm / 9/16"',
    typicalUse: 'OEM fuel feed & return (<300 HP)',
  },
  {
    tubeSize: '3/8" (9.52 mm)',
    odMm: 9.52,
    anDash: 'AN-6',
    sae45Thread: '5/8"-18 UNF',
    dinBubbleThread: 'M16 × 1.5',
    an37Thread: '9/16"-18 UNF (JIC)',
    wrenchHex: '16 mm / 5/8"',
    typicalUse: 'EFI fuel feed/return (300–650 HP) & trans cooler',
  },
  {
    tubeSize: '1/2" (12.70 mm)',
    odMm: 12.7,
    anDash: 'AN-8',
    sae45Thread: '3/4"-16 UNF',
    dinBubbleThread: 'M18 × 1.5',
    an37Thread: '3/4"-16 UNF (JIC)',
    wrenchHex: '19 mm / 3/4"',
    typicalUse: 'High-HP / E85 fuel feed (650–1100 HP) & oil',
  },
  {
    tubeSize: '6 mm Metric',
    odMm: 6.0,
    anDash: '≈ AN-4',
    sae45Thread: 'Use 1/4" SAE',
    dinBubbleThread: 'M12 × 1.0',
    an37Thread: 'Metric Tube Sleeve',
    wrenchHex: '12 mm',
    typicalUse: 'European clutch / rear brake / air-locker',
  },
  {
    tubeSize: '8 mm Metric',
    odMm: 8.0,
    anDash: '≈ AN-5',
    sae45Thread: 'Use 5/16" SAE',
    dinBubbleThread: 'M14 × 1.5',
    an37Thread: 'Metric Tube Sleeve',
    wrenchHex: '14 mm',
    typicalUse: 'OEM European EFI fuel rail hardlines',
  },
  {
    tubeSize: '10 mm Metric',
    odMm: 10.0,
    anDash: '≈ AN-6',
    sae45Thread: 'Use 3/8" SAE',
    dinBubbleThread: 'M16 × 1.5',
    an37Thread: 'Metric Tube Sleeve',
    wrenchHex: '17 mm',
    typicalUse: 'High-flow European EFI feed / return lines',
  },
];

const TUBE_GEOMETRY: Record<HardlineTubeSizeId, { odMm: number; wallMm: number; matrixIdx: number }> = {
  '3/16-in': { odMm: 4.76, wallMm: 0.71, matrixIdx: 0 },
  '1/4-in': { odMm: 6.35, wallMm: 0.71, matrixIdx: 1 },
  '5/16-in': { odMm: 7.94, wallMm: 0.89, matrixIdx: 2 },
  '3/8-in': { odMm: 9.52, wallMm: 0.89, matrixIdx: 3 },
  '1/2-in': { odMm: 12.7, wallMm: 0.89, matrixIdx: 4 },
  '6mm': { odMm: 6.0, wallMm: 0.9, matrixIdx: 5 },
  '8mm': { odMm: 8.0, wallMm: 1.0, matrixIdx: 6 },
  '10mm': { odMm: 10.0, wallMm: 1.0, matrixIdx: 7 },
};

const HARDLINE_MAT_PROPS: Record<
  HardlineMaterialId,
  { name: string; utsMpa: number; minBendMult: number; brakeApproved: boolean }
> = {
  'cunifer-90-10': {
    name: 'CuNiFer 90/10 Copper-Nickel (C70600)',
    utsMpa: 310,
    minBendMult: 3.0,
    brakeApproved: true,
  },
  'bundy-steel': {
    name: 'PVF-Coated Bundy Steel',
    utsMpa: 365,
    minBendMult: 3.5,
    brakeApproved: true,
  },
  'stainless-304-seamless': {
    name: '304 Annealed Seamless Stainless',
    utsMpa: 550,
    minBendMult: 4.0,
    brakeApproved: true,
  },
  'alloy-3003-fuel': {
    name: '3003-O Seamless Aluminum Fuel Tube',
    utsMpa: 110,
    minBendMult: 3.2,
    brakeApproved: false,
  },
};

export function createDefaultHardlineFlareInput(): HardlineFlareInput {
  return {
    tubeSizeId: '3/16-in',
    materialId: 'cunifer-90-10',
    flareType: 'sae-45-double',
    systemApplication: 'hydraulic-brake',
    operatingPressureBar: 110,
    runLengthMm: 1250,
    num90Bends: 4,
  };
}

export function calculateHardlineFlare(input: HardlineFlareInput): HardlineFlareResult {
  const geom = TUBE_GEOMETRY[input.tubeSizeId];
  const mat = HARDLINE_MAT_PROPS[input.materialId];
  const row = HARDLINE_FITTING_MATRIX[geom.matrixIdx];

  const odMm = geom.odMm;
  const wallMm = geom.wallMm;
  const idMm = Math.max(1, odMm - 2 * wallMm);

  // Barlow's formula: P_burst = (2 * UTS * t) / OD (in MPa -> ×10 for bar)
  const burstPressureBar = ((2 * mat.utsMpa * wallMm) / odMm) * 10;
  const safeWorkingPressureBar = burstPressureBar / 4.0; // Standard 4:1 hydraulic safety factor
  const pressureSafetyFactor = burstPressureBar / Math.max(1, input.operatingPressureBar);

  const minBendRadiusMm = Number((odMm * mat.minBendMult).toFixed(1));
  const flareAllowancePerEndMm =
    input.flareType === 'sae-45-double'
      ? Number((odMm * 0.95).toFixed(1))
      : input.flareType === 'din-iso-bubble'
      ? Number((odMm * 0.72).toFixed(1))
      : Number((odMm * 0.55).toFixed(1));

  // Cut length = run centerline length + 2× flare fold-up allowance - bend gain (~0.43 * R per 90° bend)
  const bendGainTotalMm = input.num90Bends * (0.43 * minBendRadiusMm);
  const recommendedCutLengthMm = Math.max(
    50,
    input.runLengthMm + 2 * flareAllowancePerEndMm - bendGainTotalMm
  );

  const seatConeAngleDeg = input.flareType === 'an-jic-37-single' ? 37 : 45;
  const matchingNutThreads =
    input.flareType === 'sae-45-double'
      ? row.sae45Thread
      : input.flareType === 'din-iso-bubble'
      ? row.dinBubbleThread
      : row.an37Thread;

  const warnings: string[] = [];
  const notes: string[] = [];

  let compatibilityStatus: HardlineFlareResult['compatibilityStatus'] = 'safe';

  if (input.systemApplication === 'hydraulic-brake' && !mat.brakeApproved) {
    compatibilityStatus = 'unsafe';
    warnings.push(
      `CRITICAL SAFETY VIOLATION: Aluminum (3003) tubing is NEVER approved for hydraulic brake systems — use CuNiFer 90/10, Bundy steel, or 304 annealed stainless.`
    );
  }
  if (
    input.systemApplication === 'hydraulic-brake' &&
    input.flareType === 'an-jic-37-single' &&
    input.materialId !== 'stainless-304-seamless'
  ) {
    if (compatibilityStatus !== 'unsafe') compatibilityStatus = 'caution';
    warnings.push(
      `Single 37° AN/JIC flares on soft CuNiFer or steel brake lines can split under 140+ bar panic stops — use a 37° DOUBLE flare or heavy-wall 304 stainless with AN-3 tube sleeves.`
    );
  }
  if (input.materialId === 'stainless-304-seamless' && input.flareType === 'sae-45-double') {
    if (compatibilityStatus !== 'unsafe') compatibilityStatus = 'caution';
    warnings.push(
      `304 stainless work-hardens rapidly during 45° double flaring — use a hydraulic turret flaring tool and deburr ID/OD thoroughly.`
    );
  }
  if (pressureSafetyFactor < 4.0) {
    compatibilityStatus = pressureSafetyFactor < 2.0 ? 'unsafe' : 'caution';
    warnings.push(
      `Burst safety factor (${pressureSafetyFactor.toFixed(1)}×) is below the 4.0× hydraulic standard for ${input.operatingPressureBar} bar.`
    );
  }

  notes.push(
    `NEVER mate a 37° AN/JIC flare to a 45° SAE inverted seat or a DIN bubble seat — they thread together partially but weep/blow out under pressure.`
  );
  notes.push(
    `Slide tube nuts & AN tube sleeves onto the tubing BEFORE forming the second flare, and clamp P-clips every 250–300 mm to prevent vibration fatigue.`
  );

  return {
    odMm,
    wallMm,
    idMm,
    burstPressureBar,
    safeWorkingPressureBar,
    pressureSafetyFactor,
    minBendRadiusMm,
    flareAllowancePerEndMm,
    recommendedCutLengthMm,
    matchingNutThreads,
    seatConeAngleDeg,
    compatibilityStatus,
    warnings,
    notes,
    referenceMatrix: HARDLINE_FITTING_MATRIX,
  };
}

// ============================================================================
// REF 43: PLASMA / OXY-FUEL CUTTING PARAMETERS & KERF GUIDE
// ============================================================================

export type ThermalCutProcess = 'air-plasma' | 'oxy-acetylene' | 'oxy-propane';
export type ThermalCutMaterial = 'mild-steel' | 'stainless-304' | 'aluminum-5052';
export type ThermalCutQuality = 'fine-cut' | 'standard' | 'production';

export interface PlasmaOxyInput {
  process: ThermalCutProcess;
  material: ThermalCutMaterial;
  thicknessMm: number;
  plasmaAmpsCap: 30 | 45 | 65 | 85 | 105;
  quality: ThermalCutQuality;
  totalCutLengthM: number;
  pierceCount: number;
}

export interface PlasmaThicknessChartRow {
  thicknessMm: number;
  ampsOrTip: string;
  kerfMm: number;
  speedMmMin: number;
  pierceDelaySec: number;
  pressureBar: string;
}

export interface PlasmaOxyResult {
  compatible: boolean;
  recommendedAmpsOrTip: string;
  kerfWidthMm: number;
  cadOffsetMm: number;
  travelSpeedMmMin: number;
  travelSpeedIpm: number;
  cutHeightMm: number;
  pierceHeightMm: number;
  pierceDelaySec: number;
  gasPressureSummary: string;
  airCfmRequired: number;
  estimatedCutTimeMin: number;
  bevelAngleDeg: number;
  hazWidthMm: number;
  chartRows: PlasmaThicknessChartRow[];
  warnings: string[];
  notes: string[];
}

export function createDefaultPlasmaOxyInput(): PlasmaOxyInput {
  return {
    process: 'air-plasma',
    material: 'mild-steel',
    thicknessMm: 6.0,
    plasmaAmpsCap: 65,
    quality: 'standard',
    totalCutLengthM: 4.5,
    pierceCount: 18,
  };
}

export function calculatePlasmaOxyCutting(input: PlasmaOxyInput): PlasmaOxyResult {
  const t = Math.max(0.8, Math.min(50, input.thicknessMm));
  const warnings: string[] = [];
  const notes: string[] = [];

  // Oxy-fuel cannot cleanly cut stainless or aluminum (high melting point oxides)
  const isOxy = input.process !== 'air-plasma';
  const compatible = !(isOxy && input.material !== 'mild-steel');

  if (!compatible) {
    warnings.push(
      `Oxy-fuel cutting does NOT work on ${input.material === 'stainless-304' ? 'Stainless Steel' : 'Aluminum'} because chromium/aluminum oxides melt higher than the base metal — switch to Air Plasma.`
    );
  }

  const evalPlasma = (thickMm: number) => {
    const fineAllowed = thickMm <= 4.0 && input.quality === 'fine-cut';
    let targetAmps: number;
    if (fineAllowed) targetAmps = 30;
    else if (thickMm <= 3.0) targetAmps = Math.min(input.plasmaAmpsCap, 45);
    else if (thickMm <= 10.0) targetAmps = Math.min(input.plasmaAmpsCap, 65);
    else if (thickMm <= 18.0) targetAmps = Math.min(input.plasmaAmpsCap, 85);
    else targetAmps = input.plasmaAmpsCap;

    // Max clean pierce capacity by amperage
    const maxPierceMm = targetAmps <= 30 ? 4 : targetAmps <= 45 ? 10 : targetAmps <= 65 ? 16 : targetAmps <= 85 ? 20 : 25;
    const matSpeedFactor =
      input.material === 'mild-steel' ? 1.0 : input.material === 'stainless-304' ? 0.86 : 1.15;
    const qualSpeedFactor =
      input.quality === 'fine-cut' ? 0.85 : input.quality === 'production' ? 1.15 : 1.0;

    // Empirical Hypertherm-class air-plasma travel speed curve (mm/min)
    const baseSpeed = (targetAmps * 215) / Math.pow(Math.max(1.0, thickMm), 0.88);
    const speedMmMin = Math.max(180, Math.min(8500, Math.round(baseSpeed * matSpeedFactor * qualSpeedFactor)));

    // Kerf width scales with nozzle orifice (amperage) & thickness
    const nozzleKerf = fineAllowed
      ? 0.95
      : targetAmps <= 45
      ? 1.35
      : targetAmps <= 65
      ? 1.65
      : targetAmps <= 85
      ? 1.95
      : 2.35;
    const kerfMm = Number((nozzleKerf + thickMm * 0.025).toFixed(2));
    const pierceDelaySec = Number(Math.max(0.1, Math.min(2.5, 0.08 * Math.pow(thickMm, 1.15))).toFixed(2));

    return {
      targetAmps,
      maxPierceMm,
      speedMmMin,
      kerfMm,
      pierceDelaySec,
      cutHeightMm: fineAllowed ? 1.5 : 1.5,
      pierceHeightMm: Number(Math.min(5.0, Math.max(3.0, 2.8 + thickMm * 0.1)).toFixed(1)),
      airBar: 5.5,
      airCfm: targetAmps <= 45 ? 6.0 : targetAmps <= 65 ? 6.7 : 7.5,
    };
  };

  const evalOxy = (thickMm: number) => {
    const isAcetylene = input.process === 'oxy-acetylene';
    let tipNozzle = 'No. 0 (1/32")';
    let o2Bar = 2.0;
    let fuelBar = isAcetylene ? 0.35 : 0.25;
    let kerfMm = 1.6;

    if (thickMm <= 6) {
      tipNozzle = isAcetylene ? 'ANM 1/32" (00)' : 'PNM 1/32" (00)';
      o2Bar = 1.8;
      kerfMm = 1.5;
    } else if (thickMm <= 12) {
      tipNozzle = isAcetylene ? 'ANM 3/64" (0)' : 'PNM 3/64" (0)';
      o2Bar = 2.4;
      kerfMm = 1.8;
    } else if (thickMm <= 25) {
      tipNozzle = isAcetylene ? 'ANM 1/16" (1)' : 'PNM 1/16" (1)';
      o2Bar = 3.0;
      kerfMm = 2.2;
    } else {
      tipNozzle = isAcetylene ? 'ANM 5/64" (2)' : 'PNM 5/64" (2)';
      o2Bar = 3.8;
      kerfMm = 2.7;
    }

    const speedMmMin = Math.max(160, Math.min(720, Math.round(780 / Math.pow(Math.max(3, thickMm), 0.38))));
    const pierceDelaySec = Number((2.5 + thickMm * 0.28).toFixed(1));

    return {
      tipNozzle,
      o2Bar,
      fuelBar,
      kerfMm,
      speedMmMin,
      pierceDelaySec,
    };
  };

  let recommendedAmpsOrTip: string;
  let kerfWidthMm: number;
  let travelSpeedMmMin: number;
  let cutHeightMm: number;
  let pierceHeightMm: number;
  let pierceDelaySec: number;
  let gasPressureSummary: string;
  let airCfmRequired: number;
  let bevelAngleDeg: number;
  let hazWidthMm: number;
  let chartRows: PlasmaThicknessChartRow[];

  if (!isOxy) {
    const p = evalPlasma(t);
    recommendedAmpsOrTip = `${p.targetAmps} A ${input.quality === 'fine-cut' && t <= 4 ? '(FineCut Tip)' : '(Standard Nozzle)'}`;
    kerfWidthMm = p.kerfMm;
    travelSpeedMmMin = p.speedMmMin;
    cutHeightMm = p.cutHeightMm;
    pierceHeightMm = p.pierceHeightMm;
    pierceDelaySec = p.pierceDelaySec;
    gasPressureSummary = `Dry Air ${p.airBar.toFixed(1)} bar (${Math.round(p.airBar * 14.5)} PSI) · ${p.airCfm} CFM`;
    airCfmRequired = p.airCfm;
    bevelAngleDeg = t <= 6 ? 2.5 : 3.5;
    hazWidthMm = Number((0.4 + t * 0.04).toFixed(2));

    if (t > p.maxPierceMm) {
      warnings.push(
        `${t} mm exceeds clean pierce limit (~${p.maxPierceMm} mm) for ${p.targetAmps} A — start from plate edge or pre-drill Ø6 mm pierce holes.`
      );
    }

    chartRows = [1.5, 3, 5, 6, 8, 10, 12, 16].map((th) => {
      const r = evalPlasma(th);
      return {
        thicknessMm: th,
        ampsOrTip: `${r.targetAmps} A`,
        kerfMm: r.kerfMm,
        speedMmMin: r.speedMmMin,
        pierceDelaySec: r.pierceDelaySec,
        pressureBar: `${r.airBar.toFixed(1)} bar`,
      };
    });

    notes.push(
      `Always program clockwise external contours and counter-clockwise internal holes on CNC plasma so the swirl-ring square cut edge stays on the keeper part.`
    );
    notes.push(
      `Fit a refrigerated or desiccant air dryer before the plasma cutter — moisture in compressed air destroys electrodes in minutes.`
    );
  } else {
    const o = evalOxy(t);
    recommendedAmpsOrTip = o.tipNozzle;
    kerfWidthMm = o.kerfMm;
    travelSpeedMmMin = o.speedMmMin;
    cutHeightMm = input.process === 'oxy-acetylene' ? 4.5 : 6.0;
    pierceHeightMm = 10.0;
    pierceDelaySec = o.pierceDelaySec;
    gasPressureSummary = `O₂ ${o.o2Bar.toFixed(1)} bar (${Math.round(o.o2Bar * 14.5)} PSI) · ${
      input.process === 'oxy-acetylene' ? 'Acetylene' : 'Propane'
    } ${o.fuelBar.toFixed(2)} bar (${Math.round(o.fuelBar * 14.5)} PSI)`;
    airCfmRequired = 0;
    bevelAngleDeg = 1.0;
    hazWidthMm = Number((1.8 + t * 0.09).toFixed(1));

    if (t < 3.0) {
      warnings.push(`Plate under 3.0 mm warps heavily with oxy-fuel — use air plasma or mechanical shear instead.`);
    }

    chartRows = [3, 6, 10, 12, 16, 20, 25, 32].map((th) => {
      const r = evalOxy(th);
      return {
        thicknessMm: th,
        ampsOrTip: r.tipNozzle,
        kerfMm: r.kerfMm,
        speedMmMin: r.speedMmMin,
        pierceDelaySec: r.pierceDelaySec,
        pressureBar: `O₂ ${r.o2Bar.toFixed(1)} bar`,
      };
    });

    notes.push(
      `Fit flashback arrestors on BOTH regulator outlets and torch handle. Never exceed 1.0 bar (15 PSI) acetylene line pressure.`
    );
  }

  const cadOffsetMm = Number((kerfWidthMm / 2).toFixed(2));
  const travelSpeedIpm = Math.round(travelSpeedMmMin / 25.4);
  const estimatedCutTimeMin =
    (input.totalCutLengthM * 1000) / Math.max(50, travelSpeedMmMin) +
    (input.pierceCount * (pierceDelaySec + 0.8)) / 60;

  return {
    compatible,
    recommendedAmpsOrTip,
    kerfWidthMm,
    cadOffsetMm,
    travelSpeedMmMin,
    travelSpeedIpm,
    cutHeightMm,
    pierceHeightMm,
    pierceDelaySec,
    gasPressureSummary,
    airCfmRequired,
    estimatedCutTimeMin,
    bevelAngleDeg,
    hazWidthMm,
    chartRows,
    warnings,
    notes,
  };
}

// ============================================================================
// COMBINED STATE HELPER FOR CUSTOM WORKSHOP PACK (REFS 35–43)
// ============================================================================

import {
  createDefaultCoolingSizingInput,
  createDefaultIntakePlenumInput,
  createDefaultPedalBoxClutchInput,
  createDefaultPropshaftSwapInput,
  CoolingSizingInput,
  IntakePlenumInput,
  PedalBoxClutchInput,
  PropshaftSwapInput,
} from './customWorkshopMathA';

export type CustomWorkshopToolId =
  | 'propshaft-driveline-swap'
  | 'cooling-intercooler-sizing'
  | 'intake-plenum-runner'
  | 'pedal-box-clutch'
  | 'louvre-layout-guide'
  | 'custom-fuel-tank'
  | 'wheel-tub-arch-sweeper'
  | 'hardline-flare-fittings'
  | 'plasma-oxy-cutting';

export interface CustomWorkshopState {
  propshaftSwap: PropshaftSwapInput;
  coolingSizing: CoolingSizingInput;
  intakePlenum: IntakePlenumInput;
  pedalBoxClutch: PedalBoxClutchInput;
  louvreLayout: LouvreLayoutInput;
  customFuelTank: CustomFuelTankInput;
  wheelTubSweeper: WheelTubSweeperInput;
  hardlineFlare: HardlineFlareInput;
  plasmaOxy: PlasmaOxyInput;
}

export function createDefaultCustomWorkshopState(): CustomWorkshopState {
  return {
    propshaftSwap: createDefaultPropshaftSwapInput(),
    coolingSizing: createDefaultCoolingSizingInput(),
    intakePlenum: createDefaultIntakePlenumInput(),
    pedalBoxClutch: createDefaultPedalBoxClutchInput(),
    louvreLayout: createDefaultLouvreLayoutInput(),
    customFuelTank: createDefaultCustomFuelTankInput(),
    wheelTubSweeper: createDefaultWheelTubSweeperInput(),
    hardlineFlare: createDefaultHardlineFlareInput(),
    plasmaOxy: createDefaultPlasmaOxyInput(),
  };
}
