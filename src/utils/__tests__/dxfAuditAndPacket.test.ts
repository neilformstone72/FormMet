import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildCageGeometryFromTemplate,
  createDefaultFiaPrimarySpec,
  createDefaultRs200Dimensions,
  createDefaultRs200SquareSpec,
} from '../cageTemplates';
import { calculateCageAssembly } from '../cageAssemblyMath';
import { calculateVehicleClearance } from '../vehicleWireframes';
import { buildShowroomScene } from '../solidShowroomBuilder';
import {
  auditDxfContent,
  buildCageCutListCsv,
  buildCageOrthographicDxf,
  buildUnifiedStudioPacketZip,
} from '../dxfAuditAndPacket';

function buildTestRs200Fixture(unit: 'mm' | 'in' = 'mm') {
  const dims = createDefaultRs200Dimensions(unit);
  const primary = createDefaultFiaPrimarySpec(unit);
  const secondary = createDefaultRs200SquareSpec(unit);
  const built = buildCageGeometryFromTemplate(
    'rs200-spaceframe',
    dims,
    primary,
    secondary,
    unit,
    unit === 'in' ? 5.31 : 135,
    unit === 'in' ? 2.56 : 65
  );
  const cageInput = {
    templateId: 'rs200-spaceframe' as const,
    projectName: built.projectName,
    ruleStandard: built.ruleStandard,
    primarySpec: primary,
    secondarySpec: secondary,
    stockStickLength: unit === 'in' ? 240 : 6000,
    sawKerf: unit === 'in' ? 0.095 : 2.4,
    weldGap: unit === 'in' ? 0.04 : 1.0,
    dimensions: dims,
    nodes: built.nodes,
    members: built.members,
  };
  const cageResult = calculateCageAssembly(cageInput, unit);
  const clearanceReport = calculateVehicleClearance(
    'rs200-groupb',
    dims,
    cageResult.members,
    unit === 'in' ? 25.4 : 1.0,
    unit
  );
  return { dims, built, cageInput, cageResult, clearanceReport };
}

describe('DXF audit, unified build packet & showroom inspection tools', () => {
  it('generates an audited 3-view orthographic DXF with standard CAM layers and valid bounds (mm & in)', () => {
    for (const unit of ['mm', 'in'] as const) {
      const { cageInput, cageResult } = buildTestRs200Fixture(unit);
      const dxf = buildCageOrthographicDxf(
        cageResult,
        unit,
        cageInput.projectName,
        'Ford RS200 Evolution'
      );
      const audit = auditDxfContent(dxf, unit);

      expect(audit.passed).toBe(true);
      expect(audit.hasEof).toBe(true);
      expect(audit.balancedSections).toBe(true);
      expect(audit.unitMatch).toBe(true);
      expect(audit.zeroLengthLines).toBe(0);
      expect(audit.missingStandardLayers).toEqual([]);
      expect(audit.entityCount).toBeGreaterThan(cageResult.members.length);
      expect(audit.bounds).not.toBeNull();
      expect(audit.bounds!.width).toBeGreaterThan(0);
      expect(audit.bounds!.height).toBeGreaterThan(0);
    }
  });

  it('flags broken DXF files with missing EOF, unbalanced sections, zero-length lines, and unit mismatches', () => {
    const brokenDxf = [
      '0', 'SECTION', '2', 'HEADER',
      '9', '$INSUNITS', '70', '1',
      '0', 'ENDSEC',
      '0', 'SECTION', '2', 'ENTITIES',
      '0', 'LINE', '8', '0',
      '10', '100.0', '20', '200.0', '30', '0.0',
      '11', '100.0', '21', '200.0', '31', '0.0',
      '0', 'LINE', '8', '0',
      '10', '150.0', '20', '250.0', '30', '0.0',
      '11', '300.0', '21', '400.0', '31', '0.0',
    ].join('\n');

    const audit = auditDxfContent(brokenDxf, 'mm');
    expect(audit.passed).toBe(false);
    expect(audit.hasEof).toBe(false);
    expect(audit.balancedSections).toBe(false);
    expect(audit.unitMatch).toBe(false);
    expect(audit.zeroLengthLines).toBe(1);
    expect(audit.missingStandardLayers.length).toBeGreaterThan(0);
    // Bounds should not be skewed down to y=0 from premature code-10 parsing
    expect(audit.bounds?.minX).toBeCloseTo(100, 3);
    expect(audit.bounds?.minY).toBeCloseTo(200, 3);
  });

  it('builds a valid PKZIP unified build packet and CSV cut-list with exact member count', () => {
    const { cageInput, cageResult, clearanceReport } = buildTestRs200Fixture('mm');
    const csv = buildCageCutListCsv(cageResult, 'mm');
    const csvLines = csv.split('\n');
    expect(csvLines.length).toBe(cageResult.members.length + 1);
    expect(csvLines[0]).toContain('StartCopeDeg');

    const packet = buildUnifiedStudioPacketZip({
      cageInput,
      cageResult,
      unit: 'mm',
      vehicleModel: 'rs200-groupb',
      vehicleName: 'Ford RS200 Evolution',
      clearanceReport,
    });

    expect(packet.fileCount).toBe(5);
    expect(packet.audit.passed).toBe(true);
    expect(packet.filename.endsWith('.zip')).toBe(true);
    // Verify PKZIP local file header signature (PK\x03\x04)
    expect(packet.zipBytes[0]).toBe(0x50);
    expect(packet.zipBytes[1]).toBe(0x4b);
    expect(packet.zipBytes[2]).toBe(0x03);
    expect(packet.zipBytes[3]).toBe(0x04);
    expect(packet.zipBytes.length).toBeGreaterThan(1000);
  });

  it('exposes clickable tube meshes, live explode offsets, and clipping plane control on showroom scenes', () => {
    const { dims, built, cageResult } = buildTestRs200Fixture('mm');
    const showroom = buildShowroomScene({
      vehicleModel: 'rs200-groupb',
      dims,
      unit: 'mm',
      templateId: 'rs200-spaceframe',
      cageResult,
      cageNodes: built.nodes,
      bodyMode: 'solid',
      livery: 'rally-livery',
      cageFinish: 'chromoly',
      highlightClearance: true,
      clearanceStatusByCode: { [cageResult.members[0].spec.code]: 'tight' },
      selectedMemberId: cageResult.members[1].spec.id,
    });

    expect(showroom.memberEntries.length).toBe(cageResult.members.length);
    expect(showroom.clickableMeshes.length).toBeGreaterThanOrEqual(cageResult.members.length);

    // Verify explode offsets tube groups radially away from origin
    showroom.applyExplode(0);
    const originOffsets = showroom.memberEntries.map((e) => e.group.position.length());
    expect(originOffsets.every((d) => d < 1e-6)).toBe(true);

    showroom.applyExplode(50);
    const explodedOffsets = showroom.memberEntries.map((e) => e.group.position.length());
    expect(explodedOffsets.some((d) => d > 10)).toBe(true);

    showroom.applyExplode(0);
    expect(showroom.memberEntries.every((e) => e.group.position.length() < 1e-6)).toBe(true);

    // Verify clipping plane assignment and clearing without error
    const plane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
    showroom.setClippingPlane(plane);
    let clippedMeshCount = 0;
    showroom.root.traverse((obj) => {
      if (obj.userData.isGroundShadow) return;
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.material && !Array.isArray(mesh.material)) {
        if (mesh.material.clippingPlanes && mesh.material.clippingPlanes.length === 1) {
          clippedMeshCount++;
        }
      }
    });
    expect(clippedMeshCount).toBeGreaterThan(0);

    showroom.setClippingPlane(null);
    let remainingClipped = 0;
    showroom.root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.material && !Array.isArray(mesh.material)) {
        if (mesh.material.clippingPlanes && mesh.material.clippingPlanes.length > 0) {
          remainingClipped++;
        }
      }
    });
    expect(remainingClipped).toBe(0);

    showroom.dispose();
  });
});
