import {
  AppSettings,
  BULK_SUPPLY_CATEGORIES,
  CommissionBasis,
  Helper,
  HelperAllocation,
  HelperPayout,
  PlantItem,
  PlantMaterials,
  SaleRecord,
  SupplyCategory,
  SupplyExpense,
} from '../types';

export function isBulkSupplyCategory(category: SupplyCategory): boolean {
  return BULK_SUPPLY_CATEGORIES.includes(category);
}

/**
 * Direct per-plant material cost (Pot + Bought Plant + Other direct cost).
 * Still includes legacy compostCost/stonesCost if present in older saved records.
 */
export function getMaterialTotal(materials: PlantMaterials): number {
  return (
    (Number(materials.potCost) || 0) +
    (Number(materials.basePlantCost) || 0) +
    (Number(materials.otherCost) || 0) +
    (Number(materials.compostCost) || 0) +
    (Number(materials.stonesCost) || 0)
  );
}

/**
 * Total spent on bulk supplies not assigned per plant (Compost, Stones, Other).
 */
export function getBulkSuppliesTotal(supplies: SupplyExpense[]): number {
  return supplies.reduce(
    (sum, s) => (isBulkSupplyCategory(s.category) ? sum + (Number(s.totalCost) || 0) : sum),
    0,
  );
}

/**
 * Total spent on per-unit stock supplies (Pots & Starter Plants).
 */
export function getUnitStockSuppliesTotal(supplies: SupplyExpense[]): number {
  return supplies.reduce(
    (sum, s) => (!isBulkSupplyCategory(s.category) ? sum + (Number(s.totalCost) || 0) : sum),
    0,
  );
}

/**
 * Overall Business Net Profit = Owner's profit from sold plants minus bulk supplies.
 */
export function calculateBusinessNetProfit(
  ownerPlantSalesProfit: number,
  supplies: SupplyExpense[],
): number {
  return ownerPlantSalesProfit - getBulkSuppliesTotal(supplies);
}

export interface HelperShareInput {
  helperId: string;
  helperName: string;
  roleLabel: string;
  stage: 'potting' | 'sale';
  payType: 'fixed' | 'percent';
  rate: number;
  customAmount?: number | null;
}

export interface SplitPreview {
  salePrice: number;
  materialReimbursement: number;
  helperShares: HelperAllocation[];
  totalFixedShares: number;
  totalPercentShares: number;
  totalHelperShares: number;
  ownerNetProfit: number;
  ownerTotalTakeHome: number; // materialReimbursement + ownerNetProfit
}

/**
 * Generalized multi-helper sale profit split:
 * 1. Reimburse owner's direct material costs first.
 * 2. Calculate fixed-amount helper shares (e.g., potting fees, flat delivery/referral fees).
 * 3. Calculate percentage-based helper shares on the chosen commission basis.
 * 4. Remaining profit goes to the owner.
 */
export function calculateSaleSplit(params: {
  salePrice: number;
  materials: PlantMaterials;
  helpers: HelperShareInput[];
  commissionBasis: CommissionBasis;
}): SplitPreview {
  const salePrice = Math.max(0, Number(params.salePrice) || 0);
  const materialReimbursement = getMaterialTotal(params.materials);

  // Pass 1: Compute all fixed shares (or percentage shares with explicit customAmount)
  const fixedAmounts = new Map<number, number>();
  let totalFixedShares = 0;

  params.helpers.forEach((h, idx) => {
    if (h.payType === 'fixed') {
      const amt = Math.max(0, Math.round(Number(h.rate) || 0));
      fixedAmounts.set(idx, amt);
      totalFixedShares += amt;
    }
  });

  // Pass 2: Compute percentage base and resolve every helper share
  let percentBase = 0;
  if (params.commissionBasis === 'sale_price') {
    percentBase = salePrice;
  } else if (params.commissionBasis === 'profit_after_materials') {
    percentBase = Math.max(0, salePrice - materialReimbursement);
  } else {
    percentBase = Math.max(0, salePrice - materialReimbursement - totalFixedShares);
  }

  let totalPercentShares = 0;
  const helperShares: HelperAllocation[] = params.helpers.map((h, idx) => {
    if (h.payType === 'fixed') {
      const amount = fixedAmounts.get(idx) ?? 0;
      return {
        helperId: h.helperId,
        helperName: h.helperName,
        roleLabel: h.roleLabel,
        stage: h.stage,
        payType: 'fixed',
        rate: Math.max(0, Number(h.rate) || 0),
        amount,
      };
    }

    let amount = 0;
    const hasCustom =
      h.customAmount !== undefined &&
      h.customAmount !== null &&
      !Number.isNaN(Number(h.customAmount));

    if (hasCustom) {
      amount = Math.max(0, Math.round(Number(h.customAmount)));
    } else {
      const pct = Math.max(0, Number(h.rate) || 0) / 100;
      amount = Math.round(percentBase * pct);
    }

    totalPercentShares += amount;
    return {
      helperId: h.helperId,
      helperName: h.helperName,
      roleLabel: h.roleLabel,
      stage: h.stage,
      payType: 'percent',
      rate: Math.max(0, Number(h.rate) || 0),
      amount,
      ...(hasCustom ? { customAmount: amount } : {}),
    };
  });

  const totalHelperShares = totalFixedShares + totalPercentShares;
  const ownerNetProfit = salePrice - materialReimbursement - totalHelperShares;
  const ownerTotalTakeHome = materialReimbursement + ownerNetProfit;

  return {
    salePrice,
    materialReimbursement,
    helperShares,
    totalFixedShares,
    totalPercentShares,
    totalHelperShares,
    ownerNetProfit,
    ownerTotalTakeHome,
  };
}

export function buildSaleRecord(params: {
  soldAt: string;
  salePrice: number;
  customerName?: string;
  materials: PlantMaterials;
  helpers: HelperShareInput[];
  commissionBasis: CommissionBasis;
}): SaleRecord {
  const split = calculateSaleSplit({
    salePrice: params.salePrice,
    materials: params.materials,
    helpers: params.helpers,
    commissionBasis: params.commissionBasis,
  });

  return {
    soldAt: params.soldAt,
    soldTimestamp: Date.now(),
    salePrice: split.salePrice,
    customerName: params.customerName?.trim() || undefined,
    commissionBasis: params.commissionBasis,
    materialReimbursement: split.materialReimbursement,
    helperShares: split.helperShares,
    totalHelperShares: split.totalHelperShares,
    ownerNetProfit: split.ownerNetProfit,
  };
}

export function getPlantPottingFixedTotal(plant: PlantItem): number {
  return (plant.pottingHelpers ?? []).reduce(
    (sum, h) => sum + (h.payType === 'fixed' ? Math.max(0, Number(h.rate) || 0) : 0),
    0,
  );
}

export interface HelperLedgerEntry {
  helperId: string;
  name: string;
  roleLabel: string;
  payType: 'fixed' | 'percent';
  defaultRate: number;
  active: boolean;
  earned: number;
  paid: number;
  owed: number;
  pottingCount: number;
  saleCount: number;
}

/**
 * Computes running earnings, payouts, and balance owed for EVERY helper (active or archived with history).
 */
export function buildHelperLedger(
  helpers: Helper[],
  plants: PlantItem[],
  payouts: HelperPayout[],
  settings: AppSettings,
): HelperLedgerEntry[] {
  const map = new Map<string, HelperLedgerEntry>();

  const ensureEntry = (
    id: string,
    fallbackName: string,
    fallbackRole: string,
    payType: 'fixed' | 'percent' = 'fixed',
    defaultRate = 0,
    active = false,
  ): HelperLedgerEntry => {
    let entry = map.get(id);
    if (!entry) {
      entry = {
        helperId: id,
        name: fallbackName,
        roleLabel: fallbackRole,
        payType,
        defaultRate,
        active,
        earned: 0,
        paid: 0,
        owed: 0,
        pottingCount: 0,
        saleCount: 0,
      };
      map.set(id, entry);
    }
    return entry;
  };

  for (const h of helpers) {
    ensureEntry(h.id, h.name, h.roleLabel, h.payType, h.defaultRate, h.active);
  }

  for (const plant of plants) {
    if (plant.status === 'sold' && plant.sale) {
      for (const share of plant.sale.helperShares) {
        const entry = ensureEntry(
          share.helperId,
          share.helperName,
          share.roleLabel,
          share.payType,
          share.rate,
          false,
        );
        entry.earned += share.amount;
        if (share.stage === 'potting') {
          entry.pottingCount += 1;
        } else {
          entry.saleCount += 1;
        }
      }
    } else if (settings.pottingEarnsOn === 'potted') {
      // Unsold plants count toward potting earnings if owner chose "As Soon as Potted"
      for (const ph of plant.pottingHelpers ?? []) {
        if (ph.payType !== 'fixed') continue;
        const entry = ensureEntry(
          ph.helperId,
          ph.helperName,
          ph.roleLabel,
          ph.payType,
          ph.rate,
          false,
        );
        entry.earned += Math.max(0, Number(ph.amount || ph.rate) || 0);
        entry.pottingCount += 1;
      }
    }
  }

  for (const pay of payouts) {
    const entry = ensureEntry(pay.helperId, pay.helperName, 'Helper', 'fixed', 0, false);
    entry.paid += pay.amount;
  }

  const list = Array.from(map.values()).map((e) => ({
    ...e,
    owed: e.earned - e.paid,
  }));

  // Show all active helpers first, followed by archived helpers only if they have earnings/payouts
  return list
    .filter((e) => e.active || e.earned > 0 || e.paid > 0)
    .sort((a, b) => {
      if (a.active !== b.active) return a.active ? -1 : 1;
      return b.owed - a.owed;
    });
}
