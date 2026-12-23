import type {
  EngineeringAssumptionRow,
  ToolMakingInput,
  ToolMakingResult,
} from '../types/engineering';

/**
 * Pure parametric CAD script generators (Python CadQuery & OpenSCAD).
 * All dimensions are strictly SI (mm) using named tolerance/clearance variables
 * governed by ISO 286-2, ISO 273 (Medium), ISO 9013, EN 10029, and ISO 1.
 * Zero raw vertex coordinates; zero browser DOM dependencies in script builders.
 */

export interface ParametricToolingTolerances {
  materialGrade: string;
  plateThicknessMm: number;
  spindleClampClearanceMm: number;
  pinchSlotWidthMm: number;
  bearingFitTolMm: number;
  boltClearanceM6Mm: number;
  boltClearanceM8Mm: number;
  boltClearanceM10Mm: number;
  boltClearanceM12Mm: number;
  cuttingKerfMm: number;
  filletRadiusMm: number;
  metrologyTempC: number;
}

export const DEFAULT_PARAMETRIC_TOLERANCES: ParametricToolingTolerances = {
  materialGrade: 'EN 10025-2 S275JR',
  plateThicknessMm: 10.0,
  spindleClampClearanceMm: 0.15, // ISO 286-2 slip + pinch allowance on diameter
  pinchSlotWidthMm: 3.0,
  bearingFitTolMm: 0.015, // ISO 286-2 H7 housing fit allowance
  boltClearanceM6Mm: 6.6, // ISO 273 Medium
  boltClearanceM8Mm: 9.0, // ISO 273 Medium
  boltClearanceM10Mm: 11.0, // ISO 273 Medium
  boltClearanceM12Mm: 13.5, // ISO 273 Medium
  cuttingKerfMm: 0.2, // ISO 9013 laser default
  filletRadiusMm: 4.0,
  metrologyTempC: 20.0, // ISO 1
};

function numMetric(
  metrics: Record<string, number | string> | undefined,
  key: string,
  fallback: number
): number {
  const v = Number(metrics?.[key]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

export function getToolingAssumptionRows(
  input: ToolMakingInput,
  result: ToolMakingResult,
  tol: ParametricToolingTolerances = DEFAULT_PARAMETRIC_TOLERANCES,
  verified = false
): EngineeringAssumptionRow[] {
  const src: 'verified' | 'assumed' = verified ? 'verified' : 'assumed';
  const isDieTool =
    input.toolId === 'shrinker-stretcher-jaws' ||
    input.toolId === 'joggling-dies' ||
    input.toolId === 'bead-forming-dies' ||
    input.toolId === 'english-wheel';
  const matGrade = isDieTool ? 'EN 10083 4140 (42CrMo4) / S275JR Frame' : tol.materialGrade;
  const plateT = input.toolId === 'cartridge-c-frame' ? 12.0 : tol.plateThicknessMm;

  return [
    { parameter: 'Primary Material Grade', symbol: 'Mat', value: matGrade, siUnit: '—', standard: 'EN 10025-2 / EN 10083', source: src },
    { parameter: 'Structural Plate Thickness', symbol: 't_plate', value: plateT.toFixed(1), siUnit: 'mm', standard: 'EN 10029', source: src },
    { parameter: 'Spindle / Collar Bore Clearance', symbol: 'c_clamp', value: `+${tol.spindleClampClearanceMm.toFixed(2)}`, siUnit: 'mm', standard: 'ISO 286-2 (H7/g6 + pinch)', source: src },
    { parameter: 'Bearing Housing Bore Fit', symbol: 'c_brg', value: `+${tol.bearingFitTolMm.toFixed(3)}`, siUnit: 'mm', standard: 'ISO 286-2 (H7)', source: src },
    { parameter: 'Fastener Clearance (M8 / M10)', symbol: 'c_bolt', value: `${tol.boltClearanceM8Mm.toFixed(1)} / ${tol.boltClearanceM10Mm.toFixed(1)}`, siUnit: 'mm', standard: 'ISO 273 (Medium)', source: 'constant' },
    { parameter: 'Cutting Kerf Allowance', symbol: 'w_kerf', value: tol.cuttingKerfMm.toFixed(2), siUnit: 'mm', standard: 'ISO 9013 (Laser)', source: src },
    { parameter: 'Metrology Reference Temp', symbol: 'T_ref', value: `${(tol.metrologyTempC + 273.15).toFixed(2)} (${tol.metrologyTempC.toFixed(1)} °C)`, siUnit: 'K', standard: 'ISO 1', source: 'constant' },
    { parameter: 'Estimated Net Tool Mass', symbol: 'm_net', value: result.totalFinishedMassKg.toFixed(1), siUnit: 'kg', standard: 'EN 10025-2 (7850 kg/m³)', source: 'verified' },
  ];
}

export function generateToolMakingCadQueryScript(
  input: ToolMakingInput,
  result: ToolMakingResult,
  tol: ParametricToolingTolerances = DEFAULT_PARAMETRIC_TOLERANCES
): { filename: string; content: string } {
  const m = result.extendedSummary?.metrics;
  const toolSlug = result.extendedSummary?.slug ?? input.toolId;

  const header = `#!/usr/bin/env python3
"""
FormMetal Parametric Tooling CAD Script (CadQuery 2.x)
Tool: ${result.extendedSummary?.title ?? input.toolId}
Units: Strictly SI (mm) | Metrology Reference: ${tol.metrologyTempC.toFixed(1)} C (ISO 1)
Material Grade: ${tol.materialGrade}
Standards: ISO 286-2 (Fits), ISO 273 (Medium Bolt Clearances), ISO 9013 (Kerf), EN 10029 (Plate)
"""
import cadquery as cq

# ==============================================================================
# NAMED TOLERANCE, CLEARANCE & STANDARD VARIABLES (ISO / DIN / EN)
# ==============================================================================
MATERIAL_GRADE = "${tol.materialGrade}"
METROLOGY_TEMP_C = ${tol.metrologyTempC.toFixed(1)}           # ISO 1
SPINDLE_CLAMP_CLEARANCE_MM = ${tol.spindleClampClearanceMm.toFixed(3)}  # ISO 286-2 slip + pinch
PINCH_SLOT_WIDTH_MM = ${tol.pinchSlotWidthMm.toFixed(2)}
BEARING_FIT_TOL_MM = ${tol.bearingFitTolMm.toFixed(3)}          # ISO 286-2 H7 housing fit
BOLT_CLEARANCE_M6_MM = ${tol.boltClearanceM6Mm.toFixed(2)}       # ISO 273 Medium
BOLT_CLEARANCE_M8_MM = ${tol.boltClearanceM8Mm.toFixed(2)}       # ISO 273 Medium
BOLT_CLEARANCE_M10_MM = ${tol.boltClearanceM10Mm.toFixed(2)}     # ISO 273 Medium
BOLT_CLEARANCE_M12_MM = ${tol.boltClearanceM12Mm.toFixed(2)}     # ISO 273 Medium
CUTTING_KERF_MM = ${tol.cuttingKerfMm.toFixed(2)}                # ISO 9013 laser default
OUTER_FILLET_MM = ${tol.filletRadiusMm.toFixed(2)}
`;

  if (input.toolId === 'mini-mill' || input.toolId === 'benchtop-vertical-mill') {
    const clampDia = numMetric(m, 'clampDiaMm', input.toolId === 'benchtop-vertical-mill' ? 55 : 65);
    const throat = numMetric(m, 'throatReach', numMetric(m, 'throatReachMm', 140));
    const colH = numMetric(m, 'colHeight', numMetric(m, 'colHeightMm', 480));
    const plateT = tol.plateThicknessMm;
    const content = `${header}
# ==============================================================================
# DIY MINI MILL — PARAMETRIC MACHINE DIMENSIONS (SI mm)
# ==============================================================================
SPINDLE_BODY_OD_MM = ${clampDia.toFixed(2)}
THROAT_REACH_MM = ${throat.toFixed(1)}
COLUMN_HEIGHT_MM = ${colH.toFixed(1)}
CLAMP_PLATE_THICKNESS_MM = ${plateT.toFixed(2)}
CLAMP_WALL_MARGIN_MM = 19.0
CLAMP_WIDTH_MM = max(96.0, SPINDLE_BODY_OD_MM + 2.0 * CLAMP_WALL_MARGIN_MM)
CLAMP_DEPTH_MM = max(95.0, THROAT_REACH_MM * 0.72)
CLAMP_BORE_DIA_MM = SPINDLE_BODY_OD_MM + SPINDLE_CLAMP_CLEARANCE_MM
BORE_CENTER_Y_MM = (CLAMP_DEPTH_MM * 0.5) - (SPINDLE_BODY_OD_MM * 0.5) - 16.0
REAR_BOLT_INSET_X_MM = (CLAMP_WIDTH_MM * 0.5) - 18.0
REAR_BOLT_Y_MM = -(CLAMP_DEPTH_MM * 0.5) + 14.0

Z_CARRIAGE_WIDTH_MM = 140.0
Z_CARRIAGE_HEIGHT_MM = 120.0
Z_CARRIAGE_THICKNESS_MM = ${plateT.toFixed(2)}
Z_RAIL_BOLT_SPACING_X_MM = 100.0
Z_RAIL_BOLT_SPACING_Y_MM = 80.0
Z_NUT_CLEARANCE_DIA_MM = 22.0 + BEARING_FIT_TOL_MM

# 1. Split Spindle Clamp Plate (Cut Qty 2, stacked for axial rigidity)
spindle_clamp = (
    cq.Workplane("XY")
    .box(CLAMP_WIDTH_MM, CLAMP_DEPTH_MM, CLAMP_PLATE_THICKNESS_MM)
    .edges("|Z")
    .fillet(OUTER_FILLET_MM)
    .faces(">Z")
    .workplane()
    .center(0.0, BORE_CENTER_Y_MM)
    .hole(CLAMP_BORE_DIA_MM)
    .faces(">Z")
    .workplane()
    .center(0.0, (CLAMP_DEPTH_MM * 0.5) - 8.0)
    .rect(PINCH_SLOT_WIDTH_MM, 16.0 + SPINDLE_BODY_OD_MM * 0.15)
    .cutThruAll()
    .faces(">Z")
    .workplane()
    .pushPoints([(-REAR_BOLT_INSET_X_MM, REAR_BOLT_Y_MM), (REAR_BOLT_INSET_X_MM, REAR_BOLT_Y_MM)])
    .hole(BOLT_CLEARANCE_M8_MM)
)

# 2. Z-Axis Carriage Backing Plate
z_carriage = (
    cq.Workplane("XY")
    .box(Z_CARRIAGE_WIDTH_MM, Z_CARRIAGE_HEIGHT_MM, Z_CARRIAGE_THICKNESS_MM)
    .edges("|Z")
    .fillet(OUTER_FILLET_MM)
    .faces(">Z")
    .workplane()
    .rect(Z_RAIL_BOLT_SPACING_X_MM, Z_RAIL_BOLT_SPACING_Y_MM, forConstruction=True)
    .vertices()
    .hole(BOLT_CLEARANCE_M6_MM)
    .faces(">Z")
    .workplane()
    .hole(Z_NUT_CLEARANCE_DIA_MM)
)

if __name__ == "__main__":
    cq.exporters.export(spindle_clamp, "${toolSlug}_spindle_clamp.step")
    cq.exporters.export(z_carriage, "${toolSlug}_z_carriage.step")
    print("Exported parametric STEP files for", MATERIAL_GRADE)
`;
    return { filename: `${toolSlug}-cadquery.py`, content };
  }

  if (input.toolId === 'fixed-bridge-cnc-mill') {
    const xTravel = numMetric(m, 'xTravel', 400);
    const yTravel = numMetric(m, 'yTravel', 300);
    const zTravel = numMetric(m, 'zTravel', 130);
    const clampDia = numMetric(m, 'clampDiaMm', 80);
    const tableW = numMetric(m, 'tableW', 440);
    const tableD = numMetric(m, 'tableD', 320);
    const mountStyle = String(m?.mountStyle ?? 'round-clamp');
    const isRound = mountStyle === 'round-clamp';
    const content = `${header}
# ==============================================================================
# FIXED-BRIDGE MOVING-TABLE CNC MILL — PARAMETRIC PARTS (SI mm)
# Travel envelope: ${xTravel.toFixed(0)} x ${yTravel.toFixed(0)} x ${zTravel.toFixed(0)} mm
# ==============================================================================
SPINDLE_BODY_OD_MM = ${clampDia.toFixed(2)}          # Verify exact OD with calipers before machining
FIXTURE_TABLE_W_MM = ${tableW.toFixed(1)}
FIXTURE_TABLE_D_MM = ${tableD.toFixed(1)}
FIXTURE_PLATE_T_MM = 20.0
Z_PLATE_W_MM = max(130.0, SPINDLE_BODY_OD_MM + 50.0)
Z_PLATE_H_MM = ${(zTravel + 90).toFixed(1)}
Z_PLATE_T_MM = 20.0
GUSSET_BASE_MM = 140.0
GUSSET_HEIGHT_MM = 180.0
GUSSET_T_MM = 10.0

# 1. Moving 6082-T6 Fixture Plate (M6 @ 50 mm grid, corner M8 hold-downs)
fixture_plate = (
    cq.Workplane("XY")
    .box(FIXTURE_TABLE_W_MM, FIXTURE_TABLE_D_MM, FIXTURE_PLATE_T_MM)
    .edges("|Z")
    .fillet(OUTER_FILLET_MM)
)

# 2. Z-Axis Spindle Plate (${isRound ? 'split clamp block below' : 'SQUARE FLANGE: verify bolt centers off vendor drawing!'})
z_plate = (
    cq.Workplane("XY")
    .box(Z_PLATE_W_MM, Z_PLATE_H_MM, Z_PLATE_T_MM)
    .edges("|Z")
    .fillet(OUTER_FILLET_MM)
)

${
  isRound
    ? `# 3. Round Spindle Split Clamp Block
CLAMP_W_MM = max(110.0, SPINDLE_BODY_OD_MM + 38.0)
CLAMP_H_MM = max(100.0, SPINDLE_BODY_OD_MM + 34.0)
spindle_clamp = (
    cq.Workplane("XY")
    .box(CLAMP_W_MM, CLAMP_H_MM, 25.0)
    .faces(">Z")
    .workplane()
    .hole(SPINDLE_BODY_OD_MM + SPINDLE_CLAMP_CLEARANCE_MM)
)
`
    : `# 3. Square-Flange Mount: Add exact bolt pattern from spindle nameplate/drawing before export.
`
}
if __name__ == "__main__":
    cq.exporters.export(fixture_plate, "${toolSlug}_fixture_plate.step")
    cq.exporters.export(z_plate, "${toolSlug}_z_plate.step")
${isRound ? `    cq.exporters.export(spindle_clamp, "${toolSlug}_spindle_clamp.step")\n` : ''}    print("Exported Fixed-Bridge CNC Mill STEP files")
`;
    return { filename: `${toolSlug}-cadquery.py`, content };
  }

  if (input.toolId === 'mini-lathe') {
    const centerH = numMetric(m, 'centerH', 70);
    const clampDia = numMetric(m, 'clampBoreDia', 43);
    const bedW = numMetric(m, 'bedWidthMm', 100);
    const shaftDia = numMetric(m, 'spindleShaftDia', 20);
    const brgOd = shaftDia >= 20 ? 47.0 : 28.0; // 6204 (47 mm) or 6001 (28 mm) ISO 15
    const content = `${header}
# ==============================================================================
# DIY MINI LATHE — PARAMETRIC HEADSTOCK & CARRIAGE DIMENSIONS (SI mm)
# ==============================================================================
SPINDLE_CENTER_HEIGHT_MM = ${centerH.toFixed(2)}
POWERHEAD_COLLAR_OD_MM = ${clampDia.toFixed(2)}
BED_WIDTH_MM = ${bedW.toFixed(1)}
SPINDLE_SHAFT_DIA_MM = ${shaftDia.toFixed(1)}
BEARING_OUTER_DIA_MM = ${brgOd.toFixed(2)}          # ISO 15 (6204 = 47 mm, 6001 = 28 mm)
PLATE_THICKNESS_MM = ${tol.plateThicknessMm.toFixed(2)}

BULKHEAD_WIDTH_MM = max(BED_WIDTH_MM + 24.0, POWERHEAD_COLLAR_OD_MM + 44.0)
BULKHEAD_HEIGHT_MM = SPINDLE_CENTER_HEIGHT_MM + max(36.0, BEARING_OUTER_DIA_MM * 0.78)
BEARING_HOUSING_BORE_MM = BEARING_OUTER_DIA_MM + BEARING_FIT_TOL_MM
POWERHEAD_CLAMP_BORE_MM = POWERHEAD_COLLAR_OD_MM + SPINDLE_CLAMP_CLEARANCE_MM
BASE_BOLT_SPAN_MM = BULKHEAD_WIDTH_MM - 28.0
BASE_BOLT_Y_MM = -(BULKHEAD_HEIGHT_MM * 0.5) + 12.0
SPINDLE_AXIS_Y_MM = -(BULKHEAD_HEIGHT_MM * 0.5) + SPINDLE_CENTER_HEIGHT_MM

SADDLE_LENGTH_MM = 150.0
SADDLE_WIDTH_MM = BED_WIDTH_MM + 32.0
SADDLE_RAIL_PITCH_X_MM = 110.0
SADDLE_RAIL_PITCH_Y_MM = BED_WIDTH_MM - 16.0

# 1. Twin-Bearing Isolated Headstock Bulkhead (Cut Qty 2)
headstock_bulkhead = (
    cq.Workplane("XY")
    .box(BULKHEAD_WIDTH_MM, BULKHEAD_HEIGHT_MM, PLATE_THICKNESS_MM)
    .edges("|Z")
    .fillet(OUTER_FILLET_MM)
    .faces(">Z")
    .workplane()
    .center(0.0, SPINDLE_AXIS_Y_MM)
    .hole(BEARING_HOUSING_BORE_MM)
    .faces(">Z")
    .workplane()
    .pushPoints([(-BASE_BOLT_SPAN_MM * 0.5, BASE_BOLT_Y_MM), (BASE_BOLT_SPAN_MM * 0.5, BASE_BOLT_Y_MM)])
    .hole(BOLT_CLEARANCE_M10_MM)
)

# 2. Split Powerhead Collar Clamp (43 mm Euro Drill / 19 mm Dremel)
powerhead_clamp = (
    cq.Workplane("XY")
    .box(BULKHEAD_WIDTH_MM, BULKHEAD_HEIGHT_MM, PLATE_THICKNESS_MM)
    .edges("|Z")
    .fillet(OUTER_FILLET_MM)
    .faces(">Z")
    .workplane()
    .center(0.0, SPINDLE_AXIS_Y_MM)
    .hole(POWERHEAD_CLAMP_BORE_MM)
    .faces(">Z")
    .workplane()
    .center(0.0, (BULKHEAD_HEIGHT_MM * 0.5) - 10.0)
    .rect(PINCH_SLOT_WIDTH_MM, 20.0 + POWERHEAD_COLLAR_OD_MM * 0.25)
    .cutThruAll()
    .faces(">Z")
    .workplane()
    .pushPoints([(-BASE_BOLT_SPAN_MM * 0.5, BASE_BOLT_Y_MM), (BASE_BOLT_SPAN_MM * 0.5, BASE_BOLT_Y_MM)])
    .hole(BOLT_CLEARANCE_M10_MM)
)

# 3. Carriage Saddle Plate
carriage_saddle = (
    cq.Workplane("XY")
    .box(SADDLE_LENGTH_MM, SADDLE_WIDTH_MM, PLATE_THICKNESS_MM)
    .edges("|Z")
    .fillet(OUTER_FILLET_MM)
    .faces(">Z")
    .workplane()
    .rect(SADDLE_RAIL_PITCH_X_MM, SADDLE_RAIL_PITCH_Y_MM, forConstruction=True)
    .vertices()
    .hole(BOLT_CLEARANCE_M6_MM)
)

if __name__ == "__main__":
    cq.exporters.export(headstock_bulkhead, "${toolSlug}_headstock_bulkhead.step")
    cq.exporters.export(powerhead_clamp, "${toolSlug}_powerhead_clamp.step")
    cq.exporters.export(carriage_saddle, "${toolSlug}_carriage_saddle.step")
    print("Exported parametric STEP files for", MATERIAL_GRADE)
`;
    return { filename: `${toolSlug}-cadquery.py`, content };
  }

  if (input.toolId === 'cartridge-c-frame') {
    const throat = numMetric(m, 'throat', 115);
    const spineD = numMetric(m, 'spineDepth', 100);
    const frameH = numMetric(m, 'frameHeight', 225);
    const frameD = numMetric(m, 'frameDepth', 242);
    const pinDia = numMetric(m, 'pinDia', 9.52);
    const content = `${header}
# ==============================================================================
# CARTRIDGE C-FRAME PRESS — PARAMETRIC CHEEK PLATE (SI mm)
# ==============================================================================
FRAME_DEPTH_MM = ${frameD.toFixed(1)}
FRAME_HEIGHT_MM = ${frameH.toFixed(1)}
THROAT_DEPTH_MM = ${throat.toFixed(1)}
SPINE_DEPTH_MM = ${spineD.toFixed(1)}
JAW_ARM_HEIGHT_MM = 62.0
CHEEK_THICKNESS_MM = 12.0            # EN 10029 structural cheek plate (Cut Qty 2)
DETENT_PIN_DIA_MM = ${pinDia.toFixed(2)}
PIN_BORE_CLEARANCE_MM = 0.10         # ISO 286-2 H7/g6 slip pin fit
PIN_BORE_DIA_MM = DETENT_PIN_DIA_MM + PIN_BORE_CLEARANCE_MM

THROAT_WINDOW_H_MM = FRAME_HEIGHT_MM - 2.0 * JAW_ARM_HEIGHT_MM
THROAT_CUT_X_OFFSET_MM = SPINE_DEPTH_MM * 0.5
PIN_X_FROM_CENTER_MM = (FRAME_DEPTH_MM * 0.5) - 21.0
PIN_Y_FROM_CENTER_MM = (FRAME_HEIGHT_MM * 0.5) - (JAW_ARM_HEIGHT_MM - 14.0)

c_frame_cheek = (
    cq.Workplane("XY")
    .box(FRAME_DEPTH_MM, FRAME_HEIGHT_MM, CHEEK_THICKNESS_MM)
    .edges("|Z")
    .fillet(OUTER_FILLET_MM)
    .faces(">Z")
    .workplane()
    .center(THROAT_CUT_X_OFFSET_MM, 0.0)
    .rect(FRAME_DEPTH_MM - SPINE_DEPTH_MM + CUTTING_KERF_MM, THROAT_WINDOW_H_MM)
    .cutThruAll()
    .faces(">Z")
    .workplane()
    .pushPoints([
        (PIN_X_FROM_CENTER_MM, -PIN_Y_FROM_CENTER_MM),
        (PIN_X_FROM_CENTER_MM - 30.0, PIN_Y_FROM_CENTER_MM),
    ])
    .hole(PIN_BORE_DIA_MM)
)

if __name__ == "__main__":
    cq.exporters.export(c_frame_cheek, "${toolSlug}_cheek_plate.step")
    print("Exported parametric C-Frame cheek STEP for", MATERIAL_GRADE)
`;
    return { filename: `${toolSlug}-cadquery.py`, content };
  }

  // Generic parametric tooling mounting plate / fixture script (English Wheel, Notcher, Press, etc.)
  const baseW = numMetric(m, 'baseWidthMm', numMetric(m, 'bedWidthMm', 180));
  const baseL = numMetric(m, 'baseDepthMm', numMetric(m, 'bedLengthMm', 220));
  const boreDia = numMetric(m, 'clampDiaMm', numMetric(m, 'shaftDia', numMetric(m, 'pinDia', 25)));
  const content = `${header}
# ==============================================================================
# PARAMETRIC WORKSHOP FIXTURE / MOUNTING PLATE (SI mm)
# ==============================================================================
PLATE_LENGTH_MM = ${Math.max(100, baseL).toFixed(1)}
PLATE_WIDTH_MM = ${Math.max(80, baseW).toFixed(1)}
PLATE_THICKNESS_MM = ${tol.plateThicknessMm.toFixed(2)}
PRIMARY_BORE_NOMINAL_MM = ${boreDia.toFixed(2)}
PRIMARY_BORE_DIA_MM = PRIMARY_BORE_NOMINAL_MM + BEARING_FIT_TOL_MM
MOUNT_BOLT_PITCH_X_MM = PLATE_LENGTH_MM - 36.0
MOUNT_BOLT_PITCH_Y_MM = PLATE_WIDTH_MM - 36.0

fixture_plate = (
    cq.Workplane("XY")
    .box(PLATE_LENGTH_MM, PLATE_WIDTH_MM, PLATE_THICKNESS_MM)
    .edges("|Z")
    .fillet(OUTER_FILLET_MM)
    .faces(">Z")
    .workplane()
    .hole(PRIMARY_BORE_DIA_MM)
    .faces(">Z")
    .workplane()
    .rect(MOUNT_BOLT_PITCH_X_MM, MOUNT_BOLT_PITCH_Y_MM, forConstruction=True)
    .vertices()
    .hole(BOLT_CLEARANCE_M10_MM)
)

if __name__ == "__main__":
    cq.exporters.export(fixture_plate, "${toolSlug}_fixture_plate.step")
    print("Exported parametric fixture plate STEP for", MATERIAL_GRADE)
`;
  return { filename: `${toolSlug}-cadquery.py`, content };
}

export function generateToolMakingOpenScadScript(
  input: ToolMakingInput,
  result: ToolMakingResult,
  tol: ParametricToolingTolerances = DEFAULT_PARAMETRIC_TOLERANCES
): { filename: string; content: string } {
  const m = result.extendedSummary?.metrics;
  const toolSlug = result.extendedSummary?.slug ?? input.toolId;

  const header = `// ============================================================================
// FormMetal Parametric Tooling Script (OpenSCAD)
// Tool: ${result.extendedSummary?.title ?? input.toolId}
// Units: Strictly SI (mm) | Reference Temp: ${tol.metrologyTempC.toFixed(1)} C (ISO 1)
// Material Grade: ${tol.materialGrade}
// Standards: ISO 286-2, ISO 273 (Medium), ISO 9013 (Kerf), EN 10029
// ============================================================================

$fn = 64;

// --- Named Tolerance & Clearance Variables ---
spindle_clamp_clearance_mm = ${tol.spindleClampClearanceMm.toFixed(3)}; // ISO 286-2
pinch_slot_width_mm        = ${tol.pinchSlotWidthMm.toFixed(2)};
bearing_fit_tol_mm         = ${tol.bearingFitTolMm.toFixed(3)};        // ISO 286-2 H7
bolt_clearance_m6_mm       = ${tol.boltClearanceM6Mm.toFixed(2)};      // ISO 273 Medium
bolt_clearance_m8_mm       = ${tol.boltClearanceM8Mm.toFixed(2)};      // ISO 273 Medium
bolt_clearance_m10_mm      = ${tol.boltClearanceM10Mm.toFixed(2)};     // ISO 273 Medium
bolt_clearance_m12_mm      = ${tol.boltClearanceM12Mm.toFixed(2)};     // ISO 273 Medium
cutting_kerf_mm            = ${tol.cuttingKerfMm.toFixed(2)};          // ISO 9013
outer_fillet_mm            = ${tol.filletRadiusMm.toFixed(2)};
through_cut_overtravel_mm  = 2.0;

module rounded_plate(w, h, t, r) {
    linear_extrude(height = t)
        offset(r = r)
            offset(delta = -r)
                square([w, h], center = true);
}
`;

  if (input.toolId === 'mini-mill' || input.toolId === 'benchtop-vertical-mill') {
    const clampDia = numMetric(m, 'clampDiaMm', input.toolId === 'benchtop-vertical-mill' ? 55 : 65);
    const throat = numMetric(m, 'throatReach', numMetric(m, 'throatReachMm', 140));
    const content = `${header}
// --- DIY Mini Mill Named Geometry Variables (SI mm) ---
spindle_body_od_mm    = ${clampDia.toFixed(2)};
throat_reach_mm       = ${throat.toFixed(1)};
plate_thickness_mm    = ${tol.plateThicknessMm.toFixed(2)};
clamp_wall_margin_mm  = 19.0;
clamp_width_mm        = max(96.0, spindle_body_od_mm + 2 * clamp_wall_margin_mm);
clamp_depth_mm        = max(95.0, throat_reach_mm * 0.72);
clamp_bore_dia_mm     = spindle_body_od_mm + spindle_clamp_clearance_mm;
bore_center_y_mm      = (clamp_depth_mm / 2) - (spindle_body_od_mm / 2) - 16.0;
rear_bolt_x_mm        = (clamp_width_mm / 2) - 18.0;
rear_bolt_y_mm        = -(clamp_depth_mm / 2) + 14.0;

module mini_mill_spindle_clamp() {
    difference() {
        rounded_plate(clamp_width_mm, clamp_depth_mm, plate_thickness_mm, outer_fillet_mm);
        // Main spindle collar bore
        translate([0, bore_center_y_mm, -through_cut_overtravel_mm / 2])
            cylinder(d = clamp_bore_dia_mm, h = plate_thickness_mm + through_cut_overtravel_mm);
        // Front pinch split slot
        translate([0, (clamp_depth_mm / 2) - 8.0, -through_cut_overtravel_mm / 2])
            linear_extrude(height = plate_thickness_mm + through_cut_overtravel_mm)
                square([pinch_slot_width_mm, 18.0 + spindle_body_od_mm * 0.15], center = true);
        // Rear Z-carriage M8 mounting bores (ISO 273)
        for (sx = [-1, 1]) {
            translate([sx * rear_bolt_x_mm, rear_bolt_y_mm, -through_cut_overtravel_mm / 2])
                cylinder(d = bolt_clearance_m8_mm, h = plate_thickness_mm + through_cut_overtravel_mm);
        }
    }
}

mini_mill_spindle_clamp();
`;
    return { filename: `${toolSlug}-openscad.scad`, content };
  }

  if (input.toolId === 'fixed-bridge-cnc-mill') {
    const clampDia = numMetric(m, 'clampDiaMm', 80);
    const tableW = numMetric(m, 'tableW', 440);
    const tableD = numMetric(m, 'tableD', 320);
    const mountStyle = String(m?.mountStyle ?? 'round-clamp');
    const content = `${header}
// --- Fixed-Bridge CNC Mill Named Geometry Variables (SI mm) ---
spindle_body_od_mm  = ${clampDia.toFixed(2)}; // Verify with calipers before boring
fixture_table_w_mm  = ${tableW.toFixed(1)};
fixture_table_d_mm  = ${tableD.toFixed(1)};
fixture_plate_t_mm  = 20.0;
clamp_w_mm          = max(110.0, spindle_body_od_mm + 38.0);
clamp_h_mm          = max(100.0, spindle_body_od_mm + 34.0);
clamp_t_mm          = 25.0;

module fixture_plate() {
    difference() {
        rounded_plate(fixture_table_w_mm, fixture_table_d_mm, fixture_plate_t_mm, outer_fillet_mm);
        for (sx = [-1, 1], sy = [-1, 1]) {
            translate([sx * (fixture_table_w_mm / 2 - 20), sy * (fixture_table_d_mm / 2 - 20), -through_cut_overtravel_mm / 2])
                cylinder(d = bolt_clearance_m8_mm, h = fixture_plate_t_mm + through_cut_overtravel_mm);
        }
    }
}

${
  mountStyle === 'round-clamp'
    ? `module spindle_split_clamp() {
    difference() {
        rounded_plate(clamp_w_mm, clamp_h_mm, clamp_t_mm, outer_fillet_mm);
        translate([0, 4, -through_cut_overtravel_mm / 2])
            cylinder(d = spindle_body_od_mm + spindle_clamp_clearance_mm, h = clamp_t_mm + through_cut_overtravel_mm);
        translate([0, clamp_h_mm / 2 - 12, -through_cut_overtravel_mm / 2])
            linear_extrude(height = clamp_t_mm + through_cut_overtravel_mm)
                square([pinch_slot_width_mm, clamp_h_mm * 0.45], center = true);
    }
}
spindle_split_clamp();`
    : `// Square-flange spindle: verify exact hole centers off manufacturer drawing before drilling.
fixture_plate();`
}
`;
    return { filename: `${toolSlug}-openscad.scad`, content };
  }

  if (input.toolId === 'mini-lathe') {
    const centerH = numMetric(m, 'centerH', 70);
    const clampDia = numMetric(m, 'clampBoreDia', 43);
    const bedW = numMetric(m, 'bedWidthMm', 100);
    const shaftDia = numMetric(m, 'spindleShaftDia', 20);
    const brgOd = shaftDia >= 20 ? 47.0 : 28.0;
    const content = `${header}
// --- DIY Mini Lathe Named Geometry Variables (SI mm) ---
spindle_center_h_mm     = ${centerH.toFixed(2)};
powerhead_collar_od_mm  = ${clampDia.toFixed(2)};
bed_width_mm            = ${bedW.toFixed(1)};
bearing_od_mm           = ${brgOd.toFixed(2)}; // ISO 15
plate_thickness_mm      = ${tol.plateThicknessMm.toFixed(2)};

bulkhead_width_mm       = max(bed_width_mm + 24.0, powerhead_collar_od_mm + 44.0);
bulkhead_height_mm      = spindle_center_h_mm + max(36.0, bearing_od_mm * 0.78);
bearing_bore_dia_mm     = bearing_od_mm + bearing_fit_tol_mm;
powerhead_bore_dia_mm   = powerhead_collar_od_mm + spindle_clamp_clearance_mm;
spindle_axis_y_mm       = -(bulkhead_height_mm / 2) + spindle_center_h_mm;
base_bolt_x_mm          = (bulkhead_width_mm / 2) - 14.0;
base_bolt_y_mm          = -(bulkhead_height_mm / 2) + 12.0;

module lathe_headstock_plate(is_powerhead_clamp = false) {
    bore_d = is_powerhead_clamp ? powerhead_bore_dia_mm : bearing_bore_dia_mm;
    difference() {
        rounded_plate(bulkhead_width_mm, bulkhead_height_mm, plate_thickness_mm, outer_fillet_mm);
        translate([0, spindle_axis_y_mm, -through_cut_overtravel_mm / 2])
            cylinder(d = bore_d, h = plate_thickness_mm + through_cut_overtravel_mm);
        if (is_powerhead_clamp) {
            translate([0, (bulkhead_height_mm / 2) - 10.0, -through_cut_overtravel_mm / 2])
                linear_extrude(height = plate_thickness_mm + through_cut_overtravel_mm)
                    square([pinch_slot_width_mm, 22.0 + powerhead_collar_od_mm * 0.2], center = true);
        }
        for (sx = [-1, 1]) {
            translate([sx * base_bolt_x_mm, base_bolt_y_mm, -through_cut_overtravel_mm / 2])
                cylinder(d = bolt_clearance_m10_mm, h = plate_thickness_mm + through_cut_overtravel_mm);
        }
    }
}

// Left: Twin-bearing bulkhead | Right: Split powerhead clamp
translate([-(bulkhead_width_mm * 0.6), 0, 0]) lathe_headstock_plate(false);
translate([ (bulkhead_width_mm * 0.6), 0, 0]) lathe_headstock_plate(true);
`;
    return { filename: `${toolSlug}-openscad.scad`, content };
  }

  const baseW = numMetric(m, 'baseWidthMm', numMetric(m, 'bedWidthMm', 180));
  const baseL = numMetric(m, 'baseDepthMm', numMetric(m, 'bedLengthMm', 220));
  const boreDia = numMetric(m, 'clampDiaMm', numMetric(m, 'shaftDia', numMetric(m, 'pinDia', 25)));
  const content = `${header}
// --- Parametric Tooling Plate Variables (SI mm) ---
plate_length_mm         = ${Math.max(100, baseL).toFixed(1)};
plate_width_mm          = ${Math.max(80, baseW).toFixed(1)};
plate_thickness_mm      = ${tol.plateThicknessMm.toFixed(2)};
primary_bore_nominal_mm = ${boreDia.toFixed(2)};
primary_bore_dia_mm     = primary_bore_nominal_mm + bearing_fit_tol_mm;
bolt_pitch_x_mm         = plate_length_mm - 36.0;
bolt_pitch_y_mm         = plate_width_mm - 36.0;

module tooling_fixture_plate() {
    difference() {
        rounded_plate(plate_length_mm, plate_width_mm, plate_thickness_mm, outer_fillet_mm);
        translate([0, 0, -through_cut_overtravel_mm / 2])
            cylinder(d = primary_bore_dia_mm, h = plate_thickness_mm + through_cut_overtravel_mm);
        for (sx = [-1, 1], sy = [-1, 1]) {
            translate([sx * bolt_pitch_x_mm / 2, sy * bolt_pitch_y_mm / 2, -through_cut_overtravel_mm / 2])
                cylinder(d = bolt_clearance_m10_mm, h = plate_thickness_mm + through_cut_overtravel_mm);
        }
    }
}

tooling_fixture_plate();
`;
  return { filename: `${toolSlug}-openscad.scad`, content };
}
