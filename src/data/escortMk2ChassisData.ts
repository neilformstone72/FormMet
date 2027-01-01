/**
 * Ford Escort Mk2 Factory Frame & Chassis Datum Dimensions
 * Source: Ford Workshop Manual — Escort '75 Onwards, Section 44-9 (November 1974)
 * Paired with panel reference numbers from Magnum Classic Ford Replacement Panels Vol. 1.
 *
 * NOTE: All figures are in millimetres (mm) unless stated otherwise.
 * Three dimensions located on print creases/binding folds were visually verified by the user
 * against the printed binder copy and are flagged with `binderConfirmed: true`.
 */

export interface ChassisDatumSpec {
  id: string;
  label: string;
  view: 'plan' | 'section-a-a' | 'side';
  valueMm: number;
  toleranceMm: number;
  unit?: 'mm' | 'deg';
  note?: string;
  binderConfirmed?: boolean;
}

export interface MagnumPanelRef {
  partNumber: string;
  name: string;
  zone: 'chassis' | 'engine-bay' | 'floor-tunnel' | 'rear-body' | 'exterior';
  brochurePage?: number;
  source?: 'brochure' | 'online';
}

export const MAGNUM_ESCORT_CATALOG_URLS = {
  mk1: 'https://magnumcarpanels.co.uk/escort-mk1-1968-75.html',
  mk2: 'https://magnumcarpanels.co.uk/escort-mk2-1975-80.html',
} as const;

export const ESCORT_MK2_SECTION_44_9 = {
  sourceTitle: "Ford Workshop Manual — Escort '75 Onwards, Section 44-9 (Nov 1974)",
  wheelbaseNominalMm: 2400,

  // Top Plan View ("Seen from below")
  frontInnerRailWidthMm: 615.4,
  frontInnerRailTolMm: 0.0,
  frontOuterRailWidthMm: 654.4,
  frontOuterRailTolMm: 2.0,
  frontHoleToDatumOffsetMm: 31.75,
  frontSecondHoleOffsetMm: 85.5,
  frontRefToDatumOMm: 330.2,
  frontRefToDatumOTolMm: 0.0,
  datumORearOffsetMm: 8.8,
  frontRefToCenterKickMm: 1053.2,
  frontRefToCenterKickTolMm: 3.0,
  /** Confirmed against printed binder copy (slight print double-strike on digit '8') */
  frontRefToRearSpringHangerMm: 2248.25,
  frontRefToRearSpringHangerTolMm: 3.5,

  // Centre tunnel & gearbox mount bracket zone (a, b, c)
  tunnelFrontMouthWidthMm: 190.4,
  tunnelFrontMouthTolMm: 4.0,
  tunnelRearBracketWidthMm: 341.0,
  tunnelRearBracketTolMm: 4.0,
  tunnelUpperSpanToCMm: 709.5,
  tunnelUpperSpanToCTolMm: 2.0,
  tunnelLowerSpanToCMm: 816.5,
  tunnelLowerSpanToCTolMm: 2.0,
  bracketCLateralSpacingMm: 77.8,
  bracketCLateralTolMm: 1.5,
  bracketCStaggerMm: 2.5,
  bracketCStaggerTolMm: 1.0,

  // Rear axle / spring & bumper rail widths
  rearSpringHangerWidthMm: 1029.6,
  rearSpringHangerTolMm: 2.5,
  rearEndRailWidthMm: 862.0,
  rearEndRailTolMm: 2.5,

  // Section A-A — Front Strut Tower Geometry
  strutTopCenterWidthMm: 910.0,
  strutTopCenterTolMm: 0.0,
  strutInclinationDeg: 9 + 15 / 60, // 9°15' = 9.25°
  strutTopHeightAboveDatumOMm: 512.45,
  strutTopHeightTolMm: 3.0,

  // Side Elevation — Datum X—X / O—O
  frontNoseHoleHeightAboveDatumOMm: 110.5,
  sideFrontRefToDatumOMm: 339.0,
  sideFrontRefToDatumOTolMm: 2.0,
  frontCrossmemberHeightMm: 57.15,
  frontCrossmemberHeightTolMm: 0.0,
  /** Confirmed against printed binder copy (slight paper crease on digit '6') */
  sideFrontRefToFloorKickMm: 946.2,
  sideFrontRefToFloorKickTolMm: 3.0,
  centerLowerBracketHeightMm: 95.15,
  centerLowerBracketTolMm: 3.0,
  centerUpperBracketHeightMm: 110.15,
  centerUpperBracketTolMm: 3.0,
  /** Confirmed against printed binder copy (sits across binding gutter) */
  rearSpringHangerToRearEndMm: 1154.95,
  rearSpringHangerToRearEndTolMm: 2.5,
  rearKickRefHeightMm: 94.7,
  rearKickRefTolMm: 0.0,
  rearMidArchHeightMm: 151.85,
  rearEndRailHeightMm: 101.5,
  rearEndRailHeightTolMm: 3.0,
} as const;

export const ESCORT_MK2_DATUM_TABLE: ChassisDatumSpec[] = [
  { id: 'front-ref-to-hanger', label: 'Front Ref → Rear Spring Hanger', view: 'plan', valueMm: 2248.25, toleranceMm: 3.5, binderConfirmed: true },
  { id: 'rear-hanger-to-end', label: 'Rear Spring Hanger → Rear Rail End', view: 'side', valueMm: 1154.95, toleranceMm: 2.5, binderConfirmed: true },
  { id: 'front-inner-width', label: 'Front Inner Rail Width', view: 'plan', valueMm: 615.4, toleranceMm: 0.0, note: 'Rail inner edges' },
  { id: 'front-outer-width', label: 'Front Crossmember Bolt Centres', view: 'plan', valueMm: 654.4, toleranceMm: 2.0, note: 'Rail bolt centrelines' },
  { id: 'rear-hanger-width', label: 'Rear Spring Front Hanger Width', view: 'plan', valueMm: 1029.6, toleranceMm: 2.5 },
  { id: 'rear-end-width', label: 'Rearmost Rail End Width', view: 'plan', valueMm: 862.0, toleranceMm: 2.5 },
  { id: 'strut-top-width', label: 'Strut Top Centre-to-Centre', view: 'section-a-a', valueMm: 910.0, toleranceMm: 0.0, note: 'Section A-A' },
  { id: 'strut-angle', label: "Strut Tower Inclination (9°15')", view: 'section-a-a', valueMm: 9.25, toleranceMm: 0.0, unit: 'deg', note: 'Inward toward roof' },
  { id: 'strut-height', label: 'Strut Top Height Above Datum O', view: 'section-a-a', valueMm: 512.45, toleranceMm: 3.0 },
  { id: 'front-ref-to-kick', label: 'Side Front Ref → Bracket (a) / Kick', view: 'side', valueMm: 946.2, toleranceMm: 3.0, binderConfirmed: true },
  { id: 'tunnel-front', label: 'Tunnel Bracket (a) Width', view: 'plan', valueMm: 190.4, toleranceMm: 4.0 },
  { id: 'tunnel-rear', label: 'Tunnel Bracket (b) Width', view: 'plan', valueMm: 341.0, toleranceMm: 4.0 },
  { id: 'bracket-c-lat', label: 'Bracket (c) Lateral Offset', view: 'plan', valueMm: 77.8, toleranceMm: 1.5, note: 'From CL · 2.5 ± 1.0 stagger' },
  { id: 'center-heights', label: 'Brackets (a)/(b) Below Datum X', view: 'side', valueMm: 95.15, toleranceMm: 3.0, note: 'Bracket (b): 110.15 ± 3.0 below X' },
  { id: 'rear-heights', label: 'Rear Hanger & Shackle Heights', view: 'side', valueMm: 151.85, toleranceMm: 0.0, note: 'Hanger -94.7 below O (-151.85 below X) · End +101.5 above O' },
];

export const ESCORT_MK2_MAGNUM_PANELS: MagnumPanelRef[] = [
  { partNumber: '25-19-81-3/4', name: 'Front Chassis Section (Engine Comp) L/R', zone: 'chassis', brochurePage: 37 },
  { partNumber: '25-19-81-1R/2R', name: 'MK2 Centre Chassis Section (Restorer) L/R', zone: 'chassis', brochurePage: 37 },
  { partNumber: '25-16-81-5/6', name: 'MK1/2 Rear Chassis Section L/R', zone: 'chassis', brochurePage: 37 },
  { partNumber: '25-19-81-20', name: 'Rear Chassis Spring Hanger', zone: 'chassis', brochurePage: 37 },
  { partNumber: '25-16-81-5E/6E', name: 'Rear Anti-Tramp Bar (ATB) Brackets L/R', zone: 'chassis', brochurePage: 37 },
  { partNumber: '25-19-23-1', name: 'Front Crossmember', zone: 'engine-bay', brochurePage: 29 },
  { partNumber: '25-19-42-1/2', name: 'Top Suspension Panel (-77) L/R', zone: 'engine-bay', brochurePage: 33 },
  { partNumber: '25-19-42-0E', name: 'Large Hole Strut Reinforcement RS Type', zone: 'engine-bay', brochurePage: 33 },
  { partNumber: '25-16-74-7', name: 'Large Gearbox Tunnel Cover (Gr.4)', zone: 'floor-tunnel', brochurePage: 17 },
  { partNumber: '25-19-75-0', name: 'Full Floor w/ Brackets & Rear Seat Support', zone: 'floor-tunnel', brochurePage: 36 },
  { partNumber: '25-19-55-3/4', name: 'Inner (Boot) Wheel Tub L/R', zone: 'rear-body', brochurePage: 34 },
  { partNumber: '25-19-88-30', name: 'Rear Parcel Shelf & Side Pieces', zone: 'rear-body', brochurePage: 38 },
  { partNumber: '25-19-51-1/2', name: '2-Door Rear Quarter Panel L/R', zone: 'exterior', brochurePage: 34 },
  { partNumber: '25-19-32-0/1', name: 'Slotted Scuttle Panel (5/7 Fixing)', zone: 'exterior', brochurePage: 30 },
  { partNumber: '25-19-99-0', name: 'Round-Headlight Plastic Grille', zone: 'exterior', brochurePage: 39 },
  { partNumber: '25-19-98-5/6', name: 'Rear Light Lenses (Amber/Red/Clear)', zone: 'exterior', brochurePage: 39 },
  // Verified from magnumcarpanels.co.uk/escort-mk2-1975-80.html (page numbers not assumed)
  { partNumber: '25-19-00-1/2', name: 'Full Sill w/ Door Step (2-Door) L/R', zone: 'chassis', source: 'online' },
  { partNumber: '25-19-00-9/10', name: 'Sill Closing Panel L/R', zone: 'chassis', source: 'online' },
  { partNumber: '25-16-06-1/2', name: 'Inner Sill w/ Seat Brace Cut Out (Mk1/Mk2) L/R', zone: 'chassis', source: 'online' },
  { partNumber: '25-16-74-3/4', name: 'Front Floor Well (Mk1/Mk2) L/R', zone: 'floor-tunnel', source: 'online' },
  { partNumber: '25-19-20-0', name: 'Front Panel', zone: 'engine-bay', source: 'online' },
  { partNumber: '25-19-27-0', name: 'Bonnet Slam Panel (Std)', zone: 'engine-bay', source: 'online' },
  { partNumber: '25-19-27-0RS', name: 'Bonnet Slam Panel (RS2000)', zone: 'engine-bay', source: 'online' },
  { partNumber: '25-19-23-2', name: 'Lower Front Crossmember (RS2000)', zone: 'engine-bay', source: 'online' },
  { partNumber: '25-19-31-1/2', name: 'Front Wing (Std 2-Door, excl. RS2000) L/R', zone: 'exterior', source: 'online' },
  { partNumber: '25-19-31-3/4', name: 'Front Wing (RS2000) L/R', zone: 'exterior', source: 'online' },
  { partNumber: '25-19-41-1/2', name: 'Front Wing Mounting Rail L/R', zone: 'engine-bay', source: 'online' },
  { partNumber: '25-19-55-5/6', name: 'Outer (Boot) Wheel Tub L/R', zone: 'rear-body', source: 'online' },
  { partNumber: '25-19-65-0', name: 'Back Panel Complete', zone: 'rear-body', source: 'online' },
  { partNumber: '25-19-68-0', name: 'Back Panel Skin (Outer)', zone: 'rear-body', source: 'online' },
];

/**
 * Verified Ford Escort Mk1 (1968–1975) replacement panel SKUs sourced from
 * https://magnumcarpanels.co.uk/escort-mk1-1968-75.html (no brochure pages guessed).
 */
export const ESCORT_MK1_MAGNUM_PANELS: MagnumPanelRef[] = [
  { partNumber: '25-16-00-1/2', name: 'Sill w/ Doorstep (2-Door) L/R', zone: 'chassis', source: 'online' },
  { partNumber: '25-16-06-1/2', name: 'Inner Sill w/ Seat Brace Cut Out L/R', zone: 'chassis', source: 'online' },
  { partNumber: '25-16-07-1/2', name: 'Outer Sill to Floor L/R', zone: 'chassis', source: 'online' },
  { partNumber: '25-16-76-5/6', name: 'Sill Closing Panel L/R', zone: 'chassis', source: 'online' },
  { partNumber: '25-16-74-3/4', name: 'Front Floor Well L/R', zone: 'floor-tunnel', source: 'online' },
  { partNumber: '25-16-75-3/4', name: 'Half Floor (No Tunnel) L/R', zone: 'floor-tunnel', source: 'online' },
  { partNumber: '25-16-76-1/2', name: 'Rear Floor Well (2/4 Door) L/R', zone: 'floor-tunnel', source: 'online' },
  { partNumber: '25-16-76-0', name: 'Front Seat Crossmember / Mount', zone: 'floor-tunnel', source: 'online' },
  { partNumber: '25-16-88-0', name: 'Boot Floor', zone: 'rear-body', source: 'online' },
  { partNumber: '25-16-55-3/4', name: 'Boot Inner Tub L/R', zone: 'rear-body', source: 'online' },
  { partNumber: '25-16-55-5/6', name: 'Boot Outer Tub L/R', zone: 'rear-body', source: 'online' },
  { partNumber: '25-16-88-15/16', name: 'Boot Hinge Support Panel L/R', zone: 'rear-body', source: 'online' },
  { partNumber: '25-16-20-0', name: 'Front Panel (Round Headlight)', zone: 'exterior', source: 'online' },
  { partNumber: '25-16-20-2', name: 'Front Panel Round Headlamp w/ Air Holes (Rally)', zone: 'exterior', source: 'online' },
  { partNumber: '25-16-20-01', name: 'Front Panel (Oblong Headlamps)', zone: 'exterior', source: 'online' },
  { partNumber: '25-16-31-1/2', name: 'Front Wing (2-Door Saloon) L/R', zone: 'exterior', source: 'online' },
  { partNumber: '25-16-31-3/4', name: 'Front Wing (Mexico) L/R', zone: 'exterior', source: 'online' },
  { partNumber: '25-16-31-5/6', name: 'Front Wing w/ Pressed Bubble Arch L/R', zone: 'exterior', source: 'online' },
  { partNumber: '25-16-38-1/2', name: 'Inner Wing L/R', zone: 'engine-bay', source: 'online' },
  { partNumber: '25-16-38-3/4', name: 'Inner Wing AVO Type (Fully Dressed) L/R', zone: 'engine-bay', source: 'online' },
  { partNumber: '25-16-51-1/2', name: 'Full Rear Quarter L/R', zone: 'exterior', source: 'online' },
  { partNumber: '25-16-51-5/6', name: 'Full Rear Quarter w/ Pressed Bubble Arch L/R', zone: 'exterior', source: 'online' },
  { partNumber: '25-16-51-7/8', name: 'Inner Rear Quarter Panel L/R', zone: 'rear-body', source: 'online' },
  { partNumber: '25-16-55-1/2', name: 'Inner Rear Wheel Arch L/R', zone: 'rear-body', source: 'online' },
];

export interface EscortMk2StrutTowerGeometry {
  topWidthMm: number;
  topHalfWidthMm: number;
  inclinationDeg: number;
  heightAboveDatumOMm: number;
  axisSpreadPerSideAtDatumOMm: number;
  projectedWidthAtDatumOMm: number;
}

/**
 * Exact Section A-A front strut tower geometry from Ford Escort '75+ Workshop Manual.
 */
export function getEscortMk2StrutTowerGeometry(): EscortMk2StrutTowerGeometry {
  const s = ESCORT_MK2_SECTION_44_9;
  const rad = (s.strutInclinationDeg * Math.PI) / 180;
  const spreadPerSide = s.strutTopHeightAboveDatumOMm * Math.tan(rad);
  return {
    topWidthMm: s.strutTopCenterWidthMm,
    topHalfWidthMm: s.strutTopCenterWidthMm * 0.5,
    inclinationDeg: Number(s.strutInclinationDeg.toFixed(2)),
    heightAboveDatumOMm: s.strutTopHeightAboveDatumOMm,
    axisSpreadPerSideAtDatumOMm: Number(spreadPerSide.toFixed(2)),
    projectedWidthAtDatumOMm: Number((s.strutTopCenterWidthMm + 2 * spreadPerSide).toFixed(2)),
  };
}

export interface EscortMk2DatumCoordinates {
  /** Longitudinal X stations (mm, +X forward, Section A-A strut centreline = frontAxleXMm) */
  xFrontRefMm: number;
  xCrossmemberDatumOMm: number;
  xStrutTopMm: number;
  xBracketAMm: number;
  xBracketBMm: number;
  xBracketCMm: number;
  xRearSpringHangerMm: number;
  xRearAxleMm: number;
  xRearRailEndMm: number;

  /** Lateral half-widths (mm from car centreline) */
  yFrontInnerRailHalfMm: number;
  yFrontBoltCenterHalfMm: number;
  yStrutTopHalfMm: number;
  yStrutDatumOProjHalfMm: number;
  yBracketAHalfMm: number;
  yBracketBHalfMm: number;
  yBracketCOffsetMm: number;
  yRearSpringHangerHalfMm: number;
  yRearRailEndHalfMm: number;

  /** Vertical Z stations relative to Horizontal Datum O—O = 0 (mm, +Z up) */
  datumOToDatumXMm: number;
  zDatumORelOMm: number;
  zDatumXRelOMm: number;
  zFloorUndersideRelOMm: number;
  zBracketARelOMm: number;
  zBracketBRelOMm: number;
  zRearSpringHangerRelOMm: number;
  zRearRailEndRelOMm: number;
  zStrutTopRelOMm: number;

  /** Vertical Z stations shifted to vehicle cabin floor rail underside = 0 (mm, +Z up) */
  zFloorUndersideFromFloorMm: number;
  zDatumOFromFloorMm: number;
  zDatumXFromFloorMm: number;
  zBracketAFromFloorMm: number;
  zBracketBFromFloorMm: number;
  zRearSpringHangerFromFloorMm: number;
  zRearRailEndFromFloorMm: number;
  zStrutTopFromFloorMm: number;
}

/**
 * Derives every 3D chassis datum coordinate strictly from Ford Workshop Manual Section 44-9.
 *
 * Verified closed-form identities from the original drawing:
 *  - Longitudinal: frontRef -> crossmember Datum O (330.2) + offset to strut CL (8.8) = 339.0 mm (side view).
 *  - Longitudinal: frontRef -> bracket (b) (1053.2) - frontRef -> bracket (a) (946.2) = 107.0 mm
 *                  = tunnelLowerSpanToC (816.5) - tunnelUpperSpanToC (709.5).
 *  - Vertical:     rear hanger to Datum X (151.85) - rear hanger to Datum O (94.7) = 57.15 mm
 *                  = front crossmember vertical step from Datum X to Datum O.
 *  - Vertical:     floor underside sits 110.5 mm below Datum X => Datum O sits +53.35 mm above floor underside.
 */
export function getEscortMk2DatumCoordinates(frontAxleXMm = 1400): EscortMk2DatumCoordinates {
  const s = ESCORT_MK2_SECTION_44_9;
  const strut = getEscortMk2StrutTowerGeometry();

  // Longitudinal (+X forward): Section A-A strut centerline is at frontAxleXMm (339.0 mm aft of front ref)
  const xStrutTopMm = frontAxleXMm;
  const xCrossmemberDatumOMm = xStrutTopMm + s.datumORearOffsetMm; // +1408.8
  const xFrontRefMm = xCrossmemberDatumOMm + s.frontRefToDatumOMm; // +1739.0 (= frontAxleX + 339.0)
  const xBracketBMm = xFrontRefMm - s.frontRefToCenterKickMm; // +685.8
  const bracketAShiftMm = s.tunnelLowerSpanToCMm - s.tunnelUpperSpanToCMm; // 107.0 mm exact
  const xBracketAMm = xBracketBMm + bracketAShiftMm; // +792.8 (= xFrontRefMm - 946.2 exact)
  const xBracketCMm = xBracketBMm - s.tunnelUpperSpanToCMm; // -23.7 (= xBracketAMm - 816.5 exact)
  const xRearSpringHangerMm = xFrontRefMm - s.frontRefToRearSpringHangerMm; // -509.25
  const xRearAxleMm = frontAxleXMm - s.wheelbaseNominalMm; // -1000.0
  const xRearRailEndMm = xRearSpringHangerMm - s.rearSpringHangerToRearEndMm; // -1664.20

  // Vertical relative to Horizontal Datum O—O = 0 (front crossmember mounting face)
  const datumOToDatumXMm = s.frontCrossmemberHeightMm; // 57.15 mm (= 151.85 - 94.70 exact)
  const zDatumORelOMm = 0;
  const zDatumXRelOMm = datumOToDatumXMm; // +57.15
  const zFloorUndersideRelOMm = zDatumXRelOMm - s.frontNoseHoleHeightAboveDatumOMm; // -53.35
  const zBracketARelOMm = zDatumXRelOMm - s.centerLowerBracketHeightMm; // -38.00
  const zBracketBRelOMm = zDatumXRelOMm - s.centerUpperBracketHeightMm; // -53.00
  const zRearSpringHangerRelOMm = -s.rearKickRefHeightMm; // -94.70 (= zDatumXRelO - 151.85 exact)
  const zRearRailEndRelOMm = s.rearEndRailHeightMm; // +101.50
  const zStrutTopRelOMm = s.strutTopHeightAboveDatumOMm; // +512.45

  // Vertical shifted into vehicle floor/sill frame (cabin floor rail underside = 0 mm)
  const floorLiftMm = -zFloorUndersideRelOMm; // +53.35 mm

  return {
    xFrontRefMm,
    xCrossmemberDatumOMm,
    xStrutTopMm,
    xBracketAMm,
    xBracketBMm,
    xBracketCMm,
    xRearSpringHangerMm,
    xRearAxleMm,
    xRearRailEndMm,

    yFrontInnerRailHalfMm: s.frontInnerRailWidthMm * 0.5, // 307.7
    yFrontBoltCenterHalfMm: s.frontOuterRailWidthMm * 0.5, // 327.2
    yStrutTopHalfMm: strut.topHalfWidthMm, // 455.0
    yStrutDatumOProjHalfMm: strut.projectedWidthAtDatumOMm * 0.5, // 538.46
    yBracketAHalfMm: s.tunnelFrontMouthWidthMm * 0.5, // 95.2
    yBracketBHalfMm: s.tunnelRearBracketWidthMm * 0.5, // 170.5
    yBracketCOffsetMm: s.bracketCLateralSpacingMm, // 77.8 from CL
    yRearSpringHangerHalfMm: s.rearSpringHangerWidthMm * 0.5, // 514.8
    yRearRailEndHalfMm: s.rearEndRailWidthMm * 0.5, // 431.0

    datumOToDatumXMm,
    zDatumORelOMm,
    zDatumXRelOMm,
    zFloorUndersideRelOMm,
    zBracketARelOMm,
    zBracketBRelOMm,
    zRearSpringHangerRelOMm,
    zRearRailEndRelOMm,
    zStrutTopRelOMm,

    zFloorUndersideFromFloorMm: 0,
    zDatumOFromFloorMm: Number(floorLiftMm.toFixed(2)), // +53.35
    zDatumXFromFloorMm: Number((zDatumXRelOMm + floorLiftMm).toFixed(2)), // +110.50
    zBracketAFromFloorMm: Number((zBracketARelOMm + floorLiftMm).toFixed(2)), // +15.35
    zBracketBFromFloorMm: Number((zBracketBRelOMm + floorLiftMm).toFixed(2)), // +0.35
    zRearSpringHangerFromFloorMm: Number((zRearSpringHangerRelOMm + floorLiftMm).toFixed(2)), // -41.35
    zRearRailEndFromFloorMm: Number((zRearRailEndRelOMm + floorLiftMm).toFixed(2)), // +154.85
    zStrutTopFromFloorMm: Number((zStrutTopRelOMm + floorLiftMm).toFixed(2)), // +565.80
  };
}

export interface EscortMk2JigDiagonal {
  id: string;
  label: string;
  plane: '2D Plan' | '3D Space';
  nominalMm: number;
  note: string;
}

/**
 * Computes nominal cross-diagonals for shell twist checks strictly from
 * Ford Workshop Manual Section 44-9 nominal X/Y/Z datum coordinates in one unified frame
 * (all Z heights referenced to Horizontal Datum O—O = 0).
 * (Not printed directly in the manual — both LH->RH and RH->LH should agree within <= 3 mm.)
 */
export function getEscortMk2JigCheckDiagonals(): EscortMk2JigDiagonal[] {
  const c = getEscortMk2DatumCoordinates(0); // Relative to Section A-A strut centreline

  const dist2D = (x1: number, y1: number, x2: number, y2: number) =>
    Number(Math.hypot(x2 - x1, y2 - y1).toFixed(1));
  const dist3D = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) =>
    Number(Math.hypot(x2 - x1, y2 - y1, z2 - z1).toFixed(1));

  return [
    {
      id: 'diag-front-to-hanger',
      label: 'Front Ref (Bolt CL) L ↔ Rear Spring Hanger R',
      plane: '3D Space',
      nominalMm: dist3D(
        c.xFrontRefMm,
        c.yFrontBoltCenterHalfMm,
        c.zDatumXRelOMm,
        c.xRearSpringHangerMm,
        -c.yRearSpringHangerHalfMm,
        c.zRearSpringHangerRelOMm
      ),
      note: 'Primary main-body squareness check',
    },
    {
      id: 'diag-front-to-kick',
      label: 'Front Ref (Bolt CL) L ↔ Centre Rail Kick R',
      plane: '2D Plan',
      nominalMm: dist2D(
        c.xFrontRefMm,
        c.yFrontBoltCenterHalfMm,
        c.xBracketBMm,
        -c.yFrontBoltCenterHalfMm
      ),
      note: 'Front engine-bay / bulkhead diamond check',
    },
    {
      id: 'diag-strut-to-hanger',
      label: 'Strut Top L ↔ Rear Spring Hanger R',
      plane: '3D Space',
      nominalMm: dist3D(
        c.xStrutTopMm,
        c.yStrutTopHalfMm,
        c.zStrutTopRelOMm,
        c.xRearSpringHangerMm,
        -c.yRearSpringHangerHalfMm,
        c.zRearSpringHangerRelOMm
      ),
      note: 'Checks front turret tilt & twist vs rear axle datum',
    },
    {
      id: 'diag-hanger-to-end',
      label: 'Rear Spring Hanger L ↔ Rear Rail End R',
      plane: '3D Space',
      nominalMm: dist3D(
        c.xRearSpringHangerMm,
        c.yRearSpringHangerHalfMm,
        c.zRearSpringHangerRelOMm,
        c.xRearRailEndMm,
        -c.yRearRailEndHalfMm,
        c.zRearRailEndRelOMm
      ),
      note: 'Boot floor / rear leg squareness check',
    },
    {
      id: 'diag-strut-to-front-opp',
      label: 'Strut Top L ↔ Front Ref (Bolt CL) R',
      plane: '3D Space',
      nominalMm: dist3D(
        c.xStrutTopMm,
        c.yStrutTopHalfMm,
        c.zStrutTopRelOMm,
        c.xFrontRefMm,
        -c.yFrontBoltCenterHalfMm,
        c.zDatumXRelOMm
      ),
      note: 'Detects front nose knock or rail sway',
    },
  ];
}

export interface Group4EnvelopeSpecRow {
  id: string;
  component: string;
  maxEnvelope: string;
  datumReference: string;
  regulation: string;
}

/**
 * Verified Motorsport UK Category 1 & 2 Historic Rally Car Guidance (Ford Escort Mk1/Mk2)
 * & FIA Appendix J Drawing 279-1 / 279-2 + FIA Homologation 1605/650 specifications.
 */
export const ESCORT_MK2_GR4_MSUK_279 = {
  sourceTitle:
    'Motorsport UK Category 1 & 2 Escort Guidance · FIA Homologation 1605/650 · Drawing 279-1 / 279-2',

  // Body envelope (mm)
  standardBodyWidthMm: 1595,
  group4TarmacWidthMm: 1700,
  wheelbaseMm: 2400,

  // Drawing 279-1 / 279-2 Maximum Floorpan & Tunnel Cutout Envelopes (mm)
  gearboxTunnelMaxLengthMm: 1000,
  gearboxTunnelMaxFrontWidthMm: 550,
  gearboxTunnelMaxRearWidthMm: 400,
  gearboxTunnelMaxFrontHeightMm: 500,
  gearboxTunnelMaxRearHeightMm: 280,

  driveshaftTunnelMaxWidthMm: 400,
  driveshaftTunnelMaxHeightMm: 280,
  cat1ExhaustRecessMaxMm: 75,

  fourLinkApertureMaxLengthMm: 580,
  fourLinkApertureMinWidthMm: 55,
  fourLinkApertureMaxWidthMm: 58,
  fourLinkBoxDropBelowFloorMm: 25,
  fourLinkBushWidthMinMm: 42,
  fourLinkBushWidthMaxMm: 50,

  frontOfAxleClearanceForwardMm: 400,
  rearOfAxleClearanceRearwardMm: 200,

  // Rear shock turrets & Atlas axle casing flange-to-flange reference widths (mm)
  roundTurretDiaMinMm: 115,
  roundTurretDiaMaxMm: 125,
  atlasBabyWidthMm: 1232, // 48.5 in (standard un-arched English axle width)
  atlasNarrowWidthMm: 1270, // 50.0 in (Forest arches / deep-dish 8J–9J)
  atlasCapriWidthMm: 1321, // 52.0 in (Standard Capri / Tarmac arches)
} as const;

export const ESCORT_MK2_GR4_ENVELOPE_TABLE: Group4EnvelopeSpecRow[] = [
  {
    id: 'msuk-gearbox-tunnel',
    component: 'Large Gearbox Tunnel',
    maxEnvelope: '1,000 mm L × 550 → 400 mm W × 500 → 280 mm H',
    datumReference: 'Bulkhead aft to propshaft tunnel join (clears ZF S5-18/3)',
    regulation: 'MSUK Cat 2 / Drg 279-1',
  },
  {
    id: 'msuk-propshaft-tunnel',
    component: 'Driveshaft / Exhaust Tunnel',
    maxEnvelope: '400 mm W × 280 mm H (Cat 1 exhaust recess ≤ 75 mm)',
    datumReference: 'Centrally between gearbox tunnel and diff tunnel',
    regulation: 'MSUK Cat 2 / Drg 279-1',
  },
  {
    id: 'msuk-4link-apertures',
    component: '4-Link Box Floor Apertures',
    maxEnvelope: '580 mm L × 55–58 mm W per box (~25 mm drop below floor)',
    datumReference: 'Rear floor pan ahead of axle; 42–50 mm jaw, 12 mm / ½" UNF bolts',
    regulation: 'MSUK Cat 2 / Drg 279-2',
  },
  {
    id: 'msuk-front-axle-box',
    component: 'Front-of-Axle Clearance Box',
    maxEnvelope: '400 mm forward of rear axle CL (full width between tubs)',
    datumReference: 'Clears Atlas diff nose & upper 4-link arms',
    regulation: 'MSUK Cat 2 / Drg 279-2',
  },
  {
    id: 'msuk-rear-axle-box',
    component: 'Rear-of-Axle Clearance Box',
    maxEnvelope: '200 mm rearward of rear axle CL (full width between tubs)',
    datumReference: 'Clears Panhard rod tower or Watts bell-crank & side towers',
    regulation: 'MSUK Cat 2 / Drg 279-2',
  },
];

export interface Group4EnvelopeComplianceCheck {
  id: string;
  label: string;
  modeledSpec: string;
  limitSpec: string;
  compliant: boolean;
}

/**
 * Verifies the active 3D Escort Mk2 Group 4 fabrication dimensions against
 * Motorsport UK Category 2 / Drawing 279-1 & 279-2 maximum cutout envelopes.
 */
export function getEscortMk2Group4EnvelopeCompliance(): Group4EnvelopeComplianceCheck[] {
  const g = ESCORT_MK2_GR4_MSUK_279;

  // Modeled dimensions from escortCockpit3d.ts, escortHardware3d.ts & cageTemplates.ts
  const modeledGearboxLen = 650; // x = 1045 -> 395
  const modeledGearboxFrontW = 268;
  const modeledGearboxRearW = 198;
  const modeledGearboxFrontH = 268;
  const modeledGearboxRearH = 200;

  const modeledPropW = 204;
  const modeledPropH = 212;

  const modeledLinkBoxOuterW = 57.0; // -28.5 to +28.5 mm in escortHardware3d.ts
  const modeledLinkBoxLen = 203; // -48 to +155 mm cockpit box cheek
  const modeledPanhardAftOfAxle = 155; // PR_CH / PR_AX at axleX - 155 mm

  return [
    {
      id: 'gearbox-tunnel',
      label: 'Gearbox Tunnel (L × W × H)',
      modeledSpec: `${modeledGearboxLen} × ${modeledGearboxFrontW}→${modeledGearboxRearW} × ${modeledGearboxFrontH}→${modeledGearboxRearH} mm`,
      limitSpec: `≤ ${g.gearboxTunnelMaxLengthMm} × ${g.gearboxTunnelMaxFrontWidthMm}→${g.gearboxTunnelMaxRearWidthMm} × ${g.gearboxTunnelMaxFrontHeightMm}→${g.gearboxTunnelMaxRearHeightMm} mm`,
      compliant:
        modeledGearboxLen <= g.gearboxTunnelMaxLengthMm &&
        modeledGearboxFrontW <= g.gearboxTunnelMaxFrontWidthMm &&
        modeledGearboxRearW <= g.gearboxTunnelMaxRearWidthMm &&
        modeledGearboxFrontH <= g.gearboxTunnelMaxFrontHeightMm &&
        modeledGearboxRearH <= g.gearboxTunnelMaxRearHeightMm,
    },
    {
      id: 'propshaft-tunnel',
      label: 'Propshaft Tunnel (W × H)',
      modeledSpec: `${modeledPropW} × ${modeledPropH} mm`,
      limitSpec: `≤ ${g.driveshaftTunnelMaxWidthMm} × ${g.driveshaftTunnelMaxHeightMm} mm`,
      compliant:
        modeledPropW <= g.driveshaftTunnelMaxWidthMm &&
        modeledPropH <= g.driveshaftTunnelMaxHeightMm,
    },
    {
      id: 'four-link-box',
      label: '4-Link Floor Box Aperture',
      modeledSpec: `${modeledLinkBoxLen} mm L × ${modeledLinkBoxOuterW.toFixed(1)} mm W`,
      limitSpec: `≤ ${g.fourLinkApertureMaxLengthMm} mm L × ${g.fourLinkApertureMaxWidthMm} mm W`,
      compliant:
        modeledLinkBoxLen <= g.fourLinkApertureMaxLengthMm &&
        modeledLinkBoxOuterW <= g.fourLinkApertureMaxWidthMm,
    },
    {
      id: 'rear-axle-clearance',
      label: 'Rear-of-Axle Panhard Envelope',
      modeledSpec: `${modeledPanhardAftOfAxle} mm aft of axle CL`,
      limitSpec: `≤ ${g.rearOfAxleClearanceRearwardMm} mm aft of axle CL`,
      compliant: modeledPanhardAftOfAxle <= g.rearOfAxleClearanceRearwardMm,
    },
  ];
}
