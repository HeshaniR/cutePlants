import { describe, expect, it } from 'vitest';
import {
  buildSalesCsvString,
  buildSuppliesCsvString,
  escapeCsv,
  parseBackupJson,
} from './export';
import { createSampleDataset } from '../data/sampleData';
import { DEFAULT_SETTINGS } from '../db/storage';

describe('escapeCsv', () => {
  it('escapes commas, double quotes, and newlines', () => {
    expect(escapeCsv('Simple')).toBe('Simple');
    expect(escapeCsv('Clay Pot, 6-inch')).toBe('"Clay Pot, 6-inch"');
    expect(escapeCsv('6" Terracotta')).toBe('"6"" Terracotta"');
    expect(escapeCsv('Line1\nLine2')).toBe('"Line1\nLine2"');
    expect(escapeCsv(undefined)).toBe('');
  });
});

describe('CSV export builders', () => {
  it('builds sales CSV with dynamic helper shares breakdown', () => {
    const sample = createSampleDataset();
    const csv = buildSalesCsvString(sample.plants);
    const lines = csv.split('\n');

    expect(lines.length).toBe(sample.plants.length + 1);
    expect(lines[0]).toContain('Helper Shares Breakdown');
    expect(csv).toContain('Golden Snake Plant');
    expect(csv).toContain('Kamala (Planter): 150');
    expect(csv).toContain('Mala (Sales): 250');
  });

  it('builds supplies CSV with all supply entries', () => {
    const sample = createSampleDataset();
    const csv = buildSuppliesCsvString(sample.supplies);
    const lines = csv.split('\n');

    expect(lines.length).toBe(sample.supplies.length + 1);
    expect(lines[0]).toBe('Date,Category,Item Name,Quantity,Unit,Unit Cost,Total Cost,Notes');
    expect(csv).toContain('6-inch Clay Terracotta Pots');
  });
});

describe('parseBackupJson (v2 & legacy v1 migration)', () => {
  it('parses a v2 backup payload cleanly', async () => {
    const sample = createSampleDataset();
    const raw = JSON.stringify({
      version: 2,
      settings: DEFAULT_SETTINGS,
      helpers: sample.helpers,
      plants: sample.plants,
      supplies: sample.supplies,
      payouts: [],
    });

    const parsed = await parseBackupJson({ text: async () => raw });
    expect(parsed.helpers).toHaveLength(2);
    expect(parsed.plants).toHaveLength(sample.plants.length);
    expect(parsed.supplies).toHaveLength(sample.supplies.length);
  });

  it('automatically migrates a legacy v1 backup (fixed planter/sales fields) to v2 helpers', async () => {
    const legacyV1 = {
      version: 1,
      settings: {
        businessName: 'My Old Nursery',
        currencySymbol: 'Rs.',
        planterName: 'Sunitha',
        salesHelperName: 'Champa',
        defaultPlanterFee: 175,
        defaultSalesCommissionPercent: 15,
        commissionBasis: 'profit_after_materials_and_planter',
        planterEarnsOn: 'sold',
      },
      plants: [
        {
          id: 'plt_old_1',
          name: 'Orchid',
          category: 'Flowering',
          potSize: 'Medium',
          listingPrice: 2000,
          materials: { potCost: 300, basePlantCost: 500, otherCost: 0 },
          pottedByPlanter: true,
          planterFee: 175,
          status: 'sold',
          pottedDate: '2026-04-01',
          createdAt: 100,
          sale: {
            soldAt: '2026-04-02',
            soldTimestamp: 200,
            salePrice: 2000,
            broughtBySalesHelper: true,
            salesCommissionPercent: 15,
            salesCommissionBasis: 'profit_after_materials_and_planter',
            salesHelperEarned: 154,
            planterEarned: 175,
            materialReimbursement: 800,
            ownerNetProfit: 871,
          },
        },
      ],
      supplies: [],
      payouts: [
        {
          id: 'pay_old_1',
          role: 'sales',
          amount: 100,
          date: '2026-04-03',
          createdAt: 300,
        },
      ],
    };

    const parsed = await parseBackupJson({ text: async () => JSON.stringify(legacyV1) });
    expect(parsed.helpers.map((h) => h.name)).toEqual(['Sunitha', 'Champa']);
    expect(parsed.plants[0].pottingHelpers[0].helperName).toBe('Sunitha');
    expect(parsed.plants[0].sale?.helperShares).toHaveLength(2);
    expect(parsed.plants[0].sale?.totalHelperShares).toBe(329);
    expect(parsed.payouts[0].helperName).toBe('Champa');
  });

  it('throws a friendly error for invalid backup structure', async () => {
    await expect(
      parseBackupJson({ text: async () => JSON.stringify({ hello: 'world' }) }),
    ).rejects.toThrow('valid CutePlants backup');
  });

  it('throws on malformed JSON', async () => {
    await expect(parseBackupJson({ text: async () => '{bad json' })).rejects.toThrow();
  });
});

describe('createSampleDataset accounting integrity', () => {
  it('ensures every sold sample plant balances salePrice = materials + totalHelperShares + ownerNetProfit', () => {
    const sample = createSampleDataset();
    const sold = sample.plants.filter((p) => p.status === 'sold');
    expect(sold.length).toBeGreaterThan(0);

    for (const plant of sold) {
      expect(plant.sale).toBeDefined();
      const s = plant.sale!;
      expect(s.materialReimbursement + s.totalHelperShares + s.ownerNetProfit).toBe(s.salePrice);
    }
  });
});
