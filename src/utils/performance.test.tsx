import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildHelperLedger, buildSaleRecord, calculateSaleSplit } from './profit';
import { buildSalesCsvString, buildSuppliesCsvString } from './export';
import * as storage from '../db/storage';
import { Helper, HelperPayout, PlantItem, SupplyExpense } from '../types';
import App from '../App';

function generateLargeDataset(plantCount = 1000, helperCount = 50, supplyCount = 500) {
  const helpers: Helper[] = Array.from({ length: helperCount }, (_, i) => ({
    id: `h_${i}`,
    name: `Helper ${i}`,
    roleLabel: i % 2 === 0 ? 'Planter' : 'Sales',
    stage: i % 2 === 0 ? 'potting' : 'sale',
    payType: i % 2 === 0 ? 'fixed' : 'percent',
    defaultRate: i % 2 === 0 ? 150 : 15,
    active: i < helperCount - 5,
    createdAt: i + 1,
  }));

  const plants: PlantItem[] = Array.from({ length: plantCount }, (_, i) => {
    const planter = helpers[(i * 2) % helperCount];
    const salesH = helpers[(i * 2 + 1) % helperCount];
    const materials = { potCost: 250, basePlantCost: 200, otherCost: 0 };
    const pottingAlloc = {
      helperId: planter.id,
      helperName: planter.name,
      roleLabel: planter.roleLabel,
      stage: 'potting' as const,
      payType: 'fixed' as const,
      rate: 150,
      amount: 150,
    };

    const isSold = i % 5 !== 0; // 80% sold
    const plant: PlantItem = {
      id: `plt_${i}`,
      name: `Nursery Plant #${i}`,
      category: 'Indoor',
      potSize: 'Medium',
      listingPrice: 1800,
      materials,
      pottingHelpers: [pottingAlloc],
      status: isSold ? 'sold' : 'available',
      pottedDate: '2026-05-10',
      createdAt: 1000 + i,
    };

    if (isSold) {
      plant.sale = buildSaleRecord({
        soldAt: '2026-05-15',
        salePrice: 1800,
        materials,
        helpers: [
          pottingAlloc,
          {
            helperId: salesH.id,
            helperName: salesH.name,
            roleLabel: salesH.roleLabel,
            stage: 'sale',
            payType: 'percent',
            rate: 15,
          },
        ],
        commissionBasis: 'profit_after_materials_and_fixed',
      });
    }
    return plant;
  });

  const supplies: SupplyExpense[] = Array.from({ length: supplyCount }, (_, i) => ({
    id: `sup_${i}`,
    category: i % 2 === 0 ? 'compost' : 'pot',
    name: `Supply Batch ${i}`,
    quantity: 10,
    unitLabel: i % 2 === 0 ? 'bags' : 'pots',
    totalCost: 2500,
    unitCost: 250,
    date: '2026-05-01',
    createdAt: 1000 + i,
  }));

  const payouts: HelperPayout[] = Array.from({ length: 500 }, (_, i) => ({
    id: `pay_${i}`,
    helperId: helpers[i % helperCount].id,
    helperName: helpers[i % helperCount].name,
    amount: 500,
    date: '2026-05-20',
    createdAt: 1000 + i,
  }));

  return { helpers, plants, supplies, payouts };
}

describe('Performance Benchmarks (Large Nursery Scale)', () => {
  const dataset = generateLargeDataset(1000, 50, 500);

  it('computes helper ledger for 1,000 plants, 50 helpers, and 500 payouts in under 100ms', () => {
    const start = performance.now();
    const ledger = buildHelperLedger(
      dataset.helpers,
      dataset.plants,
      dataset.payouts,
      storage.DEFAULT_SETTINGS,
    );
    const elapsed = performance.now() - start;

    expect(ledger.length).toBeGreaterThanOrEqual(45);
    expect(elapsed).toBeLessThan(100);
  });

  it('executes 2,000 multi-helper sale profit splits in under 100ms', () => {
    const start = performance.now();
    for (let i = 0; i < 2000; i++) {
      calculateSaleSplit({
        salePrice: 2000,
        materials: { potCost: 250, basePlantCost: 200, otherCost: 0 },
        helpers: [
          {
            helperId: 'h1',
            helperName: 'Kamala',
            roleLabel: 'Planter',
            stage: 'potting',
            payType: 'fixed',
            rate: 150,
          },
          {
            helperId: 'h2',
            helperName: 'Mala',
            roleLabel: 'Sales',
            stage: 'sale',
            payType: 'percent',
            rate: 20,
          },
          {
            helperId: 'h3',
            helperName: 'Nimal',
            roleLabel: 'Delivery',
            stage: 'sale',
            payType: 'fixed',
            rate: 200,
          },
        ],
        commissionBasis: 'profit_after_materials_and_fixed',
      });
    }
    const elapsed = performance.now() - start;
    expect(elapsed).toBeLessThan(100);
  });

  it('normalizes and sanitizes 1,000 plants + 500 supplies + 500 payouts in under 250ms', () => {
    const start = performance.now();
    const normalized = storage.normalizeDataset({
      helpers: dataset.helpers,
      plants: dataset.plants,
      supplies: dataset.supplies,
      payouts: dataset.payouts,
      settings: storage.DEFAULT_SETTINGS as unknown as Record<string, unknown>,
    });
    const elapsed = performance.now() - start;

    expect(normalized.plants).toHaveLength(1000);
    expect(normalized.supplies).toHaveLength(500);
    expect(elapsed).toBeLessThan(250);
  });

  it('exports 1,000 plants and 500 supplies to CSV in under 200ms', () => {
    const start = performance.now();
    const plantsCsv = buildSalesCsvString(dataset.plants);
    const suppliesCsv = buildSuppliesCsvString(dataset.supplies);
    const elapsed = performance.now() - start;

    expect(plantsCsv.split('\n')).toHaveLength(1001);
    expect(suppliesCsv.split('\n')).toHaveLength(501);
    expect(elapsed).toBeLessThan(200);
  });

  it('performs O(1) incremental state updates without re-reading the entire IndexedDB on every write', async () => {
    await storage.replaceAllData({
      plants: [],
      supplies: [],
      payouts: [],
      helpers: storage.createDefaultHelpers(),
      settings: storage.DEFAULT_SETTINGS,
    });

    const loadSpy = vi.spyOn(storage, 'loadAllData');
    const user = userEvent.setup();

    render(<App />);
    await screen.findByText(/Welcome to CutePlants Nursery/i);

    // Initial mount loads DB once
    expect(loadSpy).toHaveBeenCalledTimes(1);

    // Adding a new plant updates state incrementally without calling loadAllData again
    await user.click(screen.getByRole('button', { name: /Capture new plant/i }));
    await screen.findByText(/Capture New Plant/i);
    await user.type(screen.getByPlaceholderText(/Golden Snake Plant/i), 'Fast Bonsai');
    await user.type(screen.getByPlaceholderText('1500'), '2500');
    await user.click(screen.getByRole('button', { name: /Add Plant to Nursery/i }));

    expect(await screen.findByText('Fast Bonsai')).toBeInTheDocument();
    expect(loadSpy).toHaveBeenCalledTimes(1);

    loadSpy.mockRestore();
  });
});
