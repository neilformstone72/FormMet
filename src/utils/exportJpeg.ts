import { WorkspaceTab } from '../types/engineering';

type JpegExporterFn = () => void;

const activeModelExporters: Partial<Record<WorkspaceTab, JpegExporterFn>> = {};

export function registerModelJpegExporter(
  tab: WorkspaceTab,
  fn: JpegExporterFn | null
): void {
  if (fn) {
    activeModelExporters[tab] = fn;
  } else {
    delete activeModelExporters[tab];
  }
}

export function hasModelJpegExporter(tab: WorkspaceTab): boolean {
  return typeof activeModelExporters[tab] === 'function';
}

export function exportActiveModelJpeg(tab: WorkspaceTab): boolean {
  const fn = activeModelExporters[tab];
  if (!fn) return false;
  fn();
  return true;
}

export function sanitizeJpegFilename(base: string, fallback = 'formmet-model'): string {
  const cleaned = base
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${cleaned || fallback}.jpg`;
}

function downloadDataOrBlob(blob: Blob | null, fallbackDataUrl: string, filename: string): void {
  if (blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return;
  }
  const a = document.createElement('a');
  a.href = fallbackDataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Exports an HTMLCanvasElement (2D or WebGL) as a clean JPEG image with a solid background.
 * Captures strictly the canvas pixel buffer — zero DOM overlays, badges, or text tables.
 */
export function exportCanvasAsJpeg(
  sourceCanvas: HTMLCanvasElement,
  filename: string,
  backgroundColor = '#0B1120',
  quality = 0.95
): void {
  const width = Math.max(1, sourceCanvas.width || sourceCanvas.clientWidth || 1280);
  const height = Math.max(1, sourceCanvas.height || sourceCanvas.clientHeight || 720);

  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const ctx = out.getContext('2d');
  if (!ctx) {
    const dataUrl = sourceCanvas.toDataURL('image/jpeg', quality);
    downloadDataOrBlob(null, dataUrl, filename);
    return;
  }

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(sourceCanvas, 0, 0, width, height);

  if (typeof out.toBlob === 'function') {
    out.toBlob(
      (blob) => {
        downloadDataOrBlob(blob, out.toDataURL('image/jpeg', quality), filename);
      },
      'image/jpeg',
      quality
    );
  } else {
    downloadDataOrBlob(null, out.toDataURL('image/jpeg', quality), filename);
  }
}

/**
 * Exports an SVG geometry viewport as a high-resolution JPEG image,
 * stripping any <text> / <title> elements so only the model geometry is exported.
 */
export function exportSvgAsJpeg(
  svgElement: SVGSVGElement,
  filename: string,
  backgroundColor = '#0B1120',
  targetWidth = 1600,
  quality = 0.95
): void {
  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  clone.querySelectorAll('text, tspan, title').forEach((el) => el.remove());
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

  const vb = svgElement.viewBox?.baseVal;
  const vbWidth = vb && vb.width > 0 ? vb.width : svgElement.clientWidth || 800;
  const vbHeight = vb && vb.height > 0 ? vb.height : svgElement.clientHeight || 480;
  const aspect = vbHeight / Math.max(1, vbWidth);

  const outWidth = targetWidth;
  const outHeight = Math.max(200, Math.round(outWidth * aspect));

  clone.setAttribute('width', String(outWidth));
  clone.setAttribute('height', String(outHeight));

  const serialized = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = outWidth;
    canvas.height = outHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, outWidth, outHeight);
      ctx.drawImage(img, 0, 0, outWidth, outHeight);
      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob(
          (blob) => {
            downloadDataOrBlob(blob, canvas.toDataURL('image/jpeg', quality), filename);
          },
          'image/jpeg',
          quality
        );
      } else {
        downloadDataOrBlob(null, canvas.toDataURL('image/jpeg', quality), filename);
      }
    }
    URL.revokeObjectURL(svgUrl);
  };
  img.onerror = () => {
    URL.revokeObjectURL(svgUrl);
  };
  img.src = svgUrl;
}
