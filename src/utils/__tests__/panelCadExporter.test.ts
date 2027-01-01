import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildCageGeometryFromTemplate,
  createDefaultEscortDimensions,
  createDefaultFiaPrimarySpec,
  createDefaultFiaSecondarySpec,
} from '../cageTemplates';
import { calculateCageAssembly } from '../cageAssemblyMath';
import { buildShowroomScene } from '../solidShowroomBuilder';
import { exportPanelsToCad, listExportablePanels } from '../panelCadExporter';

function makeEscortScene(showStdTunnel = true) {
  const dims = createDefaultEscortDimensions('mm');
  const primary = createDefaultFiaPrimarySpec('mm');
  const secondary = createDefaultFiaSecondarySpec('mm');
  const built = buildCageGeometryFromTemplate('escort-gr4', dims, primary, secondary, 'mm');
  const cageResult = calculateCageAssembly(
    {
      templateId: 'escort-gr4',
      projectName: built.projectName,
      ruleStandard: built.ruleStandard,
      primarySpec: primary,
      secondarySpec: secondary,
      stockStickLength: 6000,
      sawKerf: 2.4,
      weldGap: 1.0,
      dimensions: dims,
      nodes: built.nodes,
      members: built.members,
    },
    'mm'
  );
  return buildShowroomScene({
    vehicleModel: 'escort-mk2',
    dims,
    unit: 'mm',
    templateId: 'escort-gr4',
    cageResult,
    cageNodes: built.nodes,
    bodyMode: 'solid',
    livery: 'signal-yellow',
    cageFinish: 'chromoly',
    showHardware: true,
    showStdTunnel,
    isSoftwareGl: true,
  });
}

describe('panelCadExporter (1:1 3D Panel CAD Export)', () => {
  it('lists categorized floor, tunnel, boot, body, cage, and hardware panels with exact mm sizes', () => {
    const scene = makeEscortScene(true);
    try {
      const panels = listExportablePanels(scene.root);
      expect(panels.length).toBeGreaterThan(20);
      expect(panels.some((p) => p.name === 'contact-shadow')).toBe(false);

      const floorL = panels.find((p) => p.name === 'escort-cabin-floor-pan-left');
      expect(floorL).toBeDefined();
      expect(floorL!.category).toBe('floor');
      expect(floorL!.sizeMm.x).toBeCloseTo(1620, 0);
      expect(floorL!.sizeMm.y).toBeCloseTo(455, 0);
      expect(floorL!.sizeMm.z).toBeCloseTo(14, 0);

      const stdTunnel = panels.find((p) => p.name === 'escort-mk2-std-tunnel');
      expect(stdTunnel).toBeDefined();
      expect(stdTunnel!.category).toBe('floor');

      const bootFloor = panels.find((p) => p.name === 'escort-raised-boot-floor');
      expect(bootFloor).toBeDefined();
      expect(bootFloor!.category).toBe('floor');
    } finally {
      scene.dispose();
    }
  });

  it('exports valid binary STL in exact 1:1 Z-up mm vehicle datum coordinates', async () => {
    const scene = makeEscortScene(true);
    try {
      const panels = listExportablePanels(scene.root);
      const floorL = panels.find((p) => p.name === 'escort-cabin-floor-pan-left')!;
      const res = await exportPanelsToCad({
        root: scene.root,
        selectedUuids: [floorL.meshUuid],
        format: 'stl',
        units: 'mm',
        axes: 'z-up',
        origin: 'datum',
        rideHeightMm: scene.rideHeightMm,
      });

      const buf = await res.blob.arrayBuffer();
      const view = new DataView(buf);
      const triCount = view.getUint32(80, true);
      expect(triCount).toBe(floorL.triangleCount);
      expect(buf.byteLength).toBe(84 + triCount * 50);

      let minX = Infinity, maxX = -Infinity;
      let minY = Infinity, maxY = -Infinity;
      let minZ = Infinity, maxZ = -Infinity;
      for (let t = 0; t < triCount; t++) {
        const base = 84 + t * 50 + 12; // skip normal
        for (let v = 0; v < 3; v++) {
          const x = view.getFloat32(base + v * 12, true);
          const y = view.getFloat32(base + v * 12 + 4, true);
          const z = view.getFloat32(base + v * 12 + 8, true);
          minX = Math.min(minX, x); maxX = Math.max(maxX, x);
          minY = Math.min(minY, y); maxY = Math.max(maxY, y);
          minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
        }
      }
      expect(minX).toBeCloseTo(-620, 1);
      expect(maxX).toBeCloseTo(1000, 1);
      expect(minY).toBeCloseTo(215, 1);
      expect(maxY).toBeCloseTo(670, 1);
      expect(minZ).toBeCloseTo(29, 1);
      expect(maxZ).toBeCloseTo(43, 1);
    } finally {
      scene.dispose();
    }
  });

  it('exports grouped Wavefront OBJ and scaled inch 3D DXF (3DFACE) centered at origin', async () => {
    const scene = makeEscortScene(true);
    try {
      const panels = listExportablePanels(scene.root);
      const selected = panels.filter(
        (p) => p.name === 'escort-cabin-floor-pan-left' || p.name === 'escort-mk2-rear-seat-support'
      );
      expect(selected.length).toBe(2);

      const objRes = await exportPanelsToCad({
        root: scene.root,
        selectedUuids: selected.map((p) => p.meshUuid),
        format: 'obj',
        units: 'mm',
        axes: 'z-up',
        origin: 'centered',
        rideHeightMm: scene.rideHeightMm,
      });
      const objText = await objRes.blob.text();
      expect(objText).toContain('o escort-cabin-floor-pan-left');
      expect(objText).toContain('o escort-mk2-rear-seat-support');
      expect(objText).toContain('# Up axis: +Z (CAD)');
      expect(objRes.triangleCount).toBe(
        selected[0].triangleCount + selected[1].triangleCount
      );

      const dxfRes = await exportPanelsToCad({
        root: scene.root,
        selectedUuids: [selected[0].meshUuid],
        format: 'dxf',
        units: 'in',
        axes: 'z-up',
        origin: 'centered',
        rideHeightMm: scene.rideHeightMm,
      });
      const dxfText = await dxfRes.blob.text();
      expect(dxfText).toContain('$INSUNITS\n70\n1\n');
      expect(dxfText).toContain('3DFACE');
      expect(dxfText.trim().endsWith('EOF')).toBe(true);
      // 1620 mm / 25.4 ≈ 63.78 in
      expect(dxfRes.sizeUnits.x).toBeCloseTo(1620 / 25.4, 1);
    } finally {
      scene.dispose();
    }
  });
});
