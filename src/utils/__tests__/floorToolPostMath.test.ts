import { describe, expect, it } from 'vitest';
import {
  applyToolPresetToPostInput,
  buildToolPostPlateDxf,
  buildToolPostPlateHtml,
  calculateFloorToolPost,
  createDefaultFloorToolPostInput,
} from '../floorToolPostMath';
import {
  calculateToolMaking,
  createDefaultToolMakingInput,
  selectToolMakingTool,
} from '../toolMakingMath';

describe('floorToolPostMath (Concrete-Anchored Quick-Change Floor Tool Post)', () => {
  it('computes exact SHS 100x100x6 section properties, Von Mises safety factor, and anchor tension for 150 mm vice', () => {
    const inp = createDefaultFloorToolPostInput();
    const res = calculateFloorToolPost(inp, 'mm');

    // Exact hollow square I = (100^4 - 88^4) / 12 = (100,000,000 - 59,969,536) / 12 = 3,335,872 mm^4
    expect(res.momentOfInertiaMm4).toBeCloseTo(3335872, -1);
    expect(res.sectionModulusMm3).toBeCloseTo(3335872 / 50, -1);
    expect(res.columnSafetyFactor).toBeGreaterThan(3);
    expect(res.tipDeflectionMm).toBeLessThan(1.5);
    expect(res.anchorSteelHoleMm).toBe(17.5); // ISO 273 medium clearance for M16
    expect(res.anchorConcreteHoleMm).toBe(16);
    expect(res.plateSwapSummary.length).toBe(5);
  });

  it('captures high Bredt-Batho twisting torque on rotary tube bender preset vs circular CHS section', () => {
    const shsBender = applyToolPresetToPostInput(
      createDefaultFloorToolPostInput(),
      'tube-bender-rotary'
    );
    const resShs = calculateFloorToolPost(shsBender, 'mm');
    // 1100 N * 1.15 m = 1265 N*m
    expect(resShs.torsionTorqueNm).toBeCloseTo(1265, 0);
    expect(resShs.columnTorsionStressMpa).toBeGreaterThan(10);

    // 5" Sch40 CHS pipe (~Ø139.7x6.55) has much higher polar J and stiffness
    const chsBender = { ...shsBender, columnSectionId: 'chs-139x6' as const };
    const resChs = calculateFloorToolPost(chsBender, 'mm');
    expect(resChs.postTwistDeg).toBeLessThan(resShs.postTwistDeg);
  });

  it('flags tight receiver socket weld-seam clearance and validates 8-bolt anchor tension reduction', () => {
    const tightReceiver = {
      ...createDefaultFloorToolPostInput(),
      headStyle: 'receiver-socket' as const,
      receiverOuterMm: 70,
      receiverWallMm: 5,
      insertOuterMm: 60, // 70 - 10 - 60 = 0 mm gap!
    };
    const resTight = calculateFloorToolPost(tightReceiver, 'mm');
    expect(resTight.receiverClearanceMm).toBe(0);
    expect(resTight.warnings.some((w) => w.includes('weld seams'))).toBe(true);

    // 8-bolt pattern puts 3 bolts on the tension row instead of 2 -> 2/3 tension per bolt
    const fourBolt = calculateFloorToolPost(
      applyToolPresetToPostInput(createDefaultFloorToolPostInput(), 'bench-shear-300'),
      'mm'
    );
    const eightBolt = calculateFloorToolPost(
      {
        ...applyToolPresetToPostInput(createDefaultFloorToolPostInput(), 'bench-shear-300'),
        anchorPattern: '8-bolt',
      },
      'mm'
    );
    expect(eightBolt.peakAnchorTensionKN).toBeLessThan(fourBolt.peakAnchorTensionKN);
  });

  it('generates valid 1:1 DXF and HTML drill templates for baseplate, head flange, and individual tool plates', () => {
    const inp = applyToolPresetToPostInput(createDefaultFloorToolPostInput(), 'slip-ring-roller');
    const res = calculateFloorToolPost(inp, 'mm');

    const swapDxf = buildToolPostPlateDxf(inp, res, 'tool-swap-plate');
    expect(swapDxf).toContain('TOOL_HOLES');
    expect(swapDxf).toContain('QUICK_HEAD');
    expect(swapDxf).toContain('DOWELS');

    const baseDxf = buildToolPostPlateDxf(inp, res, 'baseplate');
    expect(baseDxf).toContain('ANCHOR_HOLES');
    expect(baseDxf).toContain('SCRIBE_REF');

    const html = buildToolPostPlateHtml(inp, res, 'tool-swap-plate');
    expect(html).toContain('SCALE CHECK: 50.0 mm EXACT');
    expect(html).toContain('Slip Roll');

    // Verify toolMakingMath dispatcher wiring
    const tmIn = selectToolMakingTool(
      createDefaultToolMakingInput('mm'),
      'floor-tool-post',
      'mm'
    );
    const tmRes = calculateToolMaking(tmIn, 'mm');
    expect(tmRes.toolId).toBe('floor-tool-post');
    expect(tmRes.bom.length).toBeGreaterThanOrEqual(5);
  });
});
