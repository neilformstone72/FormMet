import { describe, expect, it } from 'vitest';
import {
  buildWorkshopBuildPacketPdf,
  DEFAULT_WORKSHOP_PACKET_SECTIONS,
  WorkshopBuildPacketPayload,
} from '../workshopBuildPacketPdf';
import { createDefaultCarProfile } from '../carProfileStorage';
import { createDefaultCageInput } from '../cageTemplates';
import { calculateCageAssembly } from '../cageAssemblyMath';
import { calculateTubeBend } from '../tubeBendMath';
import { calculateJointProfile } from '../jointProfileMath';
import {
  calculateBracketDesign,
  createDefaultBracketInput,
} from '../bracketDesignMath';
import { calculateSheetBend } from '../sheetBendMath';
import {
  calculatePlateRoll,
  createDefaultPlateRollInput,
} from '../plateRollMath';
import {
  JointProfileInput,
  SheetBendInput,
  TubeBendInput,
  UnitSystem,
} from '../../types/engineering';

function buildFullPayload(unit: UnitSystem): WorkshopBuildPacketPayload {
  const s = unit === 'in' ? 1 / 25.4 : 1;
  const carProfile = {
    ...createDefaultCarProfile(),
    name: 'Escort Mk2 Group 4 Rally',
    customerOrDriver: 'A. Driver',
    classOrSeries: 'FIA Appendix K / Group 4',
    chassisNo: 'FM-GRP4-024',
    lastQuoteSummary: {
      quoteRef: 'Q-2026-042',
      jobTitle: 'Full Weld-In Cage & Exhaust Fabrication',
      grandTotal: 4850,
      currency: 'GBP',
      itemCount: 14,
      updatedAt: '2026-05-01T12:00:00Z',
    },
  };

  const cageInput = createDefaultCageInput(unit);
  const cageResult = calculateCageAssembly(cageInput, unit);

  const tubeInput: TubeBendInput = {
    materialId: 'chromoly-4130',
    shape: 'round',
    outerDiameter: Number((44.45 * s).toFixed(3)),
    widthPerp: Number((44.45 * s).toFixed(3)),
    wallThickness: Number((2.54 * s).toFixed(3)),
    centerlineRadius: Number((127 * s).toFixed(3)),
    mandrelType: 'plug',
    bends: [
      { id: 'b1', straightBefore: Number((150 * s).toFixed(2)), bendAngle: 90, rotationDeg: 0 },
      { id: 'b2', straightBefore: Number((220 * s).toFixed(2)), bendAngle: 45, rotationDeg: 90 },
    ],
    trailingStraight: Number((130 * s).toFixed(2)),
  };
  const tubeResult = calculateTubeBend(tubeInput, unit);

  const jointInput: JointProfileInput = {
    branch: {
      shape: 'round',
      height: Number((44.45 * s).toFixed(3)),
      width: Number((44.45 * s).toFixed(3)),
      wallThickness: Number((2.5 * s).toFixed(3)),
      cornerRadius: Number((4 * s).toFixed(3)),
      clockingDeg: 0,
    },
    main: {
      shape: 'round',
      height: Number((50.8 * s).toFixed(3)),
      width: Number((50.8 * s).toFixed(3)),
      wallThickness: Number((2.5 * s).toFixed(3)),
      cornerRadius: Number((5 * s).toFixed(3)),
      clockingDeg: 0,
    },
    intersectionAngleDeg: 60,
    lateralOffset: 0,
    rootGap: Number((0.5 * s).toFixed(3)),
    cutMode: 'saddle',
    weldBevelDeg: 0,
    rootLand: Number((0.5 * s).toFixed(3)),
    branchLength: Number((160 * s).toFixed(2)),
    mainLength: Number((220 * s).toFixed(2)),
  };
  const jointResult = calculateJointProfile(jointInput);

  const bracketInput = createDefaultBracketInput(unit);
  const bracketResult = calculateBracketDesign(bracketInput, unit);

  const sheetInput: SheetBendInput = {
    materialId: 'mild-steel-a36',
    customUtsMPa: 400,
    customYieldMPa: 250,
    customModulusGPa: 200,
    thickness: Number((2.0 * s).toFixed(3)),
    insideRadius: Number((3.0 * s).toFixed(3)),
    bendWidth: Number((180 * s).toFixed(2)),
    process: 'air',
    kFactorMode: 'auto',
    manualKFactor: 0.42,
    vDieOpening: Number((16 * s).toFixed(3)),
    autoVDie: true,
    dimensionRef: 'outside',
    flanges: [
      { id: 'f1', length: Number((40 * s).toFixed(2)), bendAngle: 90, direction: 'up' },
      { id: 'f2', length: Number((100 * s).toFixed(2)), bendAngle: 90, direction: 'up' },
      { id: 'f3', length: Number((40 * s).toFixed(2)), bendAngle: 0, direction: 'up' },
    ],
  };
  const sheetResult = calculateSheetBend(sheetInput, unit);

  const rollingInput = {
    ...createDefaultPlateRollInput(unit),
    profileType: 'cone' as const,
  };
  const rollingResult = calculatePlateRoll(rollingInput, unit);

  return {
    carProfile,
    linkedProjects: [],
    unit,
    cageInput,
    cageResult,
    tubeInput,
    tubeResult,
    jointInput,
    jointResult,
    bracketInput,
    bracketResult,
    sheetInput,
    sheetResult,
    rollingInput,
    rollingResult,
  };
}

describe('Printable Workshop Build Packet PDF Generator', () => {
  it('builds a complete multi-page PDF with all 7 sections enabled (metric A4)', () => {
    const payload = buildFullPayload('mm');
    const doc = buildWorkshopBuildPacketPdf(payload, DEFAULT_WORKSHOP_PACKET_SECTIONS);

    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(7);
    const pdfRaw = doc.output();
    expect(pdfRaw.startsWith('%PDF-')).toBe(true);
    expect(pdfRaw.length).toBeGreaterThan(8000);
  });

  it('respects individual section toggle flags and emits only selected sections', () => {
    const payload = buildFullPayload('mm');
    const doc = buildWorkshopBuildPacketPdf(payload, {
      coverAndVehicleSpec: true,
      cageCutListAndNesting: false,
      tubeBendChart: false,
      jointCopeWrap: false,
      bracketDrawing: true,
      sheetAndRolling: false,
      signOffChecklist: false,
    });

    expect(doc.getNumberOfPages()).toBe(2);
    expect(doc.output().startsWith('%PDF-')).toBe(true);
  });

  it('builds cleanly in inch (US Letter) mode and tolerates minimal/partial payloads', () => {
    const fullIn = buildWorkshopBuildPacketPdf(
      buildFullPayload('in'),
      DEFAULT_WORKSHOP_PACKET_SECTIONS
    );
    expect(fullIn.getNumberOfPages()).toBeGreaterThanOrEqual(7);
    expect(fullIn.output().startsWith('%PDF-')).toBe(true);

    // Minimal payload with only unit and sign-off checklist
    const minimalDoc = buildWorkshopBuildPacketPdf(
      { unit: 'mm' },
      {
        coverAndVehicleSpec: true,
        cageCutListAndNesting: true,
        tubeBendChart: true,
        jointCopeWrap: true,
        bracketDrawing: true,
        sheetAndRolling: true,
        signOffChecklist: true,
      }
    );
    expect(minimalDoc.getNumberOfPages()).toBeGreaterThanOrEqual(2);
    expect(minimalDoc.output().startsWith('%PDF-')).toBe(true);
  });

  it('produces zero jsPDF-AutoTable page width overflow warnings in metric and US Letter modes', () => {
    const warnings: string[] = [];
    const origLog = console.log;
    const origWarn = console.warn;
    const origErr = console.error;
    console.log = (...args: unknown[]) => {
      const msg = args.map(String).join(' ');
      if (msg.includes('could not fit page')) warnings.push(msg);
    };
    console.warn = (...args: unknown[]) => {
      const msg = args.map(String).join(' ');
      if (msg.includes('could not fit page')) warnings.push(msg);
    };
    console.error = (...args: unknown[]) => {
      const msg = args.map(String).join(' ');
      if (msg.includes('could not fit page')) warnings.push(msg);
    };
    try {
      for (const u of ['mm', 'in'] as const) {
        const payload = buildFullPayload(u);
        for (const key of Object.keys(DEFAULT_WORKSHOP_PACKET_SECTIONS) as Array<
          keyof typeof DEFAULT_WORKSHOP_PACKET_SECTIONS
        >) {
          const single = {
            coverAndVehicleSpec: false,
            cageCutListAndNesting: false,
            tubeBendChart: false,
            jointCopeWrap: false,
            bracketDrawing: false,
            sheetAndRolling: false,
            signOffChecklist: false,
            [key]: true,
          };
          const before = warnings.length;
          buildWorkshopBuildPacketPdf(payload, single);
          if (warnings.length > before) {
            warnings[warnings.length - 1] = `[${u}:${key}] ${warnings[warnings.length - 1]}`;
          }
        }
      }
    } finally {
      console.log = origLog;
      console.warn = origWarn;
      console.error = origErr;
    }
    expect(warnings).toEqual([]);
  });
});
