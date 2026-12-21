import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { UnitSystem } from '../types/engineering';
import {
  CLEVER_CATEGORY_META,
  CLEVER_TECHNIQUES_CATALOG,
  CleverTechniqueItem,
} from './cleverTechniquesMath';
import { CleverTechniqueDiagram } from '../components/CleverTechniqueDiagram';

export type PlaybookExportScope = 'all' | 'pinned' | 'filtered';

export interface CleverPlaybookPdfOptions {
  techniques: CleverTechniqueItem[];
  scope: PlaybookExportScope;
  scopeLabel?: string;
  unit: UnitSystem;
  includeFormulasCard?: boolean;
  /** Skip browser canvas rasterization (e.g. in headless Node tests) */
  skipRasterize?: boolean;
}

/**
 * Normalize Unicode math/typography glyphs into clean WinAnsi-safe characters
 * so jsPDF standard Helvetica/Courier fonts never emit garbled characters.
 */
export function sanitizePdfText(raw: string): string {
  return raw
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2194/g, '<->')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/\u2248/g, '~')
    .replace(/\u2212/g, '-')
    .replace(/\u2014/g, ' - ')
    .replace(/\u2013/g, '-')
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u2022/g, '*')
    .replace(/\u2032/g, "'")
    .replace(/\u00B7/g, ' | ')
    .replace(/\u03C0/g, 'pi')
    .replace(/\u03B1/g, 'alpha')
    .replace(/\u03B3/g, 'gamma')
    .replace(/\u03B4/g, 'delta')
    .replace(/\u0394/g, 'd')
    .replace(/\u03B8/g, 'theta')
    .replace(/\u03C3/g, 'sigma')
    .replace(/\u03C4/g, 'tau')
    .replace(/\u03C6/g, 'phi')
    .replace(/\u221A/g, 'sqrt');
}

export function buildCleverDiagramSvgMarkup(techniqueId: string): string {
  const raw = renderToStaticMarkup(
    React.createElement(CleverTechniqueDiagram, { techniqueId, compact: false })
  );
  // Inject explicit width/height attributes so Image/Canvas rasterizes cleanly at exact 400:190 aspect
  return raw.replace(
    '<svg ',
    '<svg width="400" height="190" '
  );
}

async function rasterizeDiagramToPng(
  techniqueId: string,
  targetWidthPx = 1100
): Promise<string | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }
  const svgMarkup = buildCleverDiagramSvgMarkup(techniqueId);
  const w = targetWidthPx;
  const h = Math.round((w * 190) / 400);

  return new Promise((resolve) => {
    try {
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(url);
            resolve(null);
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/png');
          URL.revokeObjectURL(url);
          resolve(dataUrl);
        } catch {
          URL.revokeObjectURL(url);
          resolve(null);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    } catch {
      resolve(null);
    }
  });
}

function drawPageHeaderAndFooter(
  doc: jsPDF,
  pageW: number,
  pageH: number,
  marginX: number,
  subtitle: string,
  pageNumber: number,
  totalPages: number
) {
  // Slim top blueprint header bar
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 11, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text('FORMMETAL  |  CLEVER SHOP TECHNIQUES & WORKAROUNDS PLAYBOOK', marginX, 7.2);

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(251, 191, 36);
  doc.text(sanitizePdfText(subtitle), pageW - marginX, 7.2, { align: 'right' });

  // Bottom footer bar
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.line(marginX, pageH - 10, pageW - marginX, pageH - 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'FormMetal Fabrication & Motorsport Suite - Verify tolerances, PPE, and structural safety limits before fabricating.',
    marginX,
    pageH - 5.8
  );
  doc.setFont('courier', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text(`PAGE ${pageNumber} / ${totalPages}`, pageW - marginX, pageH - 5.8, {
    align: 'right',
  });
}

interface MeasuredCardLayout {
  cardHeightMm: number;
  leftW: number;
  rightW: number;
  diagH: number;
  replacesLines: string[];
  toolLines: string[];
  safetyLines: string[];
  summaryLines: string[];
  stepLines: string[];
  tipLines: string[];
}

function measureTechniqueCard(
  doc: jsPDF,
  tech: CleverTechniqueItem,
  usableW: number
): MeasuredCardLayout {
  const pad = 3.2;
  const colGap = 4.0;
  const innerW = usableW - pad * 2;
  const leftW = Math.round(innerW * 0.47 * 10) / 10;
  const rightW = innerW - leftW - colGap;
  const diagH = (leftW * 190) / 400; // Exact 400:190 aspect ratio

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  const replacesLines = doc.splitTextToSize(
    sanitizePdfText(tech.replacesMachine),
    leftW - 4
  ) as string[];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  const toolLines: string[] = [];
  for (const t of tech.commonTools) {
    const wrapped = doc.splitTextToSize(`- ${sanitizePdfText(t)}`, leftW - 3) as string[];
    toolLines.push(...wrapped);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  const safetyLines = doc.splitTextToSize(
    `SAFETY: ${sanitizePdfText(tech.safetyNote)}`,
    leftW - 4
  ) as string[];

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.9);
  const summaryLines = doc.splitTextToSize(sanitizePdfText(tech.summary), rightW) as string[];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.9);
  const stepLines: string[] = [];
  tech.steps.forEach((step, idx) => {
    const wrapped = doc.splitTextToSize(
      `${idx + 1}. ${sanitizePdfText(step)}`,
      rightW
    ) as string[];
    stepLines.push(...wrapped);
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  const tipLines: string[] = [];
  for (const tip of tech.proTips) {
    const wrapped = doc.splitTextToSize(`* ${sanitizePdfText(tip)}`, rightW - 4) as string[];
    tipLines.push(...wrapped);
  }

  const headerH = 9.2;
  const replacesBoxH = 4.6 + replacesLines.length * 3.1;
  const toolsH = 4.2 + toolLines.length * 2.95;
  const safetyBoxH = 3.8 + safetyLines.length * 2.9;
  const leftBodyH = diagH + 2.4 + replacesBoxH + 2.2 + toolsH + 2.2 + safetyBoxH;

  const summaryH = summaryLines.length * 3.05 + 2.2;
  const stepsH = 4.4 + stepLines.length * 3.1;
  const tipsBoxH = tipLines.length > 0 ? 4.4 + tipLines.length * 2.95 + 2.0 : 0;
  const rightBodyH = summaryH + stepsH + tipsBoxH;

  const cardHeightMm = Math.max(96, headerH + pad + Math.max(leftBodyH, rightBodyH) + pad);

  return {
    cardHeightMm,
    leftW,
    rightW,
    diagH,
    replacesLines,
    toolLines,
    safetyLines,
    summaryLines,
    stepLines,
    tipLines,
  };
}

export async function buildCleverTechniquesPlaybookPdfDoc(
  opts: CleverPlaybookPdfOptions
): Promise<jsPDF> {
  const techniques = opts.techniques.length > 0 ? opts.techniques : CLEVER_TECHNIQUES_CATALOG;
  const isImperial = opts.unit === 'in';
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: isImperial ? 'letter' : 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 11;
  const usableW = pageW - marginX * 2;
  const contentTopY = 15;
  const contentBottomY = pageH - 13;

  // Pre-rasterize all technical blueprint illustrations in parallel
  const pngByTechId = new Map<string, string>();
  if (!opts.skipRasterize) {
    const results = await Promise.all(
      techniques.map(async (tech) => ({
        id: tech.id,
        png: await rasterizeDiagramToPng(tech.id, 1100),
      }))
    );
    for (const r of results) {
      if (r.png) pngByTechId.set(r.id, r.png);
    }
  }

  // First pass: calculate exact page assignments for every technique card so the Cover Index has accurate page numbers!
  const cardMeasurements = techniques.map((t) => measureTechniqueCard(doc, t, usableW));
  const cardGap = 4.5;
  const cardPageNumbers: number[] = [];
  // Cover + index takes page 1 (or more if autoTable spills); estimate after rendering cover!
  // Let's render Page 1 Cover + Quick Formulas first, then backfill exact page numbers in the index table!
  // Even cleaner: compute card page offsets relative to the first technique sheet page!
  const relativeCardPages: number[] = [];
  let simPage = 0;
  let simY = contentTopY;
  for (let i = 0; i < techniques.length; i++) {
    const h = cardMeasurements[i].cardHeightMm;
    if (simY > contentTopY && simY + h > contentBottomY) {
      simPage += 1;
      simY = contentTopY;
    }
    relativeCardPages.push(simPage);
    simY += h + cardGap;
  }

  // =========================================================================
  // PAGE 1: WORKSHOP BINDER COVER, QUICK FORMULAS & MASTER INDEX
  // =========================================================================
  const scopeTitle =
    opts.scopeLabel ||
    (opts.scope === 'pinned'
      ? 'Pinned Shop Favorites Pack'
      : opts.scope === 'filtered'
        ? 'Filtered Workshop Reference Pack'
        : 'Complete 23-Technique Workshop Playbook');

  const todayStr = new Date().toISOString().slice(0, 10);
  const paperLabel = isImperial ? 'US Letter (8.5 x 11 in)' : 'ISO A4 (210 x 297 mm)';

  // Cover Hero Box
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(marginX, 14, usableW, 25, 2, 2, 'F');
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(251, 191, 36);
  doc.text('LOW-TECH GARAGE INGENUITY  |  HIGH-PRECISION ANALYTICAL MATH', marginX + 4, 20.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('Clever Shop Techniques & Workarounds Playbook', marginX + 4, 27.8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225);
  doc.text(
    sanitizePdfText(
      `${scopeTitle}  |  ${techniques.length} Illustrated Techniques  |  ${paperLabel}  |  Generated ${todayStr}`
    ),
    marginX + 4,
    34.2
  );

  // Core Analytical Quick-Formula Wall Box (6 exact formulas)
  let cursorY = 43;
  if (opts.includeFormulasCard !== false) {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.35);
    doc.roundedRect(marginX, cursorY, usableW, 33, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text('SHOP-WALL ANALYTICAL QUICK-FORMULA REFERENCE (EXACT EQUATIONS)', marginX + 3.5, cursorY + 5.2);

    const formulas: Array<[string, string]> = [
      ['Kerf-Bend Plastic Moment:', 'M_p = (sigma_y * L_intact * T^2) / 4   |   Bridge b >= 1.0*T'],
      ['Bump-Forming Pitch & Error:', 'p_flat = (R_i + K*T)*(theta_rad/N)   |   Sagitta h_o = (R_i+T)*(1 - cos(dTheta/2))'],
      ['Paper-Wrap Indexing:', 'C_wrap = pi * (D + t_paper)   |   Caliper chord check c = D * sin(pi / N)'],
      ['Thermal Shrink-Fit:', 'dD = alpha_h*D*(T_h-T_0) + alpha_s*D*(T_0-T_s)   |   Max: Alu 150 C, Bearing 120 C'],
      ['+/-20 deg Caster & String Toe:', 'tau = arcsin((sin g_out - sin g_in)/(2*sin 20)) [1.4619x]   |   Toe = arcsin(dRim/D_rim)'],
      ['Frame Diagonal Squaring:', 'D_sq = sqrt(L^2 + W^2)   |   Lateral rack e = |D1^2 - D2^2| / (4*W)'],
    ];

    let fy = cursorY + 10.2;
    for (const [label, eq] of formulas) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.9);
      doc.setTextColor(37, 99, 235);
      doc.text(label, marginX + 3.5, fy);
      doc.setFont('courier', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(30, 41, 59);
      doc.text(eq, marginX + 46, fy);
      fy += 3.7;
    }
    cursorY += 36.5;
  }

  // Estimate cover pages: 23 compact rows at ~5.5 mm = ~130 mm -> easily fits on Page 1!
  const firstTechniquePage = 2;
  for (let i = 0; i < techniques.length; i++) {
    cardPageNumbers.push(firstTechniquePage + relativeCardPages[i]);
  }

  autoTable(doc, {
    startY: cursorY,
    tableWidth: usableW,
    margin: { left: marginX, right: marginX, top: 15, bottom: 14 },
    head: [['#', 'Category', 'Technique', 'Replaces Expensive Machine', 'Accuracy', 'Pg']],
    body: techniques.map((t, idx) => [
      String(idx + 1),
      sanitizePdfText(CLEVER_CATEGORY_META[t.category].shortLabel),
      sanitizePdfText(t.title),
      sanitizePdfText(t.replacesMachine),
      sanitizePdfText(t.typicalAccuracy),
      String(cardPageNumbers[idx]),
    ]),
    styles: {
      fontSize: 6.7,
      cellPadding: 1.5,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.15,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 6.8,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 7, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 22 },
      2: { cellWidth: 'auto', fontStyle: 'bold' },
      3: { cellWidth: 'auto' },
      4: { cellWidth: 34, font: 'courier', fontSize: 6.2 },
      5: { cellWidth: 9, halign: 'center', font: 'courier', fontStyle: 'bold' },
    },
  });

  // =========================================================================
  // ILLUSTRATED TECHNIQUE SHEETS (2-UP DYNAMIC FLOW)
  // =========================================================================
  doc.addPage();
  let curY = contentTopY;

  for (let idx = 0; idx < techniques.length; idx++) {
    const tech = techniques[idx];
    const layout = cardMeasurements[idx];

    if (curY > contentTopY && curY + layout.cardHeightMm > contentBottomY) {
      doc.addPage();
      curY = contentTopY;
    }

    const cardX = marginX;
    const cardY = curY;
    const pad = 3.2;
    const colGap = 4.0;
    const headerH = 9.2;

    // Outer card border
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.35);
    doc.roundedRect(cardX, cardY, usableW, layout.cardHeightMm, 1.8, 1.8, 'FD');

    // Card header strip
    doc.setFillColor(241, 245, 249);
    doc.rect(cardX + 0.2, cardY + 0.2, usableW - 0.4, headerH - 0.2, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.line(cardX, cardY + headerH, cardX + usableW, cardY + headerH);

    // Technique number badge + title
    doc.setFillColor(37, 99, 235);
    doc.roundedRect(cardX + pad, cardY + 1.8, 7.5, 5.4, 1, 1, 'F');
    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(String(idx + 1).padStart(2, '0'), cardX + pad + 3.75, cardY + 5.5, {
      align: 'center',
    });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(tech.title), cardX + pad + 9.5, cardY + 5.8);

    // Category + Accuracy pills on right of header
    doc.setFont('courier', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(71, 85, 105);
    const rightBadge = sanitizePdfText(
      `${CLEVER_CATEGORY_META[tech.category].shortLabel.toUpperCase()}  |  ${tech.typicalAccuracy}`
    );
    doc.text(rightBadge, cardX + usableW - pad, cardY + 5.7, { align: 'right' });

    // Column coordinates
    const bodyTopY = cardY + headerH + pad;
    const leftX = cardX + pad;
    const rightX = leftX + layout.leftW + colGap;

    // --- LEFT COLUMN: Illustration + Replaces + Tools + Safety ---
    let ly = bodyTopY;

    // Diagram Frame
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 250, 252);
    doc.setLineWidth(0.3);
    doc.rect(leftX, ly, layout.leftW, layout.diagH, 'FD');

    const pngDataUrl = pngByTechId.get(tech.id);
    if (pngDataUrl) {
      doc.addImage(pngDataUrl, 'PNG', leftX + 0.3, ly + 0.3, layout.leftW - 0.6, layout.diagH - 0.6);
    } else {
      doc.setFont('courier', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `[Technical Schematic: ${tech.id}]`,
        leftX + layout.leftW / 2,
        ly + layout.diagH / 2,
        { align: 'center' }
      );
    }
    ly += layout.diagH + 2.4;

    // Replaces Expensive Machine box
    const replacesBoxH = 4.6 + layout.replacesLines.length * 3.1;
    doc.setFillColor(255, 241, 242);
    doc.setDrawColor(254, 205, 211);
    doc.setLineWidth(0.25);
    doc.roundedRect(leftX, ly, layout.leftW, replacesBoxH, 1, 1, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(190, 18, 60);
    doc.text('REPLACES EXPENSIVE MACHINE:', leftX + 2, ly + 3.4);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(15, 23, 42);
    doc.text(layout.replacesLines, leftX + 2, ly + 6.7);
    ly += replacesBoxH + 2.2;

    // Common Tools List
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.4);
    doc.setTextColor(4, 120, 87);
    doc.text('COMMON GARAGE TOOLS REQUIRED:', leftX, ly + 2.8);
    ly += 4.2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(30, 41, 59);
    doc.text(layout.toolLines, leftX + 1.2, ly + 1.8, { lineHeightFactor: 1.22 });
    ly += layout.toolLines.length * 2.95 + 2.2;

    // Safety & Limits Amber Box
    const safetyBoxH = 3.8 + layout.safetyLines.length * 2.9;
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(252, 211, 77);
    doc.setLineWidth(0.3);
    doc.roundedRect(leftX, ly, layout.leftW, safetyBoxH, 1, 1, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(146, 64, 14);
    doc.text(layout.safetyLines, leftX + 2, ly + 3.5, { lineHeightFactor: 1.22 });

    // --- RIGHT COLUMN: Summary + Step-by-Step Execution + Pro Tips ---
    let ry = bodyTopY;

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.9);
    doc.setTextColor(71, 85, 105);
    doc.text(layout.summaryLines, rightX, ry + 2.5, { lineHeightFactor: 1.22 });
    ry += layout.summaryLines.length * 3.05 + 2.2;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(15, 23, 42);
    doc.text('STEP-BY-STEP EXECUTION:', rightX, ry + 2.6);
    ry += 4.4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.9);
    doc.setTextColor(15, 23, 42);
    doc.text(layout.stepLines, rightX, ry + 2.0, { lineHeightFactor: 1.25 });
    ry += layout.stepLines.length * 3.1 + 1.8;

    if (layout.tipLines.length > 0) {
      const tipBoxH = 4.4 + layout.tipLines.length * 2.95;
      doc.setFillColor(239, 246, 255);
      doc.setDrawColor(191, 219, 254);
      doc.setLineWidth(0.25);
      doc.roundedRect(rightX, ry, layout.rightW, tipBoxH, 1, 1, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.3);
      doc.setTextColor(29, 78, 216);
      doc.text('SHOP PRO TIPS:', rightX + 2, ry + 3.3);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.6);
      doc.setTextColor(30, 41, 59);
      doc.text(layout.tipLines, rightX + 2, ry + 6.4, { lineHeightFactor: 1.22 });
    }

    curY += layout.cardHeightMm + cardGap;
  }

  // Stamp consistent headers & page numbers across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawPageHeaderAndFooter(
      doc,
      pageW,
      pageH,
      marginX,
      p === 1 ? 'MASTER INDEX & FORMULA CARD' : scopeTitle.toUpperCase(),
      p,
      totalPages
    );
  }

  return doc;
}

export async function exportCleverTechniquesPlaybookPdf(
  opts: CleverPlaybookPdfOptions
): Promise<void> {
  const doc = await buildCleverTechniquesPlaybookPdfDoc(opts);
  const scopeSlug =
    opts.scope === 'pinned'
      ? 'pinned-favorites'
      : opts.scope === 'filtered'
        ? 'filtered-pack'
        : 'complete-23-playbook';
  const unitSlug = opts.unit === 'in' ? 'letter' : 'a4';
  doc.save(`formmetal-clever-techniques-${scopeSlug}-${unitSlug}.pdf`);
}
