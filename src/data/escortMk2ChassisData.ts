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
  brochurePage: number;
}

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
  { id: 'front-inner-width', label: 'Front Inner Rail Width', view: 'plan', valueMm: 615.4, toleranceMm: 0.0, note: 'Datum hole centres' },
  { id: 'front-outer-width', label: 'Front Outer Rail Width', view: 'plan', valueMm: 654.4, toleranceMm: 2.0 },
  { id: 'rear-hanger-width', label: 'Rear Spring Front Hanger Width', view: 'plan', valueMm: 1029.6, toleranceMm: 2.5 },
  { id: 'rear-end-width', label: 'Rearmost Rail End Width', view: 'plan', valueMm: 862.0, toleranceMm: 2.5 },
  { id: 'strut-top-width', label: 'Strut Top Centre-to-Centre', view: 'section-a-a', valueMm: 910.0, toleranceMm: 0.0, note: 'Section A-A' },
  { id: 'strut-angle', label: "Strut Tower Inclination (9°15')", view: 'section-a-a', valueMm: 9.25, toleranceMm: 0.0, unit: 'deg', note: 'Inward toward roof' },
  { id: 'strut-height', label: 'Strut Top Height Above Datum O', view: 'section-a-a', valueMm: 512.45, toleranceMm: 3.0 },
  { id: 'front-ref-to-kick', label: 'Side Front Ref → Floor Kick', view: 'side', valueMm: 946.2, toleranceMm: 3.0, binderConfirmed: true },
  { id: 'tunnel-front', label: 'Tunnel Front Mouth Width', view: 'plan', valueMm: 190.4, toleranceMm: 4.0 },
  { id: 'tunnel-rear', label: 'Tunnel Rear Bracket Width', view: 'plan', valueMm: 341.0, toleranceMm: 4.0 },
  { id: 'bracket-c-lat', label: 'Bracket (c) Lateral Spacing', view: 'plan', valueMm: 77.8, toleranceMm: 1.5, note: '2.5 ± 1.0 stagger' },
  { id: 'center-heights', label: 'Centre Rail Heights (Low / High)', view: 'side', valueMm: 95.15, toleranceMm: 3.0, note: 'Upper datum: 110.15 ± 3.0' },
  { id: 'rear-heights', label: 'Rear Kick / Arch / End Heights', view: 'side', valueMm: 151.85, toleranceMm: 0.0, note: 'Kick 94.7 ± 0 · End 101.5 ± 3.0' },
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

export interface EscortMk2JigDiagonal {
  id: string;
  label: string;
  plane: '2D Plan' | '3D Space';
  nominalMm: number;
  note: string;
}

/**
 * Computes nominal cross-diagonals for shell twist checks strictly from
 * Ford Workshop Manual Section 44-9 nominal X/Y/Z datum coordinates.
 * (Not printed directly in the manual — both LH->RH and RH->LH should agree within <= 3 mm.)
 */
export function getEscortMk2JigCheckDiagonals(): EscortMk2JigDiagonal[] {
  const s = ESCORT_MK2_SECTION_44_9;
  const xFrontRef = s.frontRefToDatumOMm; // +330.2 ahead of Datum O
  const xStrut = 0; // Datum O
  const xCenterKick = xFrontRef - s.frontRefToCenterKickMm; // -723.0
  const xRearHanger = xFrontRef - s.frontRefToRearSpringHangerMm; // -1918.05
  const xRearEnd = xRearHanger - s.rearSpringHangerToRearEndMm; // -3073.0

  const yFrontOuter = s.frontOuterRailWidthMm * 0.5;
  const yStrutTop = s.strutTopCenterWidthMm * 0.5;
  const yRearHanger = s.rearSpringHangerWidthMm * 0.5;
  const yRearEnd = s.rearEndRailWidthMm * 0.5;

  const dist2D = (x1: number, y1: number, x2: number, y2: number) =>
    Number(Math.hypot(x2 - x1, y2 - y1).toFixed(1));
  const dist3D = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) =>
    Number(Math.hypot(x2 - x1, y2 - y1, z2 - z1).toFixed(1));

  return [
    {
      id: 'diag-front-to-hanger',
      label: 'Front Ref (Outer) L ↔ Rear Spring Hanger R',
      plane: '3D Space',
      nominalMm: dist3D(
        xFrontRef,
        yFrontOuter,
        s.frontNoseHoleHeightAboveDatumOMm,
        xRearHanger,
        -yRearHanger,
        s.rearKickRefHeightMm
      ),
      note: 'Primary main-body squareness check',
    },
    {
      id: 'diag-front-to-kick',
      label: 'Front Ref (Outer) L ↔ Centre Rail Kick R',
      plane: '2D Plan',
      nominalMm: dist2D(xFrontRef, yFrontOuter, xCenterKick, -yFrontOuter),
      note: 'Front engine-bay / bulkhead diamond check',
    },
    {
      id: 'diag-strut-to-hanger',
      label: 'Strut Top L ↔ Rear Spring Hanger R',
      plane: '3D Space',
      nominalMm: dist3D(
        xStrut,
        yStrutTop,
        s.strutTopHeightAboveDatumOMm,
        xRearHanger,
        -yRearHanger,
        s.rearKickRefHeightMm
      ),
      note: 'Checks front turret tilt & twist vs rear axle datum',
    },
    {
      id: 'diag-hanger-to-end',
      label: 'Rear Spring Hanger L ↔ Rear Rail End R',
      plane: '3D Space',
      nominalMm: dist3D(
        xRearHanger,
        yRearHanger,
        s.rearKickRefHeightMm,
        xRearEnd,
        -yRearEnd,
        s.rearEndRailHeightMm
      ),
      note: 'Boot floor / rear leg squareness check',
    },
    {
      id: 'diag-strut-to-front-opp',
      label: 'Strut Top L ↔ Front Ref (Outer) R',
      plane: '3D Space',
      nominalMm: dist3D(
        xStrut,
        yStrutTop,
        s.strutTopHeightAboveDatumOMm,
        xFrontRef,
        -yFrontOuter,
        s.frontNoseHoleHeightAboveDatumOMm
      ),
      note: 'Detects front nose knock or rail sway',
    },
  ];
}
