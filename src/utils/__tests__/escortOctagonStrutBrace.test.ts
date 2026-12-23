import { describe, expect, it } from 'vitest';
import {
  buildEscortStrutBraceItems,
  createDefaultCageInput,
  switchEscortStrutBrace,
} from '../cageTemplates';
import { calculateCageAssembly } from '../cageAssemblyMath';
import {
  calculateVehicleClearance,
  getDefaultVehicleForTemplate,
} from '../vehicleWireframes';

describe('Escort Mk2 Octagon Clearance Strut Brace', () => {
  it('generates exact regular-octagon geometry with 145 mm sides, 656 mm centreline, and 17.3 mm bonnet clearance', () => {
    const items = buildEscortStrutBraceItems(1400, 'mm', 'octagon');
    expect(items.nodes).toHaveLength(10); // OCT_ML, OCT_MR + OCT1..OCT8
    expect(items.members).toHaveLength(6); // SB1, SB1_R + 4 triangulated riser legs

    const byId = new Map(items.nodes.map((n) => [n.id, n]));
    const oct1 = byId.get('OCT1')!;
    const oct2 = byId.get('OCT2')!;
    const oct3 = byId.get('OCT3')!;

    const flatSide = Math.hypot(oct2.x - oct1.x, oct2.y - oct1.y);
    const diagSide = Math.hypot(oct3.x - oct2.x, oct3.y - oct2.y);
    expect(flatSide).toBeCloseTo(145.0, 0);
    expect(diagSide).toBeCloseTo(145.0, 0);

    // Height & clearances for 1" (25.4 mm) OD tube
    expect(oct1.z).toBeCloseTo(656.0, 1);
    const tubeBottomMm = oct1.z - 25.4 / 2;
    const tubeTopMm = oct1.z + 25.4 / 2;
    expect(tubeBottomMm).toBeCloseTo(643.3, 1);
    expect(686.0 - tubeTopMm).toBeCloseTo(17.3, 1);
  });

  it('switches cleanly straight <-> octagon while preserving exact 910.0 mm STL<->STR span', () => {
    const base = createDefaultCageInput('mm');
    expect(base.escortStrutBrace).toBe('straight');

    const toOct = switchEscortStrutBrace(base.nodes, base.members, 'octagon', 'mm', base.dimensions);
    expect(toOct.escortStrutBrace).toBe('octagon');
    expect(toOct.nodes.some((n) => n.id === 'OCT1')).toBe(true);
    expect(toOct.members.filter((m) => m.id === 'es15' || m.id.startsWith('es15_'))).toHaveLength(6);

    const stl = toOct.nodes.find((n) => n.id === 'STL')!;
    const str = toOct.nodes.find((n) => n.id === 'STR')!;
    expect(Math.abs(stl.y - str.y)).toBeCloseTo(910.0, 1);

    const backStraight = switchEscortStrutBrace(
      toOct.nodes,
      toOct.members,
      'straight',
      'mm',
      base.dimensions
    );
    expect(backStraight.escortStrutBrace).toBe('straight');
    expect(backStraight.nodes.some((n) => n.id.startsWith('OCT'))).toBe(false);
    expect(backStraight.members.filter((m) => m.id === 'es15' || m.id.startsWith('es15_'))).toHaveLength(1);
  });

  it('clears the LS2 intake plenum and opens Pinto OHC clearance in packaging checks', () => {
    const base = createDefaultCageInput('mm');
    const model = getDefaultVehicleForTemplate('escort-gr4');
    const oct = switchEscortStrutBrace(base.nodes, base.members, 'octagon', 'mm', base.dimensions);

    const lsStraight = calculateCageAssembly(
      { ...base, escortEnginePreset: 'gm-ls-60-t5' },
      'mm'
    );
    const lsOct = calculateCageAssembly(
      { ...base, nodes: oct.nodes, members: oct.members, escortStrutBrace: 'octagon', escortEnginePreset: 'gm-ls-60-t5' },
      'mm'
    );

    const reportStraight = calculateVehicleClearance(
      model,
      base.dimensions,
      lsStraight.members,
      1.0,
      'mm',
      { isEscortPrep: true, escortEnginePreset: 'gm-ls-60-t5' }
    );
    const reportOct = calculateVehicleClearance(
      model,
      base.dimensions,
      lsOct.members,
      1.0,
      'mm',
      { isEscortPrep: true, escortEnginePreset: 'gm-ls-60-t5' }
    );

    const lsZoneStraight = reportStraight.zones.find((z) => z.zone.includes('LS2 Intake'));
    const lsZoneOct = reportOct.zones.find((z) => z.zone.includes('LS2 Intake'));
    expect(lsZoneStraight?.status).toBe('interference');
    expect(lsZoneStraight?.clearanceMm).toBeLessThan(0);
    expect(lsZoneOct?.status).toBe('tight');
    expect(lsZoneOct?.clearanceMm).toBeCloseTo(13.3, 1);

    const pintoOct = calculateVehicleClearance(
      model,
      base.dimensions,
      lsOct.members,
      1.0,
      'mm',
      { isEscortPrep: true, escortEnginePreset: 'ford-pinto-t9' }
    );
    const pintoZone = pintoOct.zones.find((z) => z.zone.includes('Pinto OHC'));
    expect(pintoZone?.status).toBe('clear');
    expect(pintoZone?.clearanceMm).toBeCloseTo(103.3, 1);
  });
});
