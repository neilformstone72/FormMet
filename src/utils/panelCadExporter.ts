import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

export type PanelCadFormat = 'stl' | 'obj' | 'dxf' | 'glb';
export type PanelCadUnits = 'mm' | 'in';
export type PanelCadAxes = 'z-up' | 'y-up';
export type PanelCadOrigin = 'datum' | 'centered';
export type PanelCadCategory = 'floor' | 'body' | 'internal' | 'cage' | 'hardware';

export interface ExportablePanelEntry {
  id: string;
  meshUuid: string;
  name: string;
  label: string;
  category: PanelCadCategory;
  triangleCount: number;
  vertexCount: number;
  /** Exact bounding size in millimetres in CAD Z-up frame (L = X, W = Y, H = Z). */
  sizeMm: { x: number; y: number; z: number };
}

export interface PanelCadExportOptions {
  root: THREE.Object3D;
  selectedUuids: string[];
  format: PanelCadFormat;
  units: PanelCadUnits;
  axes: PanelCadAxes;
  origin: PanelCadOrigin;
  rideHeightMm?: number;
  fileStem?: string;
}

export interface PanelCadExportResult {
  blob: Blob;
  filename: string;
  format: PanelCadFormat;
  panelCount: number;
  triangleCount: number;
  sizeUnits: { x: number; y: number; z: number };
  units: PanelCadUnits;
}

const MM_PER_IN = 25.4;

function isSkippedHelper(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (
      cur.userData?.isGroundShadow ||
      cur.name === 'contact-shadow' ||
      cur.name === 'solid-showroom-floor'
    ) {
      return true;
    }
    cur = cur.parent;
  }
  return false;
}

function getAncestorChainNames(obj: THREE.Object3D): string[] {
  const names: string[] = [];
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.name) names.push(cur.name.toLowerCase());
    cur = cur.parent;
  }
  return names;
}

function classifyPanel(obj: THREE.Object3D): PanelCadCategory {
  const chain = getAncestorChainNames(obj);
  const full = chain.join(' ');
  if (full.includes('solid-showroom-cage') || full.includes('cage-tube-')) {
    return 'cage';
  }
  if (
    full.includes('solid-showroom-escort-hardware') ||
    full.includes('wheel-') ||
    full.includes('axle') ||
    full.includes('engine') ||
    full.includes('gearbox') ||
    full.includes('exhaust') ||
    full.includes('pedal') ||
    full.includes('brake') ||
    full.includes('seat-shell')
  ) {
    return 'hardware';
  }
  if (
    full.includes('floor-pan') ||
    full.includes('boot-floor') ||
    full.includes('std-tunnel') ||
    full.includes('rear-seat-support') ||
    full.includes('rear-seat-crossmember') ||
    full.includes('front-seat-crossmember') ||
    full.includes('kick-panel') ||
    full.includes('underbody')
  ) {
    return 'floor';
  }
  if (
    full.includes('vehicle-internal-steel') ||
    full.includes('bulkhead') ||
    full.includes('firewall') ||
    full.includes('inner-front-panel') ||
    full.includes('inner-wing') ||
    full.includes('underwing-strut-support') ||
    full.includes('splash-shield') ||
    full.includes('a-post-jamb') ||
    full.includes('sill-assembly') ||
    full.includes('cutaway-') ||
    full.includes('chassis-datum') ||
    full.includes('strut-tower') ||
    full.includes('chassis-rail') ||
    full.includes('chassis-leg') ||
    full.includes('heater-bowl') ||
    full.includes('wing-mounting-rail') ||
    full.includes('wheel-tub') ||
    full.includes('turret-box') ||
    full.includes('rear-back-panel') ||
    full.includes('inner-rear-quarter') ||
    full.includes('roof-braces') ||
    full.includes('boot-hinge-support') ||
    full.includes('rear-corner-brackets') ||
    full.includes('hd-strut-reinforcement') ||
    full.includes('bulkhead-chassis-gusset') ||
    full.includes('works-strut-brace') ||
    full.includes('radiator-mount-reinforcement') ||
    full.includes('radiator-saddle-rubber') ||
    full.includes('arb-chassis-reinforcement') ||
    full.includes('front-chassis-skid') ||
    full.includes('roof-cant-l-strip') ||
    full.includes('cpillar-vent-blanks') ||
    full.includes('apillar-base-reinforcement') ||
    full.includes('navigator-footrest') ||
    full.includes('rollcage-floor-plates') ||
    full.includes('rollcage-tie-plates') ||
    full.includes('sill-jacking-plates') ||
    full.includes('floor-rail-weld-gussets') ||
    full.includes('fourlink-cockpit-boxes') ||
    full.includes('rear-cage-turret-brackets') ||
    full.includes('slipper-spring-hanger') ||
    full.includes('panhard-body-tower') ||
    full.includes('rear-hanger-line-shields') ||
    full.includes('rear-valance-skid')
  ) {
    return 'internal';
  }
  return 'body';
}

function humanizePanelName(raw: string): string {
  return raw
    .replace(/^escort-mk2-|^escort-mk1-|^escort-|^rs200-/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function countGeometryTriangles(geo: THREE.BufferGeometry): { tris: number; verts: number } {
  const pos = geo.getAttribute('position');
  if (!pos) return { tris: 0, verts: 0 };
  const idx = geo.getIndex();
  const tris = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
  return { tris, verts: pos.count };
}

/**
 * Pure proper rotation (+90° about +X, det = +1) mapping Three.js Y-up (+X fwd, +Y up, -Z left)
 * to standard engineering/CAD Z-up (+X fwd, +Y left, +Z up) without mirroring triangle winding.
 */
function transformPoint(
  x: number,
  y: number,
  z: number,
  axes: PanelCadAxes
): [number, number, number] {
  if (axes === 'z-up') {
    return [x, -z, y];
  }
  return [x, y, z];
}

function sanitizeLayerOrGroupName(name: string): string {
  return (name || 'panel')
    .replace(/[^A-Za-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60) || 'panel';
}

/**
 * Discovers every real triangle mesh in the active showroom scene and returns
 * exact millimetre bounding dimensions and category metadata.
 */
export function listExportablePanels(root: THREE.Object3D): ExportablePanelEntry[] {
  root.updateMatrixWorld(true);
  const out: ExportablePanelEntry[] = [];
  const nameCounts = new Map<string, number>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible || isSkippedHelper(mesh)) return;
    if (!mesh.geometry) return;
    const { tris, verts } = countGeometryTriangles(mesh.geometry);
    if (tris <= 0 || verts <= 0) return;

    const rawName = mesh.name || mesh.parent?.name || 'unnamed-panel';
    const seen = (nameCounts.get(rawName) ?? 0) + 1;
    nameCounts.set(rawName, seen);
    const uniqueName = seen === 1 ? rawName : `${rawName}-${seen}`;

    const box = new THREE.Box3().setFromObject(mesh);
    const sz = new THREE.Vector3();
    box.getSize(sz);

    out.push({
      id: uniqueName,
      meshUuid: mesh.uuid,
      name: uniqueName,
      label: seen === 1 ? humanizePanelName(rawName) : `${humanizePanelName(rawName)} #${seen}`,
      category: classifyPanel(mesh),
      triangleCount: tris,
      vertexCount: verts,
      sizeMm: {
        x: Math.round(sz.x * 10) / 10,
        y: Math.round(sz.z * 10) / 10, // scene Z -> CAD Y width
        z: Math.round(sz.y * 10) / 10, // scene Y -> CAD Z height
      },
    });
  });

  const order: Record<PanelCadCategory, number> = {
    floor: 0,
    body: 1,
    internal: 2,
    cage: 3,
    hardware: 4,
  };
  out.sort((a, b) => {
    const co = order[a.category] - order[b.category];
    if (co !== 0) return co;
    return a.label.localeCompare(b.label);
  });
  return out;
}

interface BakedPanelMesh {
  name: string;
  mesh: THREE.Mesh;
  /** Triangles in exact transformed & scaled output units, outward CCW winding preserved. */
  positions: Float32Array;
  triangleCount: number;
  material: THREE.Material | THREE.Material[];
}

function collectAndBakeSelected(options: PanelCadExportOptions): {
  baked: BakedPanelMesh[];
  totalTris: number;
  sizeUnits: { x: number; y: number; z: number };
} {
  const { root, selectedUuids, units, axes, origin, rideHeightMm = 0 } = options;
  root.updateMatrixWorld(true);
  const wanted = new Set(selectedUuids);
  const scale = units === 'in' ? 1 / MM_PER_IN : 1;

  const rawMeshes: Array<{ name: string; mesh: THREE.Mesh; geo: THREE.BufferGeometry }> = [];
  const nameCounts = new Map<string, number>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !wanted.has(mesh.uuid) || !mesh.geometry) return;
    const rawName = sanitizeLayerOrGroupName(mesh.name || mesh.parent?.name || 'panel');
    const seen = (nameCounts.get(rawName) ?? 0) + 1;
    nameCounts.set(rawName, seen);
    const name = seen === 1 ? rawName : `${rawName}_${seen}`;

    const baseGeo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    // Apply exact world transform into scene millimetres
    baseGeo.applyMatrix4(mesh.matrixWorld);

    // Strip showroom ride-height offset so chassis datum z = 0 sits at the real sill/floor datum
    if (origin === 'datum' && rideHeightMm !== 0) {
      baseGeo.translate(0, -rideHeightMm, 0);
    }

    // Handle any negative-determinant mirrored transform cleanly so winding stays outward
    if (mesh.matrixWorld.determinant() < 0) {
      const pAttr = baseGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pAttr.count; i += 3) {
        const bx = pAttr.getX(i + 1);
        const by = pAttr.getY(i + 1);
        const bz = pAttr.getZ(i + 1);
        pAttr.setXYZ(i + 1, pAttr.getX(i + 2), pAttr.getY(i + 2), pAttr.getZ(i + 2));
        pAttr.setXYZ(i + 2, bx, by, bz);
      }
      pAttr.needsUpdate = true;
    }

    rawMeshes.push({ name, mesh, geo: baseGeo });
  });

  if (rawMeshes.length === 0) {
    throw new Error('Select at least one panel mesh to export.');
  }

  // Transform coordinates into target axes + units, tracking global bounding box
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  const transformed: Array<{
    name: string;
    mesh: THREE.Mesh;
    positions: Float32Array;
    geo: THREE.BufferGeometry;
  }> = rawMeshes.map(({ name, mesh, geo }) => {
    const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
    const out = new Float32Array(posAttr.count * 3);
    for (let i = 0; i < posAttr.count; i++) {
      const [tx, ty, tz] = transformPoint(
        posAttr.getX(i),
        posAttr.getY(i),
        posAttr.getZ(i),
        axes
      );
      const sx = tx * scale;
      const sy = ty * scale;
      const sz = tz * scale;
      out[i * 3] = sx;
      out[i * 3 + 1] = sy;
      out[i * 3 + 2] = sz;
      if (sx < minX) minX = sx;
      if (sy < minY) minY = sy;
      if (sz < minZ) minZ = sz;
      if (sx > maxX) maxX = sx;
      if (sy > maxY) maxY = sy;
      if (sz > maxZ) maxZ = sz;
    }
    return { name, mesh, positions: out, geo };
  });

  // Optionally center at origin (floor resting on min vertical axis = 0)
  const offX = origin === 'centered' ? (minX + maxX) * 0.5 : 0;
  const offY = origin === 'centered' ? (axes === 'z-up' ? (minY + maxY) * 0.5 : minY) : 0;
  const offZ = origin === 'centered' ? (axes === 'z-up' ? minZ : (minZ + maxZ) * 0.5) : 0;

  let totalTris = 0;
  const baked: BakedPanelMesh[] = transformed.map(({ name, mesh, positions, geo }) => {
    if (offX !== 0 || offY !== 0 || offZ !== 0) {
      for (let i = 0; i < positions.length; i += 3) {
        positions[i] -= offX;
        positions[i + 1] -= offY;
        positions[i + 2] -= offZ;
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    const triangleCount = Math.floor(positions.length / 9);
    totalTris += triangleCount;
    return {
      name,
      mesh: new THREE.Mesh(geo, mesh.material),
      positions,
      triangleCount,
      material: mesh.material,
    };
  });

  // Assign names to baked meshes for GLB export
  for (const b of baked) {
    b.mesh.name = b.name;
  }

  return {
    baked,
    totalTris,
    sizeUnits: {
      x: Math.round((maxX - minX) * 100) / 100,
      y: Math.round((maxY - minY) * 100) / 100,
      z: Math.round((maxZ - minZ) * 100) / 100,
    },
  };
}

function buildBinaryStl(baked: BakedPanelMesh[], headerText: string): ArrayBuffer {
  let totalTris = 0;
  for (const b of baked) totalTris += b.triangleCount;

  const byteLen = 84 + totalTris * 50;
  const buf = new ArrayBuffer(byteLen);
  const view = new DataView(buf);

  // 80-byte ASCII header
  const cleanHeader = headerText.slice(0, 80);
  for (let i = 0; i < cleanHeader.length; i++) {
    view.setUint8(i, cleanHeader.charCodeAt(i) & 0x7f);
  }
  view.setUint32(80, totalTris, true);

  let offset = 84;
  for (const b of baked) {
    const p = b.positions;
    const triLimit = b.triangleCount * 9;
    for (let i = 0; i < triLimit; i += 9) {
      const ax = p[i];
      const ay = p[i + 1];
      const az = p[i + 2];
      const bx = p[i + 3];
      const by = p[i + 4];
      const bz = p[i + 5];
      const cx = p[i + 6];
      const cy = p[i + 7];
      const cz = p[i + 8];

      const ux = bx - ax;
      const uy = by - ay;
      const uz = bz - az;
      const vx = cx - ax;
      const vy = cy - ay;
      const vz = cz - az;
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-12) {
        nx /= len;
        ny /= len;
        nz /= len;
      }

      view.setFloat32(offset, nx, true);
      view.setFloat32(offset + 4, ny, true);
      view.setFloat32(offset + 8, nz, true);
      view.setFloat32(offset + 12, ax, true);
      view.setFloat32(offset + 16, ay, true);
      view.setFloat32(offset + 20, az, true);
      view.setFloat32(offset + 24, bx, true);
      view.setFloat32(offset + 28, by, true);
      view.setFloat32(offset + 32, bz, true);
      view.setFloat32(offset + 36, cx, true);
      view.setFloat32(offset + 40, cy, true);
      view.setFloat32(offset + 44, cz, true);
      view.setUint16(offset + 48, 0, true);
      offset += 50;
    }
  }
  return buf;
}

function buildWavefrontObj(
  baked: BakedPanelMesh[],
  units: PanelCadUnits,
  axes: PanelCadAxes
): string {
  const lines: string[] = [
    '# 3D Panel CAD Mesh Export',
    `# Units: ${units} (1:1 scale)`,
    `# Up axis: ${axes === 'z-up' ? '+Z (CAD)' : '+Y (WebGL)'}`,
    `# Objects: ${baked.length}`,
  ];
  let vOffset = 1;
  for (const b of baked) {
    lines.push(`o ${b.name}`);
    const p = b.positions;
    const vertCount = b.triangleCount * 3;
    for (let i = 0; i < vertCount; i++) {
      const k = i * 3;
      lines.push(`v ${p[k].toFixed(4)} ${p[k + 1].toFixed(4)} ${p[k + 2].toFixed(4)}`);
    }
    for (let t = 0; t < b.triangleCount; t++) {
      const a = vOffset + t * 3;
      lines.push(`f ${a} ${a + 1} ${a + 2}`);
    }
    vOffset += vertCount;
  }
  return lines.join('\n') + '\n';
}

function buildDxf3DFace(baked: BakedPanelMesh[], units: PanelCadUnits): string {
  const insUnits = units === 'in' ? '1' : '4'; // 1 = inches, 4 = millimetres
  const out: string[] = [
    '0', 'SECTION',
    '2', 'HEADER',
    '9', '$ACADVER', '1', 'AC1015',
    '9', '$INSUNITS', '70', insUnits,
    '0', 'ENDSEC',
    '0', 'SECTION',
    '2', 'ENTITIES',
  ];
  for (const b of baked) {
    const layer = b.name.slice(0, 31);
    const p = b.positions;
    const triLimit = b.triangleCount * 9;
    for (let i = 0; i < triLimit; i += 9) {
      out.push(
        '0', '3DFACE',
        '8', layer,
        '10', p[i].toFixed(4), '20', p[i + 1].toFixed(4), '30', p[i + 2].toFixed(4),
        '11', p[i + 3].toFixed(4), '21', p[i + 4].toFixed(4), '31', p[i + 5].toFixed(4),
        '12', p[i + 6].toFixed(4), '22', p[i + 7].toFixed(4), '32', p[i + 8].toFixed(4),
        '13', p[i + 6].toFixed(4), '23', p[i + 7].toFixed(4), '33', p[i + 8].toFixed(4)
      );
    }
  }
  out.push('0', 'ENDSEC', '0', 'EOF');
  return out.join('\n') + '\n';
}

async function buildGlbBuffer(baked: BakedPanelMesh[]): Promise<ArrayBuffer> {
  const exporter = new GLTFExporter();
  const group = new THREE.Group();
  group.name = 'cad_panel_export';
  for (const b of baked) {
    group.add(b.mesh);
  }
  return new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      group,
      (res) => {
        if (res instanceof ArrayBuffer) {
          resolve(res);
        } else {
          const json = JSON.stringify(res);
          const bytes = new TextEncoder().encode(json);
          resolve(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
        }
      },
      (err) => reject(err instanceof Error ? err : new Error(String(err))),
      { binary: true }
    );
  });
}

/**
 * Exports one or more selected 3D panels from the active scene at exact 1:1 scale
 * into STL, Wavefront OBJ, 3D DXF (3DFACE), or binary glTF (GLB).
 */
export async function exportPanelsToCad(
  options: PanelCadExportOptions
): Promise<PanelCadExportResult> {
  const { baked, totalTris, sizeUnits } = collectAndBakeSelected(options);
  const stemRaw =
    options.fileStem ||
    (baked.length === 1 ? baked[0].name : `panel_assembly_${baked.length}_parts`);
  const stem = sanitizeLayerOrGroupName(stemRaw);
  const ext = options.format;
  const filename = `${stem}_${options.units}_${options.axes}.${ext}`;

  try {
    let blob: Blob;
    if (options.format === 'stl') {
      const header = `Panel CAD 1:1 (${options.units}, ${options.axes}) ${stem}`;
      blob = new Blob([buildBinaryStl(baked, header)], { type: 'model/stl' });
    } else if (options.format === 'obj') {
      blob = new Blob([buildWavefrontObj(baked, options.units, options.axes)], {
        type: 'text/plain;charset=utf-8',
      });
    } else if (options.format === 'dxf') {
      blob = new Blob([buildDxf3DFace(baked, options.units)], {
        type: 'application/dxf;charset=utf-8',
      });
    } else {
      const buf = await buildGlbBuffer(baked);
      blob = new Blob([buf], { type: 'model/gltf-binary' });
    }

    return {
      blob,
      filename,
      format: options.format,
      panelCount: baked.length,
      triangleCount: totalTris,
      sizeUnits,
      units: options.units,
    };
  } finally {
    for (const b of baked) {
      b.mesh.geometry.dispose();
    }
  }
}

export function triggerCadDownload(result: PanelCadExportResult): void {
  const url = URL.createObjectURL(result.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = result.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
