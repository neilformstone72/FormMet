import type { CadScriptArtifact } from './hardwareCadScriptExporter';

/**
 * Browser download helper for parametric CadQuery (.py) and OpenSCAD (.scad) scripts.
 * Separated from pure CAD generators so math/script builders stay 100% pure and testable.
 */
export function downloadCadScriptArtifact(artifact: CadScriptArtifact): void {
  const mime =
    artifact.language === 'cadquery-python'
      ? 'text/x-python;charset=utf-8'
      : 'text/plain;charset=utf-8';
  const blob = new Blob([artifact.content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = artifact.filename;
  a.click();
  URL.revokeObjectURL(url);
}
