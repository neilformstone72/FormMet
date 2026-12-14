/**
 * Pure Parametric CAD Script Generators (Python CadQuery 2.x & OpenSCAD)
 * for ALL Automotive Fabrication Hardware Tools:
 *  1. Brackets & Gussets (Tabs, L-Brackets, U-Clevis, Corner Gussets)
 *  2. Billet Brake Disc Bells (Hats)
 *  3. Radial Caliper Offset Adapter Plates
 *  4. Bellhousing Adapter Plates
 *  5. Wishbone / A-Arm Jig Boards & Dimple-Die Chassis Gussets
 *  6. Exhaust Header Flanges
 *
 * Standards:
 * - Strictly SI (mm) | ISO 1 Metrology Reference (20.0 C / 293.15 K)
 * - ISO 286-2 (H7 Spigot / Pilot / Dowel fits: +0.015 mm CNC nominal)
 * - ISO 273 Medium (Fastener clearance holes: M6=6.6, M8=9.0, M10=11.0, M12=13.5 mm)
 * - ISO 9013 (Laser/waterjet kerf allowance: 0.20 mm)
 * - DIN 6935 (Sheet bend inside radius: 1.5x t steel / 2.0x t aluminium)
 *
 * ZERO raw vertex coordinates — all geometry is driven by named parametric variables.
 * Strictly pure TypeScript — zero DOM, zero React, zero browser globals.
 */

export interface HardwareCadTolerances {
  materialGrade: string;
  metrologyTempC: number;
  h7BoreOffsetMm: number;
  cuttingKerfMm: number;
  boltClearanceM6Mm: number;
  boltClearanceM8Mm: number;
  boltClearanceM10Mm: number;
  boltClearanceM12Mm: number;
  steelBendRadiusFactor: number;
  alloyBendRadiusFactor: number;
}

export const DEFAULT_HARDWARE_CAD_TOLERANCES: HardwareCadTolerances = {
  materialGrade: 'EN 10025-2 S275JR',
  metrologyTempC: 20.0,
  h7BoreOffsetMm: 0.015,
  cuttingKerfMm: 0.2,
  boltClearanceM6Mm: 6.6,
  boltClearanceM8Mm: 9.0,
  boltClearanceM10Mm: 11.0,
  boltClearanceM12Mm: 13.5,
  steelBendRadiusFactor: 1.5,
  alloyBendRadiusFactor: 2.0,
};

export interface CadScriptArtifact {
  filename: string;
  language: 'cadquery-python' | 'openscad';
  partTitle: string;
  content: string;
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'hardware-part';
}

function cqHeader(partTitle: string, materialGrade: string, tol: HardwareCadTolerances): string {
  return `#!/usr/bin/env python3
"""
FormMetal Parametric Hardware CAD Script (CadQuery 2.x)
Part: ${partTitle}
Units: Strictly SI (mm) | Metrology Reference: ${tol.metrologyTempC.toFixed(1)} C (ISO 1)
Material Grade: ${materialGrade}
Standards: ISO 286-2 (H7), ISO 273 (Medium), ISO 9013 (Kerf), DIN 6935 (Bend Radius)
"""
import math
import cadquery as cq

# ==============================================================================
# NAMED STANDARD TOLERANCE & CLEARANCE VARIABLES (SI mm)
# ==============================================================================
MATERIAL_GRADE = "${materialGrade}"
METROLOGY_TEMP_C = ${tol.metrologyTempC.toFixed(1)}        # ISO 1
H7_BORE_OFFSET_MM = ${tol.h7BoreOffsetMm.toFixed(3)}      # ISO 286-2 H7 CNC nominal
CUTTING_KERF_MM = ${tol.cuttingKerfMm.toFixed(2)}          # ISO 9013 laser/waterjet kerf
BOLT_CLEARANCE_M6_MM = ${tol.boltClearanceM6Mm.toFixed(2)}  # ISO 273 Medium
BOLT_CLEARANCE_M8_MM = ${tol.boltClearanceM8Mm.toFixed(2)}  # ISO 273 Medium
BOLT_CLEARANCE_M10_MM = ${tol.boltClearanceM10Mm.toFixed(2)} # ISO 273 Medium
BOLT_CLEARANCE_M12_MM = ${tol.boltClearanceM12Mm.toFixed(2)} # ISO 273 Medium
`;
}

function scadHeader(partTitle: string, materialGrade: string, tol: HardwareCadTolerances): string {
  return `// =============================================================================
// FormMetal Parametric Hardware CAD Script (OpenSCAD)
// Part: ${partTitle}
// Units: Strictly SI (mm) | Metrology Reference: ${tol.metrologyTempC.toFixed(1)} C (ISO 1)
// Material Grade: ${materialGrade}
// Standards: ISO 286-2 (H7), ISO 273 (Medium), ISO 9013 (Kerf), DIN 6935
// =============================================================================
$fn = 72;

// Named standard tolerances & clearances (SI mm)
H7_BORE_OFFSET_MM = ${tol.h7BoreOffsetMm.toFixed(3)};
CUTTING_KERF_MM = ${tol.cuttingKerfMm.toFixed(2)};
BOLT_CLEARANCE_M6_MM = ${tol.boltClearanceM6Mm.toFixed(2)};
BOLT_CLEARANCE_M8_MM = ${tol.boltClearanceM8Mm.toFixed(2)};
BOLT_CLEARANCE_M10_MM = ${tol.boltClearanceM10Mm.toFixed(2)};
BOLT_CLEARANCE_M12_MM = ${tol.boltClearanceM12Mm.toFixed(2)};
`;
}

// ============================================================================
// 1. BRACKETS & GUSSETS (Tab / L-Bracket / U-Clevis / Corner Gusset)
// ============================================================================
export interface BracketCadParams {
  bracketType: string;
  materialGrade: string;
  thicknessMm: number;
  widthMm: number;
  heightMm: number;
  baseLegMm: number;
  clevisInsideGapMm: number;
  insideBendRadiusMm: number;
  boltHoleDiaMm: number;
  holeCenterHeightMm: number;
  cornerRadiusMm: number;
  lighteningHoleDiaMm?: number;
}

export function generateBracketCadQueryScript(
  p: BracketCadParams,
  tol: HardwareCadTolerances = DEFAULT_HARDWARE_CAD_TOLERANCES
): CadScriptArtifact {
  const title = `Bracket (${p.bracketType})`;
  const t = Math.max(1.0, p.thicknessMm);
  const ri = Math.max(t * tol.steelBendRadiusFactor, p.insideBendRadiusMm);
  const content = `${cqHeader(title, p.materialGrade || 'EN 10025-2 S275JR', tol)}
# ==============================================================================
# NAMED PART PARAMETERS (SI mm)
# ==============================================================================
BRACKET_TYPE = "${p.bracketType}"
PLATE_THICKNESS_MM = ${t.toFixed(2)}
INSIDE_BEND_RADIUS_MM = ${ri.toFixed(2)}        # DIN 6935
WIDTH_MM = ${Math.max(15, p.widthMm).toFixed(2)}
HEIGHT_MM = ${Math.max(20, p.heightMm).toFixed(2)}
BASE_LEG_MM = ${Math.max(20, p.baseLegMm).toFixed(2)}
CLEVIS_INSIDE_GAP_MM = ${Math.max(12, p.clevisInsideGapMm).toFixed(2)}
BOLT_HOLE_DIA_MM = ${Math.max(4, p.boltHoleDiaMm).toFixed(2)}
HOLE_CENTER_HEIGHT_MM = ${Math.max(10, p.holeCenterHeightMm).toFixed(2)}
CORNER_RADIUS_MM = ${Math.max(2, Math.min(p.cornerRadiusMm, p.widthMm * 0.45)).toFixed(2)}
LIGHTENING_HOLE_DIA_MM = ${(p.lighteningHoleDiaMm ?? 0).toFixed(2)}


def build_ear_plate() -> cq.Workplane:
    ear = (
        cq.Workplane("XZ")
        .box(WIDTH_MM, HEIGHT_MM, PLATE_THICKNESS_MM, centered=(True, False, True))
        .edges("|Y")
        .fillet(min(CORNER_RADIUS_MM, WIDTH_MM * 0.45))
        .faces(">Y")
        .workplane(origin=(0, 0, 0))
        .pushPoints([(0, HOLE_CENTER_HEIGHT_MM)])
        .hole(BOLT_HOLE_DIA_MM)
    )
    if LIGHTENING_HOLE_DIA_MM >= 6.0 and HOLE_CENTER_HEIGHT_MM > LIGHTENING_HOLE_DIA_MM + 12.0:
        ear = (
            ear.faces(">Y")
            .workplane(origin=(0, 0, 0))
            .pushPoints([(0, HOLE_CENTER_HEIGHT_MM * 0.48)])
            .hole(LIGHTENING_HOLE_DIA_MM)
        )
    return ear


def build_bracket() -> cq.Workplane:
    if BRACKET_TYPE == "clevis-u":
        ear_offset = (CLEVIS_INSIDE_GAP_MM + PLATE_THICKNESS_MM) / 2.0
        base_span = CLEVIS_INSIDE_GAP_MM + 2.0 * PLATE_THICKNESS_MM
        base = cq.Workplane("XY").box(WIDTH_MM, base_span, PLATE_THICKNESS_MM, centered=(True, True, False))
        ear_l = build_ear_plate().translate((0, -ear_offset, 0))
        ear_r = build_ear_plate().translate((0, ear_offset, 0))
        return base.union(ear_l).union(ear_r)
    if BRACKET_TYPE == "l-bracket":
        base = cq.Workplane("XY").box(WIDTH_MM, BASE_LEG_MM, PLATE_THICKNESS_MM, centered=(True, False, False))
        upright = build_ear_plate().translate((0, PLATE_THICKNESS_MM / 2.0, 0))
        return base.union(upright)
    return build_ear_plate()


result = build_bracket()
if __name__ == "__main__":
    cq.exporters.export(result, "${slugify(title)}.step")
`;
  return {
    filename: `${slugify(title)}-cadquery.py`,
    language: 'cadquery-python',
    partTitle: title,
    content,
  };
}

export function generateBracketOpenScadScript(
  p: BracketCadParams,
  tol: HardwareCadTolerances = DEFAULT_HARDWARE_CAD_TOLERANCES
): CadScriptArtifact {
  const title = `Bracket (${p.bracketType})`;
  const t = Math.max(1.0, p.thicknessMm);
  const ri = Math.max(t * tol.steelBendRadiusFactor, p.insideBendRadiusMm);
  const content = `${scadHeader(title, p.materialGrade || 'EN 10025-2 S275JR', tol)}
// Named part parameters (SI mm)
BRACKET_TYPE = "${p.bracketType}";
PLATE_THICKNESS_MM = ${t.toFixed(2)};
INSIDE_BEND_RADIUS_MM = ${ri.toFixed(2)};
WIDTH_MM = ${Math.max(15, p.widthMm).toFixed(2)};
HEIGHT_MM = ${Math.max(20, p.heightMm).toFixed(2)};
BASE_LEG_MM = ${Math.max(20, p.baseLegMm).toFixed(2)};
CLEVIS_INSIDE_GAP_MM = ${Math.max(12, p.clevisInsideGapMm).toFixed(2)};
BOLT_HOLE_DIA_MM = ${Math.max(4, p.boltHoleDiaMm).toFixed(2)};
HOLE_CENTER_HEIGHT_MM = ${Math.max(10, p.holeCenterHeightMm).toFixed(2)};
CORNER_RADIUS_MM = ${Math.max(2, Math.min(p.cornerRadiusMm, p.widthMm * 0.45)).toFixed(2)};
LIGHTENING_HOLE_DIA_MM = ${(p.lighteningHoleDiaMm ?? 0).toFixed(2)};

module ear_plate() {
  difference() {
    linear_extrude(height = PLATE_THICKNESS_MM, center = true)
      hull() {
        translate([0, HOLE_CENTER_HEIGHT_MM]) circle(r = WIDTH_MM / 2);
        translate([-WIDTH_MM / 2, 0]) square([WIDTH_MM, max(4, HOLE_CENTER_HEIGHT_MM * 0.5)]);
      }
    translate([0, HOLE_CENTER_HEIGHT_MM, 0])
      cylinder(h = PLATE_THICKNESS_MM + 4, d = BOLT_HOLE_DIA_MM, center = true);
    if (LIGHTENING_HOLE_DIA_MM >= 6 && HOLE_CENTER_HEIGHT_MM > LIGHTENING_HOLE_DIA_MM + 12) {
      translate([0, HOLE_CENTER_HEIGHT_MM * 0.45, 0])
        cylinder(h = PLATE_THICKNESS_MM + 4, d = LIGHTENING_HOLE_DIA_MM, center = true);
    }
  }
}

module bracket_assembly() {
  if (BRACKET_TYPE == "clevis-u") {
    ear_offset = (CLEVIS_INSIDE_GAP_MM + PLATE_THICKNESS_MM) / 2;
    translate([-WIDTH_MM / 2, -(CLEVIS_INSIDE_GAP_MM / 2 + PLATE_THICKNESS_MM), 0])
      cube([WIDTH_MM, CLEVIS_INSIDE_GAP_MM + 2 * PLATE_THICKNESS_MM, PLATE_THICKNESS_MM]);
    translate([0, -ear_offset, 0]) rotate([90, 0, 0]) ear_plate();
    translate([0,  ear_offset, 0]) rotate([90, 0, 0]) ear_plate();
  } else if (BRACKET_TYPE == "l-bracket") {
    translate([-WIDTH_MM / 2, 0, 0]) cube([WIDTH_MM, BASE_LEG_MM, PLATE_THICKNESS_MM]);
    translate([0, PLATE_THICKNESS_MM / 2, 0]) rotate([90, 0, 0]) ear_plate();
  } else {
    rotate([90, 0, 0]) ear_plate();
  }
}

bracket_assembly();
`;
  return {
    filename: `${slugify(title)}-openscad.scad`,
    language: 'openscad',
    partTitle: title,
    content,
  };
}

// ============================================================================
// 2. BILLET BRAKE DISC BELL (HAT)
// ============================================================================
export interface BrakeBellCadParams {
  partLabel: string;
  materialGrade: string;
  bellOuterDiaMm: number;
  hubFaceDiaMm: number;
  hubSpigotDiaMm: number;
  hubPcdMm: number;
  hubStudCount: number;
  hubStudHoleDiaMm: number;
  rotorBoltPcdMm: number;
  rotorBoltCount: number;
  rotorBoltHoleDiaMm: number;
  bellOffsetHeightMm: number;
  mountingFlangeThickMm: number;
  rotorFlangeThickMm: number;
  barrelWallThickMm: number;
}

export function generateBrakeBellCadQueryScript(
  p: BrakeBellCadParams,
  tol: HardwareCadTolerances = DEFAULT_HARDWARE_CAD_TOLERANCES
): CadScriptArtifact {
  const title = `Brake Disc Bell (${p.partLabel})`;
  const mat = p.materialGrade || 'EN AW-7075-T651';
  const content = `${cqHeader(title, mat, tol)}
# ==============================================================================
# NAMED BILLET BRAKE BELL PARAMETERS (SI mm)
# ==============================================================================
BELL_OUTER_DIA_MM = ${p.bellOuterDiaMm.toFixed(2)}
HUB_FACE_DIA_MM = ${p.hubFaceDiaMm.toFixed(2)}
HUB_SPIGOT_NOMINAL_MM = ${p.hubSpigotDiaMm.toFixed(2)}
HUB_SPIGOT_CNC_DIA_MM = HUB_SPIGOT_NOMINAL_MM + H7_BORE_OFFSET_MM  # ISO 286-2 H7
HUB_PCD_MM = ${p.hubPcdMm.toFixed(2)}
HUB_STUD_COUNT = ${Math.max(3, Math.round(p.hubStudCount))}
HUB_STUD_HOLE_DIA_MM = ${p.hubStudHoleDiaMm.toFixed(2)}
ROTOR_BOLT_PCD_MM = ${p.rotorBoltPcdMm.toFixed(2)}
ROTOR_BOLT_COUNT = ${Math.max(6, Math.round(p.rotorBoltCount))}
ROTOR_BOLT_HOLE_DIA_MM = ${p.rotorBoltHoleDiaMm.toFixed(2)}
BELL_TOTAL_HEIGHT_MM = ${Math.max(14, p.bellOffsetHeightMm).toFixed(2)}
MOUNT_FLANGE_THICK_MM = ${Math.max(6, p.mountingFlangeThickMm).toFixed(2)}
ROTOR_FLANGE_THICK_MM = ${Math.max(6, p.rotorFlangeThickMm).toFixed(2)}
BARREL_WALL_THICK_MM = ${Math.max(5, p.barrelWallThickMm).toFixed(2)}
BARREL_INNER_DIA_MM = HUB_FACE_DIA_MM - 2.0 * BARREL_WALL_THICK_MM
FILLET_STRESS_RELIEF_MM = 2.5


def build_brake_bell() -> cq.Workplane:
    # Base rotor mounting flange
    bell = cq.Workplane("XY").circle(BELL_OUTER_DIA_MM / 2.0).extrude(ROTOR_FLANGE_THICK_MM)
    # Central barrel up to wheel mounting face
    barrel = (
        cq.Workplane("XY")
        .workplane(offset=ROTOR_FLANGE_THICK_MM)
        .circle(HUB_FACE_DIA_MM / 2.0)
        .extrude(BELL_TOTAL_HEIGHT_MM - ROTOR_FLANGE_THICK_MM)
    )
    bell = bell.union(barrel)

    # Bore internal pocket leaving MOUNT_FLANGE_THICK_MM at top face
    pocket_depth = max(2.0, BELL_TOTAL_HEIGHT_MM - MOUNT_FLANGE_THICK_MM)
    bell = (
        bell.faces("<Z")
        .workplane()
        .circle(BARREL_INNER_DIA_MM / 2.0)
        .cutBlind(-pocket_depth)
    )

    # Central H7 hub spigot bore
    bell = bell.faces(">Z").workplane().hole(HUB_SPIGOT_CNC_DIA_MM)

    # Wheel hub stud bolt circle
    hub_pts = [
        (
            (HUB_PCD_MM / 2.0) * math.cos(2.0 * math.pi * i / HUB_STUD_COUNT),
            (HUB_PCD_MM / 2.0) * math.sin(2.0 * math.pi * i / HUB_STUD_COUNT),
        )
        for i in range(HUB_STUD_COUNT)
    ]
    bell = bell.faces(">Z").workplane().pushPoints(hub_pts).hole(HUB_STUD_HOLE_DIA_MM)

    # Rotor bobbin / mounting bolt circle
    rotor_pts = [
        (
            (ROTOR_BOLT_PCD_MM / 2.0) * math.cos(2.0 * math.pi * i / ROTOR_BOLT_COUNT),
            (ROTOR_BOLT_PCD_MM / 2.0) * math.sin(2.0 * math.pi * i / ROTOR_BOLT_COUNT),
        )
        for i in range(ROTOR_BOLT_COUNT)
    ]
    bell = bell.faces("<Z").workplane().pushPoints(rotor_pts).hole(ROTOR_BOLT_HOLE_DIA_MM)
    return bell


result = build_brake_bell()
if __name__ == "__main__":
    cq.exporters.export(result, "${slugify(title)}.step")
`;
  return {
    filename: `${slugify(title)}-cadquery.py`,
    language: 'cadquery-python',
    partTitle: title,
    content,
  };
}

export function generateBrakeBellOpenScadScript(
  p: BrakeBellCadParams,
  tol: HardwareCadTolerances = DEFAULT_HARDWARE_CAD_TOLERANCES
): CadScriptArtifact {
  const title = `Brake Disc Bell (${p.partLabel})`;
  const mat = p.materialGrade || 'EN AW-7075-T651';
  const content = `${scadHeader(title, mat, tol)}
// Named billet brake bell parameters (SI mm)
BELL_OUTER_DIA_MM = ${p.bellOuterDiaMm.toFixed(2)};
HUB_FACE_DIA_MM = ${p.hubFaceDiaMm.toFixed(2)};
HUB_SPIGOT_CNC_DIA_MM = ${p.hubSpigotDiaMm.toFixed(2)} + H7_BORE_OFFSET_MM;
HUB_PCD_MM = ${p.hubPcdMm.toFixed(2)};
HUB_STUD_COUNT = ${Math.max(3, Math.round(p.hubStudCount))};
HUB_STUD_HOLE_DIA_MM = ${p.hubStudHoleDiaMm.toFixed(2)};
ROTOR_BOLT_PCD_MM = ${p.rotorBoltPcdMm.toFixed(2)};
ROTOR_BOLT_COUNT = ${Math.max(6, Math.round(p.rotorBoltCount))};
ROTOR_BOLT_HOLE_DIA_MM = ${p.rotorBoltHoleDiaMm.toFixed(2)};
BELL_TOTAL_HEIGHT_MM = ${Math.max(14, p.bellOffsetHeightMm).toFixed(2)};
MOUNT_FLANGE_THICK_MM = ${Math.max(6, p.mountingFlangeThickMm).toFixed(2)};
ROTOR_FLANGE_THICK_MM = ${Math.max(6, p.rotorFlangeThickMm).toFixed(2)};
BARREL_WALL_THICK_MM = ${Math.max(5, p.barrelWallThickMm).toFixed(2)};
BARREL_INNER_DIA_MM = HUB_FACE_DIA_MM - 2 * BARREL_WALL_THICK_MM;

module brake_bell() {
  difference() {
    union() {
      cylinder(h = ROTOR_FLANGE_THICK_MM, d = BELL_OUTER_DIA_MM);
      cylinder(h = BELL_TOTAL_HEIGHT_MM, d = HUB_FACE_DIA_MM);
    }
    // Internal lightening pocket
    translate([0, 0, -1])
      cylinder(h = BELL_TOTAL_HEIGHT_MM - MOUNT_FLANGE_THICK_MM + 1, d = BARREL_INNER_DIA_MM);
    // H7 Hub spigot bore
    translate([0, 0, -1])
      cylinder(h = BELL_TOTAL_HEIGHT_MM + 2, d = HUB_SPIGOT_CNC_DIA_MM);
    // Hub stud bolt circle
    for (i = [0 : HUB_STUD_COUNT - 1]) {
      a = i * 360 / HUB_STUD_COUNT;
      translate([HUB_PCD_MM / 2 * cos(a), HUB_PCD_MM / 2 * sin(a), -1])
        cylinder(h = BELL_TOTAL_HEIGHT_MM + 2, d = HUB_STUD_HOLE_DIA_MM);
    }
    // Rotor mount bolt circle
    for (i = [0 : ROTOR_BOLT_COUNT - 1]) {
      a = i * 360 / ROTOR_BOLT_COUNT;
      translate([ROTOR_BOLT_PCD_MM / 2 * cos(a), ROTOR_BOLT_PCD_MM / 2 * sin(a), -1])
        cylinder(h = ROTOR_FLANGE_THICK_MM + 2, d = ROTOR_BOLT_HOLE_DIA_MM);
    }
  }
}

brake_bell();
`;
  return {
    filename: `${slugify(title)}-openscad.scad`,
    language: 'openscad',
    partTitle: title,
    content,
  };
}

// ============================================================================
// 3. RADIAL CALIPER OFFSET ADAPTER PLATE
// ============================================================================
export interface RadialAdapterCadParams {
  caliperName: string;
  materialGrade: string;
  adapterLengthMm: number;
  adapterHeightMm: number;
  adapterThicknessMm: number;
  knuckleCentersMm: number;
  knuckleBoltDiaMm: number;
  caliperCentersMm: number;
  caliperBoltDiaMm: number;
  radialOffsetMm: number;
}

export function generateRadialAdapterCadQueryScript(
  p: RadialAdapterCadParams,
  tol: HardwareCadTolerances = DEFAULT_HARDWARE_CAD_TOLERANCES
): CadScriptArtifact {
  const title = `Radial Caliper Adapter (${p.caliperName})`;
  const mat = p.materialGrade || 'EN AW-7075-T651';
  const content = `${cqHeader(title, mat, tol)}
# ==============================================================================
# NAMED RADIAL CALIPER ADAPTER PARAMETERS (SI mm)
# ==============================================================================
ADAPTER_LENGTH_MM = ${Math.max(80, p.adapterLengthMm).toFixed(2)}
ADAPTER_HEIGHT_MM = ${Math.max(26, p.adapterHeightMm).toFixed(2)}
ADAPTER_THICKNESS_MM = ${Math.max(12, p.adapterThicknessMm).toFixed(2)}
KNUCKLE_CENTERS_MM = ${p.knuckleCentersMm.toFixed(2)}
KNUCKLE_BOLT_CLEARANCE_MM = ${(p.knuckleBoltDiaMm + 0.6).toFixed(2)}  # ISO 273 Medium
CALIPER_CENTERS_MM = ${p.caliperCentersMm.toFixed(2)}
CALIPER_TAP_DRILL_MM = ${(p.caliperBoltDiaMm - 1.5).toFixed(2)}      # M${Math.round(p.caliperBoltDiaMm)}x1.5 tap drill
RADIAL_OFFSET_MM = ${p.radialOffsetMm.toFixed(2)}
OUTER_FILLET_MM = 5.0


def build_radial_adapter() -> cq.Workplane:
    block = (
        cq.Workplane("XY")
        .box(ADAPTER_LENGTH_MM, ADAPTER_THICKNESS_MM, ADAPTER_HEIGHT_MM, centered=(True, True, False))
        .edges("|Z")
        .fillet(OUTER_FILLET_MM)
    )
    # Upright / knuckle mounting through-holes (Y axis)
    knuckle_pts = [
        (-KNUCKLE_CENTERS_MM / 2.0, ADAPTER_HEIGHT_MM * 0.45),
        (KNUCKLE_CENTERS_MM / 2.0, ADAPTER_HEIGHT_MM * 0.45),
    ]
    block = block.faces(">Y").workplane(origin=(0, 0, 0)).pushPoints(knuckle_pts).hole(KNUCKLE_BOLT_CLEARANCE_MM)

    # Radial caliper mounting threaded holes (Z axis top face)
    caliper_pts = [
        (-CALIPER_CENTERS_MM / 2.0, 0.0),
        (CALIPER_CENTERS_MM / 2.0, 0.0),
    ]
    block = block.faces(">Z").workplane().pushPoints(caliper_pts).hole(CALIPER_TAP_DRILL_MM, depth=ADAPTER_HEIGHT_MM * 0.78)
    return block


result = build_radial_adapter()
if __name__ == "__main__":
    cq.exporters.export(result, "${slugify(title)}.step")
`;
  return {
    filename: `${slugify(title)}-cadquery.py`,
    language: 'cadquery-python',
    partTitle: title,
    content,
  };
}

export function generateRadialAdapterOpenScadScript(
  p: RadialAdapterCadParams,
  tol: HardwareCadTolerances = DEFAULT_HARDWARE_CAD_TOLERANCES
): CadScriptArtifact {
  const title = `Radial Caliper Adapter (${p.caliperName})`;
  const mat = p.materialGrade || 'EN AW-7075-T651';
  const content = `${scadHeader(title, mat, tol)}
ADAPTER_LENGTH_MM = ${Math.max(80, p.adapterLengthMm).toFixed(2)};
ADAPTER_HEIGHT_MM = ${Math.max(26, p.adapterHeightMm).toFixed(2)};
ADAPTER_THICKNESS_MM = ${Math.max(12, p.adapterThicknessMm).toFixed(2)};
KNUCKLE_CENTERS_MM = ${p.knuckleCentersMm.toFixed(2)};
KNUCKLE_BOLT_CLEARANCE_MM = ${(p.knuckleBoltDiaMm + 0.6).toFixed(2)};
CALIPER_CENTERS_MM = ${p.caliperCentersMm.toFixed(2)};
CALIPER_TAP_DRILL_MM = ${(p.caliperBoltDiaMm - 1.5).toFixed(2)};
OUTER_FILLET_MM = 5.0;

module radial_adapter() {
  difference() {
    linear_extrude(height = ADAPTER_HEIGHT_MM)
      offset(r = OUTER_FILLET_MM)
        offset(delta = -OUTER_FILLET_MM)
          square([ADAPTER_LENGTH_MM, ADAPTER_THICKNESS_MM], center = true);

    // Upright knuckle through-holes
    for (sx = [-1, 1]) {
      translate([sx * KNUCKLE_CENTERS_MM / 2, 0, ADAPTER_HEIGHT_MM * 0.45])
        rotate([90, 0, 0])
          cylinder(h = ADAPTER_THICKNESS_MM + 4, d = KNUCKLE_BOLT_CLEARANCE_MM, center = true);
    }

    // Radial caliper tapped holes from top face
    for (sx = [-1, 1]) {
      translate([sx * CALIPER_CENTERS_MM / 2, 0, ADAPTER_HEIGHT_MM * 0.22])
        cylinder(h = ADAPTER_HEIGHT_MM, d = CALIPER_TAP_DRILL_MM);
    }
  }
}

radial_adapter();
`;
  return {
    filename: `${slugify(title)}-openscad.scad`,
    language: 'openscad',
    partTitle: title,
    content,
  };
}

// ============================================================================
// 4. BELLHOUSING ADAPTER PLATE
// ============================================================================
export interface BellhousingCadParams {
  swapLabel: string;
  materialGrade: string;
  plateThicknessMm: number;
  outerDiaMm: number;
  centerPilotBoreDiaMm: number;
  engineBoltCount: number;
  engineBoltPcdMm: number;
  gearboxBoltCount: number;
  gearboxBoltPcdMm: number;
  dowelDiaMm: number;
  dowelSpanMm: number;
}

export function generateBellhousingCadQueryScript(
  p: BellhousingCadParams,
  tol: HardwareCadTolerances = DEFAULT_HARDWARE_CAD_TOLERANCES
): CadScriptArtifact {
  const title = `Bellhousing Adapter Plate (${p.swapLabel})`;
  const mat = p.materialGrade || 'EN AW-6082-T651';
  const content = `${cqHeader(title, mat, tol)}
# ==============================================================================
# NAMED BELLHOUSING ADAPTER PARAMETERS (SI mm)
# ==============================================================================
PLATE_THICKNESS_MM = ${Math.max(8, p.plateThicknessMm).toFixed(2)}
OUTER_DIA_MM = ${Math.max(260, p.outerDiaMm).toFixed(2)}
CENTER_PILOT_BORE_CNC_MM = ${Math.max(70, p.centerPilotBoreDiaMm).toFixed(2)} + H7_BORE_OFFSET_MM
ENGINE_BOLT_COUNT = ${Math.max(4, Math.round(p.engineBoltCount))}
ENGINE_BOLT_PCD_MM = ${Math.max(180, p.engineBoltPcdMm).toFixed(2)}
GEARBOX_BOLT_COUNT = ${Math.max(4, Math.round(p.gearboxBoltCount))}
GEARBOX_BOLT_PCD_MM = ${Math.max(160, p.gearboxBoltPcdMm).toFixed(2)}
DOWEL_BORE_CNC_MM = ${Math.max(8, p.dowelDiaMm).toFixed(2)} + H7_BORE_OFFSET_MM
DOWEL_SPAN_MM = ${Math.max(140, p.dowelSpanMm).toFixed(2)}


def build_bellhousing_plate() -> cq.Workplane:
    plate = cq.Workplane("XY").circle(OUTER_DIA_MM / 2.0).extrude(PLATE_THICKNESS_MM)
    # Center crank / input pilot bore
    plate = plate.faces(">Z").workplane().hole(CENTER_PILOT_BORE_CNC_MM)

    # Engine block dowel locating bores (H7)
    dowel_pts = [(-DOWEL_SPAN_MM / 2.0, 0.0), (DOWEL_SPAN_MM / 2.0, 0.0)]
    plate = plate.faces(">Z").workplane().pushPoints(dowel_pts).hole(DOWEL_BORE_CNC_MM)

    # Engine block bolt pattern (ISO 273 M10 clearance)
    eng_pts = [
        (
            (ENGINE_BOLT_PCD_MM / 2.0) * math.cos(2.0 * math.pi * i / ENGINE_BOLT_COUNT),
            (ENGINE_BOLT_PCD_MM / 2.0) * math.sin(2.0 * math.pi * i / ENGINE_BOLT_COUNT),
        )
        for i in range(ENGINE_BOLT_COUNT)
    ]
    plate = plate.faces(">Z").workplane().pushPoints(eng_pts).hole(BOLT_CLEARANCE_M10_MM)

    # Gearbox bellhousing bolt pattern (offset phase by pi / N)
    gb_pts = [
        (
            (GEARBOX_BOLT_PCD_MM / 2.0) * math.cos((2.0 * math.pi * i + math.pi) / GEARBOX_BOLT_COUNT),
            (GEARBOX_BOLT_PCD_MM / 2.0) * math.sin((2.0 * math.pi * i + math.pi) / GEARBOX_BOLT_COUNT),
        )
        for i in range(GEARBOX_BOLT_COUNT)
    ]
    plate = plate.faces(">Z").workplane().pushPoints(gb_pts).hole(BOLT_CLEARANCE_M10_MM)
    return plate


result = build_bellhousing_plate()
if __name__ == "__main__":
    cq.exporters.export(result, "${slugify(title)}.step")
`;
  return {
    filename: `${slugify(title)}-cadquery.py`,
    language: 'cadquery-python',
    partTitle: title,
    content,
  };
}

export function generateBellhousingOpenScadScript(
  p: BellhousingCadParams,
  tol: HardwareCadTolerances = DEFAULT_HARDWARE_CAD_TOLERANCES
): CadScriptArtifact {
  const title = `Bellhousing Adapter Plate (${p.swapLabel})`;
  const mat = p.materialGrade || 'EN AW-6082-T651';
  const content = `${scadHeader(title, mat, tol)}
PLATE_THICKNESS_MM = ${Math.max(8, p.plateThicknessMm).toFixed(2)};
OUTER_DIA_MM = ${Math.max(260, p.outerDiaMm).toFixed(2)};
CENTER_PILOT_BORE_CNC_MM = ${Math.max(70, p.centerPilotBoreDiaMm).toFixed(2)} + H7_BORE_OFFSET_MM;
ENGINE_BOLT_COUNT = ${Math.max(4, Math.round(p.engineBoltCount))};
ENGINE_BOLT_PCD_MM = ${Math.max(180, p.engineBoltPcdMm).toFixed(2)};
GEARBOX_BOLT_COUNT = ${Math.max(4, Math.round(p.gearboxBoltCount))};
GEARBOX_BOLT_PCD_MM = ${Math.max(160, p.gearboxBoltPcdMm).toFixed(2)};
DOWEL_BORE_CNC_MM = ${Math.max(8, p.dowelDiaMm).toFixed(2)} + H7_BORE_OFFSET_MM;
DOWEL_SPAN_MM = ${Math.max(140, p.dowelSpanMm).toFixed(2)};

module bellhousing_adapter_plate() {
  difference() {
    cylinder(h = PLATE_THICKNESS_MM, d = OUTER_DIA_MM);
    translate([0, 0, -1]) cylinder(h = PLATE_THICKNESS_MM + 2, d = CENTER_PILOT_BORE_CNC_MM);
    for (sx = [-1, 1]) {
      translate([sx * DOWEL_SPAN_MM / 2, 0, -1])
        cylinder(h = PLATE_THICKNESS_MM + 2, d = DOWEL_BORE_CNC_MM);
    }
    for (i = [0 : ENGINE_BOLT_COUNT - 1]) {
      a = i * 360 / ENGINE_BOLT_COUNT;
      translate([ENGINE_BOLT_PCD_MM / 2 * cos(a), ENGINE_BOLT_PCD_MM / 2 * sin(a), -1])
        cylinder(h = PLATE_THICKNESS_MM + 2, d = BOLT_CLEARANCE_M10_MM);
    }
    for (i = [0 : GEARBOX_BOLT_COUNT - 1]) {
      a = (i + 0.5) * 360 / GEARBOX_BOLT_COUNT;
      translate([GEARBOX_BOLT_PCD_MM / 2 * cos(a), GEARBOX_BOLT_PCD_MM / 2 * sin(a), -1])
        cylinder(h = PLATE_THICKNESS_MM + 2, d = BOLT_CLEARANCE_M10_MM);
    }
  }
}

bellhousing_adapter_plate();
`;
  return {
    filename: `${slugify(title)}-openscad.scad`,
    language: 'openscad',
    partTitle: title,
    content,
  };
}

// ============================================================================
// 5. WISHBONE / A-ARM JIG BOARD & DIMPLE-DIE GUSSET
// ============================================================================
export interface WishboneJigCadParams {
  jigName: string;
  materialGrade: string;
  boardThicknessMm: number;
  innerPivotSpanMm: number;
  armReachMm: number;
  ballJointOffsetXMm: number;
  pivotBoltDiaMm: number;
  outerPinDiaMm: number;
}

export function generateWishboneJigCadQueryScript(
  p: WishboneJigCadParams,
  tol: HardwareCadTolerances = DEFAULT_HARDWARE_CAD_TOLERANCES
): CadScriptArtifact {
  const title = `Wishbone Jig Plate (${p.jigName})`;
  const mat = p.materialGrade || 'EN 10025-2 S275JR';
  const content = `${cqHeader(title, mat, tol)}
# ==============================================================================
# NAMED WISHBONE WELDING JIG PARAMETERS (SI mm)
# ==============================================================================
BOARD_THICKNESS_MM = ${Math.max(6, p.boardThicknessMm).toFixed(2)}
INNER_PIVOT_SPAN_MM = ${Math.max(120, p.innerPivotSpanMm).toFixed(2)}
ARM_REACH_MM = ${Math.max(160, p.armReachMm).toFixed(2)}
BALL_JOINT_OFFSET_X_MM = ${p.ballJointOffsetXMm.toFixed(2)}
BOARD_MARGIN_MM = 55.0
PIVOT_PIN_BORE_MM = ${Math.max(8, p.pivotBoltDiaMm).toFixed(2)} + H7_BORE_OFFSET_MM
OUTER_PIN_BORE_MM = ${Math.max(10, p.outerPinDiaMm).toFixed(2)} + H7_BORE_OFFSET_MM
BOARD_WIDTH_MM = INNER_PIVOT_SPAN_MM + 2.0 * BOARD_MARGIN_MM
BOARD_HEIGHT_MM = ARM_REACH_MM + 2.0 * BOARD_MARGIN_MM


def build_wishbone_jig() -> cq.Workplane:
    board = (
        cq.Workplane("XY")
        .box(BOARD_WIDTH_MM, BOARD_HEIGHT_MM, BOARD_THICKNESS_MM, centered=(True, False, False))
        .edges("|Z")
        .fillet(8.0)
    )
    inner_pts = [
        (-INNER_PIVOT_SPAN_MM / 2.0, BOARD_MARGIN_MM),
        (INNER_PIVOT_SPAN_MM / 2.0, BOARD_MARGIN_MM),
    ]
    outer_pt = [(BALL_JOINT_OFFSET_X_MM, BOARD_MARGIN_MM + ARM_REACH_MM)]
    board = board.faces(">Z").workplane().pushPoints(inner_pts).hole(PIVOT_PIN_BORE_MM)
    board = board.faces(">Z").workplane().pushPoints(outer_pt).hole(OUTER_PIN_BORE_MM)
    return board


result = build_wishbone_jig()
if __name__ == "__main__":
    cq.exporters.export(result, "${slugify(title)}.step")
`;
  return {
    filename: `${slugify(title)}-cadquery.py`,
    language: 'cadquery-python',
    partTitle: title,
    content,
  };
}

export function generateWishboneJigOpenScadScript(
  p: WishboneJigCadParams,
  tol: HardwareCadTolerances = DEFAULT_HARDWARE_CAD_TOLERANCES
): CadScriptArtifact {
  const title = `Wishbone Jig Plate (${p.jigName})`;
  const mat = p.materialGrade || 'EN 10025-2 S275JR';
  const content = `${scadHeader(title, mat, tol)}
BOARD_THICKNESS_MM = ${Math.max(6, p.boardThicknessMm).toFixed(2)};
INNER_PIVOT_SPAN_MM = ${Math.max(120, p.innerPivotSpanMm).toFixed(2)};
ARM_REACH_MM = ${Math.max(160, p.armReachMm).toFixed(2)};
BALL_JOINT_OFFSET_X_MM = ${p.ballJointOffsetXMm.toFixed(2)};
BOARD_MARGIN_MM = 55.0;
PIVOT_PIN_BORE_MM = ${Math.max(8, p.pivotBoltDiaMm).toFixed(2)} + H7_BORE_OFFSET_MM;
OUTER_PIN_BORE_MM = ${Math.max(10, p.outerPinDiaMm).toFixed(2)} + H7_BORE_OFFSET_MM;
BOARD_WIDTH_MM = INNER_PIVOT_SPAN_MM + 2 * BOARD_MARGIN_MM;
BOARD_HEIGHT_MM = ARM_REACH_MM + 2 * BOARD_MARGIN_MM;

module wishbone_jig_board() {
  difference() {
    translate([-BOARD_WIDTH_MM / 2, 0, 0])
      cube([BOARD_WIDTH_MM, BOARD_HEIGHT_MM, BOARD_THICKNESS_MM]);
    for (sx = [-1, 1]) {
      translate([sx * INNER_PIVOT_SPAN_MM / 2, BOARD_MARGIN_MM, -1])
        cylinder(h = BOARD_THICKNESS_MM + 2, d = PIVOT_PIN_BORE_MM);
    }
    translate([BALL_JOINT_OFFSET_X_MM, BOARD_MARGIN_MM + ARM_REACH_MM, -1])
      cylinder(h = BOARD_THICKNESS_MM + 2, d = OUTER_PIN_BORE_MM);
  }
}

wishbone_jig_board();
`;
  return {
    filename: `${slugify(title)}-openscad.scad`,
    language: 'openscad',
    partTitle: title,
    content,
  };
}

// ============================================================================
// 6. EXHAUST HEADER FLANGE
// ============================================================================
export interface HeaderFlangeCadParams {
  engineLabel: string;
  materialGrade: string;
  portCount: number;
  portPitchMm: number;
  primaryTubeOdMm: number;
  flangeThicknessMm: number;
  flangeHeightMm: number;
  studOffsetXMm: number;
  studOffsetYMm: number;
  studHoleDiaMm: number;
}

export function generateHeaderFlangeCadQueryScript(
  p: HeaderFlangeCadParams,
  tol: HardwareCadTolerances = DEFAULT_HARDWARE_CAD_TOLERANCES
): CadScriptArtifact {
  const title = `Exhaust Header Flange (${p.engineLabel})`;
  const mat = p.materialGrade || 'EN 1.4301 (304SS)';
  const content = `${cqHeader(title, mat, tol)}
# ==============================================================================
# NAMED EXHAUST HEADER FLANGE PARAMETERS (SI mm)
# ==============================================================================
PORT_COUNT = ${Math.max(2, Math.round(p.portCount))}
PORT_PITCH_MM = ${Math.max(60, p.portPitchMm).toFixed(2)}
PRIMARY_TUBE_OD_MM = ${Math.max(28, p.primaryTubeOdMm).toFixed(2)}
TUBE_SLIP_CLEARANCE_MM = 0.25          # Weld-prep slip fit
PORT_BORE_DIA_MM = PRIMARY_TUBE_OD_MM + TUBE_SLIP_CLEARANCE_MM
FLANGE_THICKNESS_MM = ${Math.max(8, p.flangeThicknessMm).toFixed(2)}
FLANGE_HEIGHT_MM = ${Math.max(58, p.flangeHeightMm).toFixed(2)}
END_MARGIN_MM = 32.0
STUD_OFFSET_X_MM = ${Math.max(24, p.studOffsetXMm).toFixed(2)}
STUD_OFFSET_Y_MM = ${Math.max(16, p.studOffsetYMm).toFixed(2)}
STUD_HOLE_DIA_MM = ${Math.max(8.5, p.studHoleDiaMm).toFixed(2)}
THERMAL_RELIEF_SLOT_W_MM = 3.0
FLANGE_LENGTH_MM = (PORT_COUNT - 1) * PORT_PITCH_MM + 2.0 * END_MARGIN_MM


def build_header_flange() -> cq.Workplane:
    flange = (
        cq.Workplane("XY")
        .box(FLANGE_LENGTH_MM, FLANGE_HEIGHT_MM, FLANGE_THICKNESS_MM, centered=(True, True, False))
        .edges("|Z")
        .fillet(6.0)
    )
    x0 = -((PORT_COUNT - 1) * PORT_PITCH_MM) / 2.0
    port_pts = [(x0 + i * PORT_PITCH_MM, 0.0) for i in range(PORT_COUNT)]
    flange = flange.faces(">Z").workplane().pushPoints(port_pts).hole(PORT_BORE_DIA_MM)

    stud_pts = []
    for px, _ in port_pts:
        stud_pts.append((px - STUD_OFFSET_X_MM, STUD_OFFSET_Y_MM))
        stud_pts.append((px + STUD_OFFSET_X_MM, -STUD_OFFSET_Y_MM))
    flange = flange.faces(">Z").workplane().pushPoints(stud_pts).hole(STUD_HOLE_DIA_MM)
    return flange


result = build_header_flange()
if __name__ == "__main__":
    cq.exporters.export(result, "${slugify(title)}.step")
`;
  return {
    filename: `${slugify(title)}-cadquery.py`,
    language: 'cadquery-python',
    partTitle: title,
    content,
  };
}

export function generateHeaderFlangeOpenScadScript(
  p: HeaderFlangeCadParams,
  tol: HardwareCadTolerances = DEFAULT_HARDWARE_CAD_TOLERANCES
): CadScriptArtifact {
  const title = `Exhaust Header Flange (${p.engineLabel})`;
  const mat = p.materialGrade || 'EN 1.4301 (304SS)';
  const content = `${scadHeader(title, mat, tol)}
PORT_COUNT = ${Math.max(2, Math.round(p.portCount))};
PORT_PITCH_MM = ${Math.max(60, p.portPitchMm).toFixed(2)};
PRIMARY_TUBE_OD_MM = ${Math.max(28, p.primaryTubeOdMm).toFixed(2)};
TUBE_SLIP_CLEARANCE_MM = 0.25;
PORT_BORE_DIA_MM = PRIMARY_TUBE_OD_MM + TUBE_SLIP_CLEARANCE_MM;
FLANGE_THICKNESS_MM = ${Math.max(8, p.flangeThicknessMm).toFixed(2)};
FLANGE_HEIGHT_MM = ${Math.max(58, p.flangeHeightMm).toFixed(2)};
END_MARGIN_MM = 32.0;
STUD_OFFSET_X_MM = ${Math.max(24, p.studOffsetXMm).toFixed(2)};
STUD_OFFSET_Y_MM = ${Math.max(16, p.studOffsetYMm).toFixed(2)};
STUD_HOLE_DIA_MM = ${Math.max(8.5, p.studHoleDiaMm).toFixed(2)};
FLANGE_LENGTH_MM = (PORT_COUNT - 1) * PORT_PITCH_MM + 2 * END_MARGIN_MM;

module header_flange() {
  x0 = -((PORT_COUNT - 1) * PORT_PITCH_MM) / 2;
  difference() {
    linear_extrude(height = FLANGE_THICKNESS_MM)
      offset(r = 6) offset(delta = -6)
        square([FLANGE_LENGTH_MM, FLANGE_HEIGHT_MM], center = true);
    for (i = [0 : PORT_COUNT - 1]) {
      px = x0 + i * PORT_PITCH_MM;
      translate([px, 0, -1]) cylinder(h = FLANGE_THICKNESS_MM + 2, d = PORT_BORE_DIA_MM);
      translate([px - STUD_OFFSET_X_MM,  STUD_OFFSET_Y_MM, -1]) cylinder(h = FLANGE_THICKNESS_MM + 2, d = STUD_HOLE_DIA_MM);
      translate([px + STUD_OFFSET_X_MM, -STUD_OFFSET_Y_MM, -1]) cylinder(h = FLANGE_THICKNESS_MM + 2, d = STUD_HOLE_DIA_MM);
    }
  }
}

header_flange();
`;
  return {
    filename: `${slugify(title)}-openscad.scad`,
    language: 'openscad',
    partTitle: title,
    content,
  };
}
