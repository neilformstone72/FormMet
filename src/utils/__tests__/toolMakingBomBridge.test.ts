import { describe, expect, it } from 'vitest';
import {
  buildQuoteItemsFromToolBom,
  extractToolBom1DCuts,
  extractToolBom2DPlates,
  formatDualStockEquivalent,
} from '../toolMakingBomBridge';
import { calculateToolMaking, createDefaultToolMakingInput } from '../toolMakingMath';
import { getDefaultExtendedParams } from '../toolMakingExtendedMath';

describe('toolMakingBomBridge', () => {
  it('extracts 1D linear cuts from Vehicle Rotisserie and 2D plates from Cartridge C-Frame BOM', () => {
    const rotisserieInput = {
      ...createDefaultToolMakingInput('mm'),
      toolId: 'vehicle-rotisserie' as const,
      extParams: getDefaultExtendedParams('vehicle-rotisserie', 'mm'),
    };
    const rotisserieResult = calculateToolMaking(rotisserieInput, 'mm');
    const linearCuts = extractToolBom1DCuts(rotisserieInput, rotisserieResult, 'mm');
    expect(linearCuts.length).toBeGreaterThan(0);
    expect(linearCuts.every((c) => c.lengthMm >= 50 && c.qty >= 1)).toBe(true);

    const cFrameInput = createDefaultToolMakingInput('mm');
    const cFrameResult = calculateToolMaking(cFrameInput, 'mm');
    const plateParts = extractToolBom2DPlates(cFrameInput, cFrameResult, 'mm');
    const quoteItems = buildQuoteItemsFromToolBom(cFrameResult);

    expect(plateParts.length).toBeGreaterThan(0);
    expect(plateParts.every((p) => p.widthMm >= 20 && p.heightMm >= 20)).toBe(true);
    expect(quoteItems).toHaveLength(cFrameResult.bom.length);
    expect(quoteItems.every((q) => typeof q.unitWeightKg === 'number')).toBe(true);
  });

  it('formats UK metric -> US imperial and US imperial -> UK metric dual stock equivalents', () => {
    const usEquiv = formatDualStockEquivalent(
      {
        itemNo: 1,
        partName: 'Upright Mast',
        qty: 2,
        material: '100×50×5 mm RHS S355',
        rawStockSize: '2× 1380 mm',
        finishedSize: '1380 mm',
        toleranceSpec: '±1 mm',
        notes: '',
      },
      'mm'
    );
    expect(usEquiv).toContain('US equiv:');
    expect(usEquiv).toContain('4"×2"');

    const ukEquiv = formatDualStockEquivalent(
      {
        itemNo: 2,
        partName: 'Cheek Plate',
        qty: 2,
        material: '12 mm Mild Steel Plate',
        rawStockSize: '300 × 200 mm',
        finishedSize: '280 × 190 mm',
        toleranceSpec: '±0.5 mm',
        notes: '',
      },
      'in'
    );
    expect(ukEquiv).toContain('UK/Metric equiv:');
    expect(ukEquiv).toContain('12 mm');
  });
});
