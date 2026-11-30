import { CageAssemblyResult, CageWorkbookStep } from '../types/engineering';

interface Pt2D {
  x: number;
  y: number;
}

/**
 * Generate a crisp step-by-step assembly manual isometric SVG diagram for a given build stage.
 * Previously completed tubes appear in light technical line-art; current step tubes
 * appear bold with cobalt/amber weld-node rings and member code callout badges.
 */
export function buildStepIsometricSvgString(
  result: CageAssemblyResult,
  step: CageWorkbookStep,
  width = 440,
  height = 250
): string {
  const activeIds = new Set(step.members.map((m) => m.spec.id));

  // Isometric projection from chassis coords (X=Front, Y=Left, Z=Up)
  const yaw = -Math.PI * 0.24;
  const pitch = Math.PI * 0.17;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);

  const projectRaw = (p: { x: number; y: number; z: number }): Pt2D => {
    const x1 = p.x * cy - p.y * sy;
    const y1 = p.x * sy + p.y * cy;
    const z1 = p.z;
    return {
      x: x1,
      y: -(y1 * sp + z1 * cp),
    };
  };

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const m of result.members) {
    for (const p of m.points3D) {
      const q = projectRaw(p);
      if (q.x < minX) minX = q.x;
      if (q.x > maxX) maxX = q.x;
      if (q.y < minY) minY = q.y;
      if (q.y > maxY) maxY = q.y;
    }
  }

  if (!isFinite(minX)) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"></svg>`;
  }

  const pad = 34;
  const spanX = Math.max(10, maxX - minX);
  const spanY = Math.max(10, maxY - minY);
  const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY);
  const offsetX = (width - spanX * scale) * 0.5 - minX * scale;
  const offsetY = (height - spanY * scale) * 0.5 - minY * scale;

  const proj = (p: { x: number; y: number; z: number }): Pt2D => {
    const q = projectRaw(p);
    return {
      x: q.x * scale + offsetX,
      y: q.y * scale + offsetY,
    };
  };

  const toPath = (pts: Array<{ x: number; y: number; z: number }>) =>
    pts
      .map((p, idx) => {
        const q = proj(p);
        return `${idx === 0 ? 'M' : 'L'} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
      })
      .join(' ');

  const futureLines: string[] = [];
  const pastLines: string[] = [];
  const activeLines: string[] = [];
  const callouts: string[] = [];

  for (const m of result.members) {
    if (m.points3D.length < 2) continue;
    const d = toPath(m.points3D);
    if (activeIds.has(m.spec.id)) {
      // Halo outline + solid cobalt tube line
      activeLines.push(
        `<path d="${d}" fill="none" stroke="#ffffff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<path d="${d}" fill="none" stroke="#2563eb" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
      );
      // Weld-end highlight rings
      const pStart = proj(m.points3D[0]);
      const pEnd = proj(m.points3D[m.points3D.length - 1]);
      if (m.startCope) {
        activeLines.push(
          `<circle cx="${pStart.x.toFixed(1)}" cy="${pStart.y.toFixed(1)}" r="4.5" fill="#fff7ed" stroke="#ea580c" stroke-width="1.8"/>`
        );
      }
      if (m.endCope) {
        activeLines.push(
          `<circle cx="${pEnd.x.toFixed(1)}" cy="${pEnd.y.toFixed(1)}" r="4.5" fill="#fff7ed" stroke="#ea580c" stroke-width="1.8"/>`
        );
      }
      const mid = proj(m.midpoint);
      callouts.push(
        `<g transform="translate(${mid.x.toFixed(1)}, ${mid.y.toFixed(1)})">
          <rect x="-13" y="-8.5" width="26" height="17" rx="3" fill="#0f172a" stroke="#ffffff" stroke-width="1"/>
          <text x="0" y="3.5" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="700" fill="#ffffff">${m.spec.code}</text>
        </g>`
      );
    } else if (m.spec.stepOrder < step.stepNumber) {
      pastLines.push(
        `<path d="${d}" fill="none" stroke="#475569" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`
      );
    } else {
      futureLines.push(
        `<path d="${d}" fill="none" stroke="#cbd5e1" stroke-width="1.1" stroke-dasharray="3,3" stroke-linecap="round"/>`
      );
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" class="w-full h-auto">
    <rect x="0" y="0" width="${width}" height="${height}" fill="#f8fafc" rx="6"/>
    <text x="12" y="18" font-family="monospace" font-size="10" font-weight="700" fill="#64748b">STEP ${String(step.stepNumber).padStart(2, '0')} · ${step.members.map((m) => m.spec.code).join(' + ')}</text>
    <text x="${width - 12}" y="18" text-anchor="end" font-family="monospace" font-size="9" fill="#94a3b8">ISO VIEW (+X FRONT)</text>
    ${futureLines.join('\n')}
    ${pastLines.join('\n')}
    ${activeLines.join('\n')}
    ${callouts.join('\n')}
  </svg>`;
}
