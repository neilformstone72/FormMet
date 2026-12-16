import { describe, expect, it } from 'vitest';
import {
  buildBracketStepIgesString,
  buildCageStepIgesString,
  buildChassisGussetStepIgesString,
  buildJointStepIgesString,
  buildPanelFormingStepIgesString,
  buildRollingStepIgesString,
  buildSheetStepIgesString,
  buildShrinkStretchStepIgesString,
  buildSquareToRoundStepIgesString,
  buildTubeStepIgesString,
  buildWishboneJigStepIgesString,
} from '../stepIgesExporter';
import { calculateTubeBend } from '../tubeBendMath';
import { calculateCageAssembly } from '../cageAssemblyMath';
import { createDefaultCageInput } from '../cageTemplates';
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
  calculatePanelForming,
  createDefaultPanelFormingInput,
} from '../panelFormingMath';
import {
  calculateShrinkStretch,
  createDefaultShrinkStretchInput,
} from '../shrinkStretchMath';
import {
  calculateChassisGusset,
  calculateSquareToRound,
  calculateWishboneJig,
  createDefaultWorkshopFabState,
} from '../workshopFabMath';
import {
  BracketType,
  JointProfileInput,
  SheetBendInput,
  TubeBendInput,
  UnitSystem,
} from '../../types/engineering';

/** Strict ISO 10303-21 STEP AP214 structural & referential integrity validator */
function assertValidStepAp214(content: string, unit: UnitSystem) {
  expect(content).not.toContain('NaN');
  expect(content).not.toContain('Infinity');
  expect(content).not.toContain('undefined');

  const lines = content.trim().split('\n');
  expect(lines[0]).toBe('ISO-10303-21;');
  expect(lines[lines.length - 1]).toBe('END-ISO-10303-21;');
  expect(content).toContain("FILE_SCHEMA(('AUTOMOTIVE_DESIGN");
  expect(content).toContain('MANIFOLD_SOLID_BREP(');
  expect(content).toContain('CLOSED_SHELL(');

  if (unit === 'in') {
    expect(content).toContain("CONVERSION_BASED_UNIT('INCH'");
    expect(content).toContain('LENGTH_MEASURE(25.4)');
  } else {
    expect(content).toContain('SI_UNIT(.MILLI.,.METRE.)');
  }

  const dataStart = lines.indexOf('DATA;');
  const dataEnd = lines.lastIndexOf('ENDSEC;');
  expect(dataStart).toBeGreaterThan(0);
  expect(dataEnd).toBeGreaterThan(dataStart);

  const definedIds = new Set<number>();
  const dataLines = lines.slice(dataStart + 1, dataEnd);
  expect(dataLines.length).toBeGreaterThan(15);

  for (const line of dataLines) {
    const m = /^#(\d+)=.+;$/.exec(line);
    expect(m, `Invalid STEP entity line: ${line}`).not.toBeNull();
    definedIds.add(Number(m![1]));
  }

  // Verify zero dangling entity references across all DATA lines
  for (const line of dataLines) {
    const eqIdx = line.indexOf('=');
    const rhs = line.slice(eqIdx + 1);
    const refs = rhs.match(/#(\d+)/g) ?? [];
    for (const ref of refs) {
      const refId = Number(ref.slice(1));
      expect(
        definedIds.has(refId),
        `Dangling STEP reference ${ref} in line: ${line}`
      ).toBe(true);
    }
  }
}

/** Strict ANSI/USPRO IGES 5.3 80-column fixed-width format validator */
function assertValidIges53(content: string, unit: UnitSystem) {
  expect(content).not.toContain('NaN');
  expect(content).not.toContain('Infinity');
  expect(content).not.toContain('undefined');

  const lines = content.split('\n').filter((l) => l.length > 0);
  expect(lines.length).toBeGreaterThan(10);

  const counts = { S: 0, G: 0, D: 0, P: 0, T: 0 };
  const sectionOrder = ['S', 'G', 'D', 'P', 'T'] as const;
  let lastSecIdx = 0;

  for (const line of lines) {
    expect(
      line.length,
      `IGES line must be strictly 80 columns, got ${line.length}: "${line}"`
    ).toBe(80);
    const sec = line[72] as keyof typeof counts;
    const secIdx = sectionOrder.indexOf(sec);
    expect(secIdx, `Unexpected IGES section code "${sec}"`).toBeGreaterThanOrEqual(lastSecIdx);
    lastSecIdx = secIdx;

    counts[sec] += 1;
    const seq = Number(line.slice(73, 80).trim());
    expect(seq).toBe(counts[sec]);
  }

  expect(counts.S).toBeGreaterThanOrEqual(1);
  expect(counts.G).toBeGreaterThanOrEqual(1);
  expect(counts.D).toBeGreaterThanOrEqual(2);
  expect(counts.D % 2).toBe(0);
  expect(counts.P).toBeGreaterThanOrEqual(1);
  expect(counts.T).toBe(1);

  // Check Global section units
  const globalBlock = lines
    .filter((l) => l[72] === 'G')
    .map((l) => l.slice(0, 72))
    .join('');
  if (unit === 'in') {
    expect(globalBlock).toContain(',1,2HIN,');
  } else {
    expect(globalBlock).toContain(',2,2HMM,');
  }

  // Verify every P line points to a valid odd DE line number
  for (const pLine of lines.filter((l) => l[72] === 'P')) {
    const dePtr = Number(pLine.slice(65, 72).trim());
    expect(dePtr % 2).toBe(1);
    expect(dePtr).toBeGreaterThanOrEqual(1);
    expect(dePtr).toBeLessThanOrEqual(counts.D);
  }

  // Verify Terminate section counts match exact section line totals
  const termLine = lines[lines.length - 1];
  expect(termLine[72]).toBe('T');
  expect(Number(termLine.slice(1, 8).trim())).toBe(counts.S);
  expect(Number(termLine.slice(9, 16).trim())).toBe(counts.G);
  expect(Number(termLine.slice(17, 24).trim())).toBe(counts.D);
  expect(Number(termLine.slice(25, 32).trim())).toBe(counts.P);
}

describe('Native 3D STEP AP214 & IGES 5.3 CAD Exporter', () => {
  it('exports bent round 3D tube with analytical cylinders, tori, and hollow annular caps in STEP and IGES', () => {
    const tubeInput: TubeBendInput = {
      materialId: 'chromoly-4130',
      shape: 'round',
      outerDiameter: 44.45,
      widthPerp: 44.45,
      wallThickness: 2.54,
      centerlineRadius: 127,
      mandrelType: 'plug',
      bends: [
        { id: 'b1', straightBefore: 150, bendAngle: 90, rotationDeg: 0 },
        { id: 'b2', straightBefore: 200, bendAngle: 45, rotationDeg: 90 },
      ],
      trailingStraight: 120,
    };
    const res = calculateTubeBend(tubeInput, 'mm');

    const step = buildTubeStepIgesString(tubeInput, res, 'mm', 'step');
    expect(step.filename).toBe('tube-routing-3d.step');
    assertValidStepAp214(step.content, 'mm');
    expect(step.content).toContain('CYLINDRICAL_SURFACE(');
    expect(step.content).toContain('TOROIDAL_SURFACE(');
    expect(step.content).toContain('FACE_BOUND('); // Hollow inner bore annulus

    const iges = buildTubeStepIgesString(tubeInput, res, 'mm', 'iges');
    expect(iges.filename).toBe('tube-routing-3d.igs');
    assertValidIges53(iges.content, 'mm');
    expect(iges.content).toContain('128,'); // Exact NURBS cylinders & tori
    expect(iges.content).toContain('144,'); // Trimmed annular end caps
  });

  it('exports bent rectangular tube in inch units cleanly in STEP and IGES', () => {
    const rectInput: TubeBendInput = {
      materialId: 'mild-steel-a36',
      shape: 'rectangular',
      outerDiameter: 2.0,
      widthPerp: 1.0,
      wallThickness: 0.12,
      centerlineRadius: 6.0,
      mandrelType: 'plug',
      bends: [{ id: 'b1', straightBefore: 6.0, bendAngle: 90, rotationDeg: 0 }],
      trailingStraight: 6.0,
    };
    const res = calculateTubeBend(rectInput, 'in');

    const step = buildTubeStepIgesString(rectInput, res, 'in', 'step');
    assertValidStepAp214(step.content, 'in');

    const iges = buildTubeStepIgesString(rectInput, res, 'in', 'iges');
    assertValidIges53(iges.content, 'in');
  });

  it('exports full multi-body Rollcage Assembly with NEXT_ASSEMBLY_USAGE_OCCURRENCE in STEP and multi-level IGES', () => {
    const cageInput = createDefaultCageInput('mm');
    const cageResult = calculateCageAssembly(cageInput, 'mm');

    const step = buildCageStepIgesString(cageInput, cageResult, 'mm', 'step');
    expect(step.filename).toMatch(/-3d-assembly\.step$/);
    assertValidStepAp214(step.content, 'mm');
    expect(step.content).toContain('NEXT_ASSEMBLY_USAGE_OCCURRENCE(');
    expect(step.content).toContain('CYLINDRICAL_SURFACE(');
    expect(step.content).toContain('TOROIDAL_SURFACE(');

    const iges = buildCageStepIgesString(cageInput, cageResult, 'mm', 'iges');
    expect(iges.filename).toMatch(/-3d-assembly\.igs$/);
    assertValidIges53(iges.content, 'mm');
  });

  it('exports intersected tube joint assembly (coped branch + main header) in STEP and IGES', () => {
    const jointInput: JointProfileInput = {
      branch: {
        shape: 'round',
        height: 44.45,
        width: 44.45,
        wallThickness: 2.5,
        cornerRadius: 4,
        clockingDeg: 0,
      },
      main: {
        shape: 'round',
        height: 50.8,
        width: 50.8,
        wallThickness: 2.5,
        cornerRadius: 5,
        clockingDeg: 0,
      },
      intersectionAngleDeg: 60,
      lateralOffset: 0,
      rootGap: 0.5,
      cutMode: 'saddle',
      weldBevelDeg: 0,
      rootLand: 0.5,
      branchLength: 160,
      mainLength: 220,
    };
    const jointResult = calculateJointProfile(jointInput);

    const step = buildJointStepIgesString(jointInput, jointResult, 'mm', 'step');
    assertValidStepAp214(step.content, 'mm');
    expect(step.content).toContain('NEXT_ASSEMBLY_USAGE_OCCURRENCE(');
    expect(step.content).toContain('Coped_Branch_Tube');

    const iges = buildJointStepIgesString(jointInput, jointResult, 'mm', 'iges');
    assertValidIges53(iges.content, 'mm');
  });

  it('exports all 5 bracket & gusset types as valid 3D STEP solids with analytical bolt holes & bends and valid IGES', () => {
    const types: BracketType[] = [
      'clevis-u',
      'l-bracket',
      'tube-tab',
      'corner-gusset',
      'tube-saddle-gusset',
    ];

    for (const bracketType of types) {
      const base = createDefaultBracketInput('mm');
      const input = {
        ...base,
        bracketType,
        includeLighteningHole: true,
        includeFlangeLip: bracketType === 'corner-gusset',
      };
      const result = calculateBracketDesign(input, 'mm');

      const step = buildBracketStepIgesString(input, result, 'mm', 'step');
      expect(step.filename).toBe(`bracket-${bracketType}-3d.step`);
      assertValidStepAp214(step.content, 'mm');

      if (bracketType === 'clevis-u' || bracketType === 'l-bracket' || bracketType === 'tube-tab') {
        expect(step.content).toContain('CYLINDRICAL_SURFACE(');
        expect(step.content).toContain('FACE_BOUND(');
      }

      const iges = buildBracketStepIgesString(input, result, 'mm', 'iges');
      expect(iges.filename).toBe(`bracket-${bracketType}-3d.igs`);
      assertValidIges53(iges.content, 'mm');
      expect(iges.content).toContain('144,'); // Trimmed planar surfaces
    }
  });

  it('exports folded multi-bend sheet metal (up + down bends) in mm and in units as valid STEP AP214 and IGES 5.3', () => {
    const sheetMm: SheetBendInput = {
      materialId: 'mild-steel-a36',
      customUtsMPa: 400,
      customYieldMPa: 250,
      customModulusGPa: 200,
      thickness: 2.0,
      insideRadius: 3.0,
      bendWidth: 160,
      process: 'air',
      kFactorMode: 'auto',
      manualKFactor: 0.42,
      vDieOpening: 16,
      autoVDie: true,
      dimensionRef: 'outside',
      flanges: [
        { id: 'f1', length: 45, bendAngle: 90, direction: 'up' },
        { id: 'f2', length: 90, bendAngle: 75, direction: 'down' },
        { id: 'f3', length: 40, bendAngle: 0, direction: 'up' },
      ],
    };
    const resMm = calculateSheetBend(sheetMm, 'mm');

    const stepMm = buildSheetStepIgesString(sheetMm, resMm, 'mm', 'step');
    expect(stepMm.filename).toBe('sheet-formed-2bends-3d.step');
    assertValidStepAp214(stepMm.content, 'mm');
    expect(stepMm.content).toContain('CYLINDRICAL_SURFACE(');
    expect(stepMm.content).toContain('PLANE(');

    const igesMm = buildSheetStepIgesString(sheetMm, resMm, 'mm', 'iges');
    expect(igesMm.filename).toBe('sheet-formed-2bends-3d.igs');
    assertValidIges53(igesMm.content, 'mm');
    expect(igesMm.content).toContain('128,');
    expect(igesMm.content).toContain('110,');

    const sheetIn: SheetBendInput = {
      ...sheetMm,
      thickness: 0.08,
      insideRadius: 0.125,
      bendWidth: 6.0,
      vDieOpening: 0.625,
      flanges: [
        { id: 'f1', length: 2.0, bendAngle: 90, direction: 'up' },
        { id: 'f2', length: 4.0, bendAngle: 90, direction: 'up' },
        { id: 'f3', length: 2.0, bendAngle: 0, direction: 'up' },
      ],
    };
    const resIn = calculateSheetBend(sheetIn, 'in');

    const stepIn = buildSheetStepIgesString(sheetIn, resIn, 'in', 'step');
    assertValidStepAp214(stepIn.content, 'in');
    expect(stepIn.content).toContain('CYLINDRICAL_SURFACE(');

    const igesIn = buildSheetStepIgesString(sheetIn, resIn, 'in', 'iges');
    assertValidIges53(igesIn.content, 'in');
  });

  it('exports rolled cylinder (closed & open root gap), partial arc segment, and conical reducer in STEP AP214 and IGES 5.3', () => {
    // 1) Closed 360-deg rolled cylinder (0 root gap)
    const closedCyl = {
      ...createDefaultPlateRollInput('mm'),
      profileType: 'cylinder' as const,
      weldRootGap: 0,
    };
    const closedRes = calculatePlateRoll(closedCyl, 'mm');
    const closedStep = buildRollingStepIgesString(closedCyl, closedRes, 'mm', 'step');
    expect(closedStep.filename).toBe('rolled-cylinder-3d.step');
    assertValidStepAp214(closedStep.content, 'mm');
    expect(closedStep.content).toContain('CYLINDRICAL_SURFACE(');
    expect(closedStep.content).toContain('FACE_BOUND(');

    const closedIges = buildRollingStepIgesString(closedCyl, closedRes, 'mm', 'iges');
    expect(closedIges.filename).toBe('rolled-cylinder-3d.igs');
    assertValidIges53(closedIges.content, 'mm');
    expect(closedIges.content).toContain('128,');

    // 2) Open-seam rolled cylinder with weld root gap
    const openCyl = {
      ...createDefaultPlateRollInput('mm'),
      profileType: 'cylinder' as const,
      weldRootGap: 2.0,
    };
    const openRes = calculatePlateRoll(openCyl, 'mm');
    const openStep = buildRollingStepIgesString(openCyl, openRes, 'mm', 'step');
    assertValidStepAp214(openStep.content, 'mm');
    expect(openStep.content).toContain('CYLINDRICAL_SURFACE(');

    const openIges = buildRollingStepIgesString(openCyl, openRes, 'mm', 'iges');
    assertValidIges53(openIges.content, 'mm');

    // 3) Partial arc segment (180 deg) in inch units
    const arcIn = {
      ...createDefaultPlateRollInput('in'),
      profileType: 'arc-segment' as const,
      sweepAngleDeg: 180,
    };
    const arcRes = calculatePlateRoll(arcIn, 'in');
    const arcStep = buildRollingStepIgesString(arcIn, arcRes, 'in', 'step');
    expect(arcStep.filename).toBe('rolled-arc-segment-3d.step');
    assertValidStepAp214(arcStep.content, 'in');
    expect(arcStep.content).toContain('CYLINDRICAL_SURFACE(');

    const arcIges = buildRollingStepIgesString(arcIn, arcRes, 'in', 'iges');
    expect(arcIges.filename).toBe('rolled-arc-segment-3d.igs');
    assertValidIges53(arcIges.content, 'in');

    // 4) Conical reducer frustum (tapering cone with analytical CONICAL_SURFACE)
    const coneMm = {
      ...createDefaultPlateRollInput('mm'),
      profileType: 'cone' as const,
      targetDiameter: 120,
      smallEndDiameter: 65,
      length: 180,
      weldRootGap: 1.5,
    };
    const coneRes = calculatePlateRoll(coneMm, 'mm');
    const coneStep = buildRollingStepIgesString(coneMm, coneRes, 'mm', 'step');
    expect(coneStep.filename).toBe('rolled-cone-3d.step');
    assertValidStepAp214(coneStep.content, 'mm');
    expect(coneStep.content).toContain('CONICAL_SURFACE(');

    const coneIges = buildRollingStepIgesString(coneMm, coneRes, 'mm', 'iges');
    expect(coneIges.filename).toBe('rolled-cone-3d.igs');
    assertValidIges53(coneIges.content, 'mm');
    expect(coneIges.content).toContain('128,');
  });

  it('exports panel forming (bead-roll, dimple-die, joggle-lap) in valid STEP AP214 and IGES 5.3 across mm and in', () => {
    for (const mode of ['bead-roll', 'dimple-die', 'joggle-lap'] as const) {
      const unit: UnitSystem = mode === 'dimple-die' ? 'in' : 'mm';
      const input = { ...createDefaultPanelFormingInput(unit), mode };
      const res = calculatePanelForming(input, unit);

      const step = buildPanelFormingStepIgesString(input, res, unit, 'step');
      expect(step.filename).toBe(`panel-${mode}-3d.step`);
      assertValidStepAp214(step.content, unit);
      if (mode === 'dimple-die') {
        expect(step.content).toContain('CONICAL_SURFACE(');
        expect(step.content).toContain('CYLINDRICAL_SURFACE(');
      }

      const iges = buildPanelFormingStepIgesString(input, res, unit, 'iges');
      expect(iges.filename).toBe(`panel-${mode}-3d.igs`);
      assertValidIges53(iges.content, unit);
    }
  });

  it('exports curved shrink & stretch profiles (L-angle & U-channel S-curve) in valid STEP AP214 and IGES 5.3', () => {
    const lAngleIn = { ...createDefaultShrinkStretchInput('in'), mode: 'shrink' as const, sectionType: 'l-angle' as const };
    const lRes = calculateShrinkStretch(lAngleIn, 'in');
    assertValidStepAp214(buildShrinkStretchStepIgesString(lAngleIn, lRes, 'in', 'step').content, 'in');
    assertValidIges53(buildShrinkStretchStepIgesString(lAngleIn, lRes, 'in', 'iges').content, 'in');

    const uCurveMm = {
      ...createDefaultShrinkStretchInput('mm'),
      mode: 's-curve' as const,
      sectionType: 'u-channel' as const,
    };
    const uRes = calculateShrinkStretch(uCurveMm, 'mm');
    const step = buildShrinkStretchStepIgesString(uCurveMm, uRes, 'mm', 'step');
    expect(step.filename).toContain('shrink-stretch-u-channel-s-curve-3d.step');
    assertValidStepAp214(step.content, 'mm');
    assertValidIges53(buildShrinkStretchStepIgesString(uCurveMm, uRes, 'mm', 'iges').content, 'mm');
  });

  it('exports Wishbone Jig, Square-to-Round transition, and Chassis Gusset in valid STEP AP214 and IGES 5.3', () => {
    const fab = createDefaultWorkshopFabState();

    // 1. Wishbone & 4-Link Jig (a-arm + straight-link)
    for (const mode of ['a-arm-wishbone', 'straight-link'] as const) {
      const wInput = { ...fab.wishbone, mode };
      const wRes = calculateWishboneJig(wInput);
      const unit: UnitSystem = mode === 'straight-link' ? 'in' : 'mm';
      const wStep = buildWishboneJigStepIgesString(wInput, wRes, unit, 'step');
      assertValidStepAp214(wStep.content, unit);
      expect(wStep.content).toContain('CYLINDRICAL_SURFACE(');
      assertValidIges53(buildWishboneJigStepIgesString(wInput, wRes, unit, 'iges').content, unit);
    }

    // 2. Square-to-Round (two halves + single wrap)
    for (const splitTwoHalves of [true, false]) {
      const sInput = { ...fab.squareToRound, splitTwoHalves };
      const sRes = calculateSquareToRound(sInput);
      const unit: UnitSystem = splitTwoHalves ? 'mm' : 'in';
      const sStep = buildSquareToRoundStepIgesString(sInput, sRes, unit, 'step');
      assertValidStepAp214(sStep.content, unit);
      assertValidIges53(buildSquareToRoundStepIgesString(sInput, sRes, unit, 'iges').content, unit);
    }

    // 3. Chassis Gusset (flat + 90-deg stiffening flange)
    for (const addStiffeningFlange of [false, true]) {
      const gInput = { ...fab.gusset, addStiffeningFlange };
      const gRes = calculateChassisGusset(gInput);
      const unit: UnitSystem = addStiffeningFlange ? 'in' : 'mm';
      const gStep = buildChassisGussetStepIgesString(gInput, gRes, unit, 'step');
      assertValidStepAp214(gStep.content, unit);
      expect(gStep.content).toContain('CYLINDRICAL_SURFACE(');
      assertValidIges53(buildChassisGussetStepIgesString(gInput, gRes, unit, 'iges').content, unit);
    }
  });
});
