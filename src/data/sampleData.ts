import { Helper, HelperAllocation, HelperPayout, PlantItem, SupplyExpense } from '../types';
import { createDefaultHelpers } from '../db/storage';
import { buildSaleRecord } from '../utils/profit';
import { todayISO } from '../utils/format';

function makeBotanicalIllustration(
  bg: string,
  potColor: string,
  leafColor: string,
  accent: string,
  label: string,
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
    <rect width="600" height="600" fill="${bg}"/>
    <circle cx="480" cy="110" r="70" fill="${accent}" opacity="0.22"/>
    <ellipse cx="300" cy="495" rx="135" ry="22" fill="#000" opacity="0.08"/>
    <path d="M210 340 L390 340 L362 480 Q360 492 345 492 L255 492 Q240 492 238 480 Z" fill="${potColor}"/>
    <rect x="196" y="320" width="208" height="32" rx="14" fill="${potColor}" filter="brightness(1.08)"/>
    <path d="M300 325 C280 230 205 180 170 215 C140 245 215 310 295 325 Z" fill="${leafColor}"/>
    <path d="M300 325 C320 220 400 175 435 210 C465 240 385 310 305 325 Z" fill="${leafColor}" opacity="0.9"/>
    <path d="M300 325 C265 210 265 125 300 95 C335 125 335 210 300 325 Z" fill="${accent}"/>
    <path d="M298 325 L298 145" stroke="#fff" stroke-width="4" opacity="0.35" stroke-linecap="round"/>
    <text x="300" y="555" text-anchor="middle" font-family="system-ui,sans-serif" font-size="24" font-weight="600" fill="#2A3D33" opacity="0.6">${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function createSampleDataset(): {
  helpers: Helper[];
  plants: PlantItem[];
  supplies: SupplyExpense[];
  payouts: HelperPayout[];
} {
  const today = todayISO();
  const now = Date.now();

  const helpers = createDefaultHelpers({
    planterName: 'Kamala',
    salesHelperName: 'Mala',
    defaultPlanterFee: 150,
    defaultSalesCommissionPercent: 20,
  });

  const planter = helpers[0];
  const salesHelper = helpers[1];

  const defaultPottingAlloc: HelperAllocation = {
    helperId: planter.id,
    helperName: planter.name,
    roleLabel: planter.roleLabel,
    stage: 'potting',
    payType: 'fixed',
    rate: 150,
    amount: 150,
  };

  const supplies: SupplyExpense[] = [
    {
      id: 'sup_demo_1',
      category: 'pot',
      name: '6-inch Clay Terracotta Pots',
      quantity: 20,
      unitLabel: 'pots',
      totalCost: 5000,
      unitCost: 250,
      date: today,
      notes: 'Bought from Kadawatha pottery',
      createdAt: now - 500000,
    },
    {
      id: 'sup_demo_2',
      category: 'compost',
      name: 'Organic Compost + Coco Peat (Bulk)',
      quantity: 2,
      unitLabel: 'bags',
      totalCost: 1200,
      unitCost: 600,
      date: today,
      notes: '2 large sacks — shared across all plants',
      createdAt: now - 450000,
    },
    {
      id: 'sup_demo_3',
      category: 'stones',
      name: 'White Decorative Pebbles (Bulk)',
      quantity: 1,
      unitLabel: 'sack',
      totalCost: 650,
      unitCost: 650,
      date: today,
      notes: 'Top dressing stones for multiple pots',
      createdAt: now - 400000,
    },
    {
      id: 'sup_demo_4',
      category: 'plant',
      name: 'Starter Snake Plant & Peace Lily Cuttings',
      quantity: 10,
      unitLabel: 'plants',
      totalCost: 2000,
      unitCost: 200,
      date: today,
      notes: 'Wholesale nursery',
      createdAt: now - 350000,
    },
  ];

  const soldPlant1Base: PlantItem = {
    id: 'plt_demo_1',
    name: 'Golden Snake Plant',
    category: 'Indoor',
    potSize: 'Medium',
    notes: 'Low maintenance air purifier with white pebbles',
    photoDataUrl: makeBotanicalIllustration('#E7F2EC', '#C86D51', '#1F5A3D', '#4B9A6E', 'Snake Plant'),
    listingPrice: 1850,
    materials: { potCost: 250, basePlantCost: 200, otherCost: 0 },
    pottingHelpers: [defaultPottingAlloc],
    status: 'sold',
    pottedDate: today,
    createdAt: now - 300000,
  };
  soldPlant1Base.sale = buildSaleRecord({
    soldAt: today,
    salePrice: 1850,
    customerName: 'Nimali Perera',
    materials: soldPlant1Base.materials,
    helpers: [
      defaultPottingAlloc,
      {
        helperId: salesHelper.id,
        helperName: salesHelper.name,
        roleLabel: salesHelper.roleLabel,
        stage: 'sale',
        payType: 'percent',
        rate: salesHelper.defaultRate,
      },
    ],
    commissionBasis: 'profit_after_materials_and_fixed',
  });

  const soldPlant2Base: PlantItem = {
    id: 'plt_demo_2',
    name: 'Peace Lily Ceramic Pot',
    category: 'Flowering',
    potSize: 'Medium',
    notes: 'Direct walk-in customer (no sales referral)',
    photoDataUrl: makeBotanicalIllustration('#F3EFE6', '#5F7161', '#2D7A53', '#84B89B', 'Peace Lily'),
    listingPrice: 1600,
    materials: { potCost: 250, basePlantCost: 200, otherCost: 0 },
    pottingHelpers: [defaultPottingAlloc],
    status: 'sold',
    pottedDate: today,
    createdAt: now - 250000,
  };
  soldPlant2Base.sale = buildSaleRecord({
    soldAt: today,
    salePrice: 1600,
    customerName: 'Direct Buyer',
    materials: soldPlant2Base.materials,
    helpers: [defaultPottingAlloc],
    commissionBasis: 'profit_after_materials_and_fixed',
  });

  const availPlant1: PlantItem = {
    id: 'plt_demo_3',
    name: 'Jade Lucky Succulent',
    category: 'Succulent',
    potSize: 'Small',
    notes: 'Propagated from home garden — Rs. 0 base plant cost',
    photoDataUrl: makeBotanicalIllustration('#EDF5EA', '#B66349', '#2E7D52', '#7CB58F', 'Jade Plant'),
    listingPrice: 1200,
    materials: { potCost: 250, basePlantCost: 0, otherCost: 0 },
    pottingHelpers: [defaultPottingAlloc],
    status: 'available',
    pottedDate: today,
    createdAt: now - 150000,
  };

  const availPlant2: PlantItem = {
    id: 'plt_demo_4',
    name: 'Monstera Deliciosa Baby',
    category: 'Indoor',
    potSize: 'Large',
    notes: 'Lush indoor feature plant',
    photoDataUrl: makeBotanicalIllustration('#E6F0EC', '#3E5649', '#195138', '#4F9D75', 'Monstera'),
    listingPrice: 2400,
    materials: { potCost: 350, basePlantCost: 400, otherCost: 0 },
    pottingHelpers: [defaultPottingAlloc],
    status: 'available',
    pottedDate: today,
    createdAt: now - 100000,
  };

  return {
    helpers,
    plants: [availPlant2, availPlant1, soldPlant2Base, soldPlant1Base],
    supplies,
    payouts: [],
  };
}
