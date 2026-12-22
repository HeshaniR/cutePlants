import { describe, expect, it } from 'vitest';
import {
  buildHelperLedger,
  buildSaleRecord,
  calculateBusinessNetProfit,
  calculateSaleSplit,
  getBulkSuppliesTotal,
  getMaterialTotal,
  getUnitStockSuppliesTotal,
  isBulkSupplyCategory,
} from './profit';
import { AppSettings, Helper, HelperPayout, PlantItem, PlantMaterials, SupplyExpense } from '../types';
import { DEFAULT_SETTINGS } from '../db/storage';

const sampleMaterials: PlantMaterials = {
  potCost: 250,
  basePlantCost: 200,
  otherCost: 0,
};

const kamala: Helper = {
  id: 'h_kamala',
  name: 'Kamala',
  roleLabel: 'Planter',
  stage: 'potting',
  payType: 'fixed',
  defaultRate: 150,
  active: true,
  createdAt: 1,
};

const sita: Helper = {
  id: 'h_sita',
  name: 'Sita',
  roleLabel: 'Planter',
  stage: 'potting',
  payType: 'fixed',
  defaultRate: 100,
  active: true,
  createdAt: 2,
};

const mala: Helper = {
  id: 'h_mala',
  name: 'Mala',
  roleLabel: 'Sales',
  stage: 'sale',
  payType: 'percent',
  defaultRate: 20,
  active: true,
  createdAt: 3,
};

const deliveryHelper: Helper = {
  id: 'h_nimal',
  name: 'Nimal',
  roleLabel: 'Delivery',
  stage: 'sale',
  payType: 'fixed',
  defaultRate: 200,
  active: true,
  createdAt: 4,
};

describe('getMaterialTotal', () => {
  it('sums direct per-plant material cost fields', () => {
    expect(getMaterialTotal({ potCost: 250, basePlantCost: 200, otherCost: 50 })).toBe(500);
  });

  it('still honors legacy compostCost/stonesCost from older backups', () => {
    expect(
      getMaterialTotal({
        potCost: 250,
        basePlantCost: 200,
        otherCost: 0,
        compostCost: 100,
        stonesCost: 60,
      }),
    ).toBe(610);
  });

  it('handles zero and non-numeric values safely', () => {
    expect(getMaterialTotal({ potCost: 0, basePlantCost: Number.NaN, otherCost: 0 })).toBe(0);
  });
});

describe('bulk supplies & business net profit', () => {
  const supplies: SupplyExpense[] = [
    {
      id: 's1',
      category: 'pot',
      name: 'Clay Pots',
      quantity: 20,
      unitLabel: 'pots',
      totalCost: 5000,
      unitCost: 250,
      date: '2026-05-01',
      createdAt: 1,
    },
    {
      id: 's2',
      category: 'compost',
      name: 'Organic Compost Bags',
      quantity: 2,
      unitLabel: 'bags',
      totalCost: 1200,
      unitCost: 600,
      date: '2026-05-02',
      createdAt: 2,
    },
    {
      id: 's3',
      category: 'stones',
      name: 'White Pebbles Sack',
      quantity: 1,
      unitLabel: 'sack',
      totalCost: 650,
      unitCost: 650,
      date: '2026-05-03',
      createdAt: 3,
    },
    {
      id: 's4',
      category: 'plant',
      name: 'Starter Cuttings',
      quantity: 10,
      unitLabel: 'plants',
      totalCost: 2000,
      unitCost: 200,
      date: '2026-05-04',
      createdAt: 4,
    },
    {
      id: 's5',
      category: 'other',
      name: 'Gardening Gloves',
      quantity: 1,
      unitLabel: 'pair',
      totalCost: 350,
      unitCost: 350,
      date: '2026-05-05',
      createdAt: 5,
    },
  ];

  it('classifies compost, stones, and other as bulk expenses', () => {
    expect(isBulkSupplyCategory('compost')).toBe(true);
    expect(isBulkSupplyCategory('stones')).toBe(true);
    expect(isBulkSupplyCategory('other')).toBe(true);
    expect(isBulkSupplyCategory('pot')).toBe(false);
    expect(isBulkSupplyCategory('plant')).toBe(false);
  });

  it('totals bulk supplies and unit stock supplies separately', () => {
    expect(getBulkSuppliesTotal(supplies)).toBe(2200);
    expect(getUnitStockSuppliesTotal(supplies)).toBe(7000);
  });

  it('deducts bulk supplies from owner plant sales profit to get Business Net Profit', () => {
    expect(calculateBusinessNetProfit(3500, supplies)).toBe(1300);
    expect(calculateBusinessNetProfit(1000, supplies)).toBe(-1200);
  });
});

describe('calculateSaleSplit (multi-helper)', () => {
  it('handles direct sale with 1 fixed planter helper', () => {
    const split = calculateSaleSplit({
      salePrice: 1600,
      materials: sampleMaterials, // 450
      helpers: [
        {
          helperId: kamala.id,
          helperName: kamala.name,
          roleLabel: kamala.roleLabel,
          stage: 'potting',
          payType: 'fixed',
          rate: 150,
        },
      ],
      commissionBasis: 'profit_after_materials_and_fixed',
    });

    expect(split.materialReimbursement).toBe(450);
    expect(split.totalFixedShares).toBe(150);
    expect(split.totalPercentShares).toBe(0);
    expect(split.ownerNetProfit).toBe(1000);
    expect(split.ownerTotalTakeHome).toBe(1450);
  });

  it('handles zero helpers (100% owner)', () => {
    const split = calculateSaleSplit({
      salePrice: 1500,
      materials: sampleMaterials, // 450
      helpers: [],
      commissionBasis: 'profit_after_materials_and_fixed',
    });

    expect(split.totalHelperShares).toBe(0);
    expect(split.ownerNetProfit).toBe(1050);
  });

  it('splits accurately across 3+ helpers (planter fixed + delivery fixed + sales %)', () => {
    // Sale 2200 - direct 450 - fixed (150 + 200 = 350) = 1400 net base -> 20% = 280
    // Owner net = 2200 - 450 - 350 - 280 = 1120
    const split = calculateSaleSplit({
      salePrice: 2200,
      materials: sampleMaterials,
      helpers: [
        {
          helperId: kamala.id,
          helperName: kamala.name,
          roleLabel: kamala.roleLabel,
          stage: 'potting',
          payType: 'fixed',
          rate: 150,
        },
        {
          helperId: deliveryHelper.id,
          helperName: deliveryHelper.name,
          roleLabel: deliveryHelper.roleLabel,
          stage: 'sale',
          payType: 'fixed',
          rate: 200,
        },
        {
          helperId: mala.id,
          helperName: mala.name,
          roleLabel: mala.roleLabel,
          stage: 'sale',
          payType: 'percent',
          rate: 20,
        },
      ],
      commissionBasis: 'profit_after_materials_and_fixed',
    });

    expect(split.totalFixedShares).toBe(350);
    expect(split.totalPercentShares).toBe(280);
    expect(split.totalHelperShares).toBe(630);
    expect(split.ownerNetProfit).toBe(1120);
    expect(split.materialReimbursement + split.totalHelperShares + split.ownerNetProfit).toBe(2200);
  });

  it('supports gross profit and sale price commission bases', () => {
    const helpers = [
      {
        helperId: kamala.id,
        helperName: kamala.name,
        roleLabel: kamala.roleLabel,
        stage: 'potting' as const,
        payType: 'fixed' as const,
        rate: 150,
      },
      {
        helperId: mala.id,
        helperName: mala.name,
        roleLabel: mala.roleLabel,
        stage: 'sale' as const,
        payType: 'percent' as const,
        rate: 20,
      },
    ];

    // Gross profit: 1850 - 450 = 1400 -> 20% = 280
    const gross = calculateSaleSplit({
      salePrice: 1850,
      materials: sampleMaterials,
      helpers,
      commissionBasis: 'profit_after_materials',
    });
    expect(gross.totalPercentShares).toBe(280);
    expect(gross.ownerNetProfit).toBe(970);

    // Sale price: 20% of 1850 = 370
    const onSale = calculateSaleSplit({
      salePrice: 1850,
      materials: sampleMaterials,
      helpers,
      commissionBasis: 'sale_price',
    });
    expect(onSale.totalPercentShares).toBe(370);
    expect(onSale.ownerNetProfit).toBe(880);
  });

  it('honors custom Rs. override for a percentage helper', () => {
    const split = calculateSaleSplit({
      salePrice: 1850,
      materials: sampleMaterials,
      helpers: [
        {
          helperId: mala.id,
          helperName: mala.name,
          roleLabel: mala.roleLabel,
          stage: 'sale',
          payType: 'percent',
          rate: 20,
          customAmount: 300,
        },
      ],
      commissionBasis: 'profit_after_materials_and_fixed',
    });

    expect(split.helperShares[0].amount).toBe(300);
    expect(split.ownerNetProfit).toBe(1100);
  });

  it('clamps net-profit commission to 0 on a loss sale', () => {
    const split = calculateSaleSplit({
      salePrice: 500,
      materials: sampleMaterials, // 450
      helpers: [
        {
          helperId: kamala.id,
          helperName: kamala.name,
          roleLabel: kamala.roleLabel,
          stage: 'potting',
          payType: 'fixed',
          rate: 150,
        },
        {
          helperId: mala.id,
          helperName: mala.name,
          roleLabel: mala.roleLabel,
          stage: 'sale',
          payType: 'percent',
          rate: 20,
        },
      ],
      commissionBasis: 'profit_after_materials_and_fixed',
    });

    expect(split.helperShares[1].amount).toBe(0);
    expect(split.ownerNetProfit).toBe(-100);
  });
});

describe('buildHelperLedger (unlimited helpers + archived + payouts)', () => {
  const archivedWithHistory: Helper = {
    id: 'h_old',
    name: 'Old Helper',
    roleLabel: 'Planter',
    stage: 'potting',
    payType: 'fixed',
    defaultRate: 120,
    active: false,
    createdAt: 0,
  };

  const archivedEmpty: Helper = {
    id: 'h_unused',
    name: 'Unused Archived',
    roleLabel: 'Sales',
    stage: 'sale',
    payType: 'percent',
    defaultRate: 15,
    active: false,
    createdAt: 0,
  };

  const allHelpers = [kamala, sita, mala, archivedWithHistory, archivedEmpty];

  const soldPlant: PlantItem = {
    id: 'p1',
    name: 'Snake Plant',
    category: 'Indoor',
    potSize: 'Medium',
    listingPrice: 1850,
    materials: sampleMaterials,
    pottingHelpers: [
      {
        helperId: kamala.id,
        helperName: kamala.name,
        roleLabel: kamala.roleLabel,
        stage: 'potting',
        payType: 'fixed',
        rate: 150,
        amount: 150,
      },
    ],
    status: 'sold',
    pottedDate: '2026-05-10',
    createdAt: 10,
  };
  soldPlant.sale = buildSaleRecord({
    soldAt: '2026-05-12',
    salePrice: 1850,
    materials: sampleMaterials,
    helpers: [
      ...soldPlant.pottingHelpers,
      {
        helperId: mala.id,
        helperName: mala.name,
        roleLabel: mala.roleLabel,
        stage: 'sale',
        payType: 'percent',
        rate: 20,
      },
    ],
    commissionBasis: 'profit_after_materials_and_fixed',
  });

  const availPlantBySita: PlantItem = {
    id: 'p2',
    name: 'Jade',
    category: 'Succulent',
    potSize: 'Small',
    listingPrice: 1200,
    materials: sampleMaterials,
    pottingHelpers: [
      {
        helperId: sita.id,
        helperName: sita.name,
        roleLabel: sita.roleLabel,
        stage: 'potting',
        payType: 'fixed',
        rate: 100,
        amount: 100,
      },
    ],
    status: 'available',
    pottedDate: '2026-05-11',
    createdAt: 20,
  };

  const oldSoldPlant: PlantItem = {
    id: 'p3',
    name: 'Fern',
    category: 'Outdoor',
    potSize: 'Small',
    listingPrice: 900,
    materials: { potCost: 150, basePlantCost: 0, otherCost: 0 },
    pottingHelpers: [
      {
        helperId: archivedWithHistory.id,
        helperName: archivedWithHistory.name,
        roleLabel: archivedWithHistory.roleLabel,
        stage: 'potting',
        payType: 'fixed',
        rate: 120,
        amount: 120,
      },
    ],
    status: 'sold',
    pottedDate: '2026-04-01',
    createdAt: 5,
  };
  oldSoldPlant.sale = buildSaleRecord({
    soldAt: '2026-04-05',
    salePrice: 900,
    materials: oldSoldPlant.materials,
    helpers: oldSoldPlant.pottingHelpers,
    commissionBasis: 'profit_after_materials_and_fixed',
  });

  const payouts: HelperPayout[] = [
    {
      id: 'pay_1',
      helperId: mala.id,
      helperName: mala.name,
      amount: 100,
      date: '2026-05-13',
      createdAt: 30,
    },
  ];

  it('tracks earned, paid, and owed for multiple helpers and hides unused archived helpers', () => {
    const settings: AppSettings = { ...DEFAULT_SETTINGS, pottingEarnsOn: 'sold' };
    const ledger = buildHelperLedger(
      allHelpers,
      [soldPlant, availPlantBySita, oldSoldPlant],
      payouts,
      settings,
    );

    expect(ledger.find((e) => e.helperId === archivedEmpty.id)).toBeUndefined();
    expect(ledger.find((e) => e.helperId === archivedWithHistory.id)?.owed).toBe(120);
    expect(ledger.find((e) => e.helperId === kamala.id)?.owed).toBe(150);
    expect(ledger.find((e) => e.helperId === sita.id)?.owed).toBe(0); // unsold & pottingEarnsOn = 'sold'
    expect(ledger.find((e) => e.helperId === mala.id)).toMatchObject({
      earned: 250,
      paid: 100,
      owed: 150,
      saleCount: 1,
    });
  });

  it('credits unsold potted plants when pottingEarnsOn is "potted"', () => {
    const settings: AppSettings = { ...DEFAULT_SETTINGS, pottingEarnsOn: 'potted' };
    const ledger = buildHelperLedger(
      allHelpers,
      [soldPlant, availPlantBySita],
      payouts,
      settings,
    );

    expect(ledger.find((e) => e.helperId === sita.id)?.owed).toBe(100);
    expect(ledger.find((e) => e.helperId === sita.id)?.pottingCount).toBe(1);
  });
});
