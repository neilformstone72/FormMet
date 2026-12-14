import { CadDocument, Color, Layer } from '@node-projects/acad-ts';

export const CAM_DXF_LAYER_NAMES = {
  GEOMETRY: '0_GEOMETRY',
  CENTERLINES: '1_CENTERLINES',
  DIMENSIONS: '2_DIMENSIONS',
  TEXT: '3_TEXT',
} as const;

export const CAM_DXF_LAYER_COLORS = {
  GEOMETRY: 7,     // White / Black
  CENTERLINES: 2,  // Yellow
  DIMENSIONS: 30,  // Orange / Amber
  TEXT: 3,         // Green
} as const;

export interface StandardCamDxfLayers {
  geometry: Layer;
  centerlines: Layer;
  dimensions: Layer;
  text: Layer;
}

function getOrCreateLayer(doc: CadDocument, name: string, aciColor: number): Layer {
  const existing = doc.layers?.tryGetValue(name);
  if (existing) return existing;
  const layer = new Layer(name);
  layer.color = new Color(aciColor);
  doc.layers?.add(layer);
  return layer;
}

/**
 * Registers and returns the 4 standardized CAM DXF layers on a CadDocument:
 * - `0_GEOMETRY` (cut contours, holes, outer profiles)
 * - `1_CENTERLINES` (centerlines, bend/fold/scribe lines, PCD circles)
 * - `2_DIMENSIONS` (dimension/clearance lines & ticks)
 * - `3_TEXT` (annotations, cut specs, labels)
 */
export function createStandardCamDxfLayers(doc: CadDocument): StandardCamDxfLayers {
  return {
    geometry: getOrCreateLayer(doc, CAM_DXF_LAYER_NAMES.GEOMETRY, CAM_DXF_LAYER_COLORS.GEOMETRY),
    centerlines: getOrCreateLayer(
      doc,
      CAM_DXF_LAYER_NAMES.CENTERLINES,
      CAM_DXF_LAYER_COLORS.CENTERLINES
    ),
    dimensions: getOrCreateLayer(
      doc,
      CAM_DXF_LAYER_NAMES.DIMENSIONS,
      CAM_DXF_LAYER_COLORS.DIMENSIONS
    ),
    text: getOrCreateLayer(doc, CAM_DXF_LAYER_NAMES.TEXT, CAM_DXF_LAYER_COLORS.TEXT),
  };
}

export const STANDARD_CAM_DXF_HEADER_LAYERS: Array<{ name: string; color: number }> = [
  { name: CAM_DXF_LAYER_NAMES.GEOMETRY, color: CAM_DXF_LAYER_COLORS.GEOMETRY },
  { name: CAM_DXF_LAYER_NAMES.CENTERLINES, color: CAM_DXF_LAYER_COLORS.CENTERLINES },
  { name: CAM_DXF_LAYER_NAMES.DIMENSIONS, color: CAM_DXF_LAYER_COLORS.DIMENSIONS },
  { name: CAM_DXF_LAYER_NAMES.TEXT, color: CAM_DXF_LAYER_COLORS.TEXT },
];
