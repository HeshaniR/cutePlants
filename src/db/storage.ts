import {
  AppSettings,
  BackupPayload,
  CommissionBasis,
  Helper,
  HelperAllocation,
  HelperPayout,
  PlantItem,
  SupplyCategory,
  SupplyExpense,
} from '../types';
import {
  MAX_NOTES_LENGTH,
  sanitizeImageDataUrl,
  sanitizeNonNegativeNumber,
  sanitizeText,
} from '../utils/security';

const DB_NAME = 'cuteplants_nursery_db';
const DB_VERSION = 2;

const STORES = {
  plants: 'plants',
  supplies: 'supplies',
  payouts: 'payouts',
  helpers: 'helpers',
  meta: 'meta',
} as const;

export const DEFAULT_PLANTER_ID = 'hlp_default_planter';
export const DEFAULT_SALES_ID = 'hlp_default_sales';

export const DEFAULT_SETTINGS: AppSettings = {
  businessName: 'CutePlants Nursery',
  phoneNumber: '',
  currencySymbol: 'Rs.',
  commissionBasis: 'profit_after_materials_and_fixed',
  pottingEarnsOn: 'sold',
};

export function createDefaultHelpers(legacy?: {
  planterName?: string;
  salesHelperName?: string;
  defaultPlanterFee?: number;
  defaultSalesCommissionPercent?: number;
}): Helper[] {
  const now = Date.now();
  return [
    {
      id: DEFAULT_PLANTER_ID,
      name: legacy?.planterName?.trim() || 'Planter Helper',
      roleLabel: 'Planter',
      stage: 'potting',
      payType: 'fixed',
      defaultRate: legacy?.defaultPlanterFee ?? 150,
      active: true,
      createdAt: now - 2000,
    },
    {
      id: DEFAULT_SALES_ID,
      name: legacy?.salesHelperName?.trim() || 'Sales Helper',
      roleLabel: 'Sales',
      stage: 'sale',
      payType: 'percent',
      defaultRate: legacy?.defaultSalesCommissionPercent ?? 20,
      active: true,
      createdAt: now - 1000,
    },
  ];
}

function normalizeCommissionBasis(raw?: string): CommissionBasis {
  if (raw === 'sale_price' || raw === 'profit_after_materials') return raw;
  return 'profit_after_materials_and_fixed';
}

/**
 * Migrates v1 data or v1 JSON backups (fixed planter + sales helper) cleanly into v2 unlimited helpers.
 */
export function normalizeDataset(raw: {
  plants?: unknown[];
  supplies?: unknown[];
  payouts?: unknown[];
  helpers?: unknown[];
  settings?: Record<string, unknown>;
}): {
  plants: PlantItem[];
  supplies: SupplyExpense[];
  payouts: HelperPayout[];
  helpers: Helper[];
  settings: AppSettings;
} {
  const rawSettings = (raw.settings ?? {}) as Record<string, unknown>;
  const settings: AppSettings = {
    businessName: sanitizeText(rawSettings.businessName, 80) || DEFAULT_SETTINGS.businessName,
    phoneNumber: sanitizeText(rawSettings.phoneNumber, 40),
    currencySymbol: sanitizeText(rawSettings.currencySymbol, 10) || DEFAULT_SETTINGS.currencySymbol,
    commissionBasis: normalizeCommissionBasis(rawSettings.commissionBasis as string | undefined),
    pottingEarnsOn:
      rawSettings.pottingEarnsOn === 'potted' || rawSettings.planterEarnsOn === 'potted'
        ? 'potted'
        : 'sold',
  };

  let helpers: Helper[] = Array.isArray(raw.helpers)
    ? (raw.helpers as Record<string, unknown>[]).map((h, idx) => ({
        id: sanitizeText(h.id, 64) || `hlp_restored_${idx}`,
        name: sanitizeText(h.name, 80) || 'Helper',
        roleLabel: sanitizeText(h.roleLabel, 40) || 'Helper',
        stage: h.stage === 'potting' || h.stage === 'sale' || h.stage === 'any' ? h.stage : 'any',
        payType: h.payType === 'percent' ? 'percent' : 'fixed',
        defaultRate: sanitizeNonNegativeNumber(h.defaultRate, h.payType === 'percent' ? 100 : 10_000_000),
        active: typeof h.active === 'boolean' ? h.active : true,
        createdAt: Number.isFinite(Number(h.createdAt)) ? Number(h.createdAt) : Date.now(),
      }))
    : [];

  if (helpers.length === 0) {
    helpers = createDefaultHelpers({
      planterName: sanitizeText(rawSettings.planterName, 80) || undefined,
      salesHelperName: sanitizeText(rawSettings.salesHelperName, 80) || undefined,
      defaultPlanterFee:
        typeof rawSettings.defaultPlanterFee === 'number'
          ? sanitizeNonNegativeNumber(rawSettings.defaultPlanterFee)
          : undefined,
      defaultSalesCommissionPercent:
        typeof rawSettings.defaultSalesCommissionPercent === 'number'
          ? sanitizeNonNegativeNumber(rawSettings.defaultSalesCommissionPercent, 100)
          : undefined,
    });
  }

  const planterHelper = helpers.find((h) => h.id === DEFAULT_PLANTER_ID) ?? helpers[0];
  const salesHelper = helpers.find((h) => h.id === DEFAULT_SALES_ID) ?? helpers[1] ?? helpers[0];

  const sanitizeAlloc = (a: Record<string, unknown>, defaultStage: 'potting' | 'sale'): HelperAllocation => ({
    helperId: sanitizeText(a.helperId, 64) || 'hlp_unknown',
    helperName: sanitizeText(a.helperName, 80) || 'Helper',
    roleLabel: sanitizeText(a.roleLabel, 40) || 'Helper',
    stage: a.stage === 'sale' ? 'sale' : a.stage === 'potting' ? 'potting' : defaultStage,
    payType: a.payType === 'percent' ? 'percent' : 'fixed',
    rate: sanitizeNonNegativeNumber(a.rate),
    amount: sanitizeNonNegativeNumber(a.amount),
    ...(a.customAmount !== undefined && a.customAmount !== null
      ? { customAmount: sanitizeNonNegativeNumber(a.customAmount) }
      : {}),
  });

  const plants: PlantItem[] = (Array.isArray(raw.plants) ? raw.plants : []).map((item, idx) => {
    const p = item as Record<string, unknown>;
    const rawMats = (p.materials && typeof p.materials === 'object'
      ? p.materials
      : {}) as Record<string, unknown>;
    const cleanMaterials: PlantItem['materials'] = {
      potCost: sanitizeNonNegativeNumber(rawMats.potCost),
      basePlantCost: sanitizeNonNegativeNumber(rawMats.basePlantCost),
      otherCost: sanitizeNonNegativeNumber(rawMats.otherCost),
      ...(rawMats.compostCost !== undefined
        ? { compostCost: sanitizeNonNegativeNumber(rawMats.compostCost) }
        : {}),
      ...(rawMats.stonesCost !== undefined
        ? { stonesCost: sanitizeNonNegativeNumber(rawMats.stonesCost) }
        : {}),
    };

    if (Array.isArray(p.pottingHelpers)) {
      const existing = item as PlantItem;
      return {
        id: sanitizeText(existing.id, 64) || `plt_restored_${idx}`,
        name: sanitizeText(existing.name, 120) || 'Untitled Plant',
        category: sanitizeText(existing.category, 40) || 'Indoor',
        potSize:
          existing.potSize === 'Small' || existing.potSize === 'Large'
            ? existing.potSize
            : 'Medium',
        notes: sanitizeText(existing.notes, MAX_NOTES_LENGTH) || undefined,
        photoDataUrl: sanitizeImageDataUrl(existing.photoDataUrl),
        listingPrice: sanitizeNonNegativeNumber(existing.listingPrice),
        materials: cleanMaterials,
        pottingHelpers: (existing.pottingHelpers as unknown as Record<string, unknown>[]).map((a) =>
          sanitizeAlloc(a, 'potting'),
        ),
        status: existing.status === 'sold' ? 'sold' : 'available',
        pottedDate: sanitizeText(existing.pottedDate, 20),
        createdAt: Number.isFinite(Number(existing.createdAt))
          ? Number(existing.createdAt)
          : Date.now(),
        sale: existing.sale
          ? {
              soldAt: sanitizeText(existing.sale.soldAt, 20),
              soldTimestamp: Number.isFinite(Number(existing.sale.soldTimestamp))
                ? Number(existing.sale.soldTimestamp)
                : Date.now(),
              salePrice: sanitizeNonNegativeNumber(existing.sale.salePrice),
              customerName: sanitizeText(existing.sale.customerName, 100) || undefined,
              commissionBasis: normalizeCommissionBasis(existing.sale.commissionBasis),
              materialReimbursement: sanitizeNonNegativeNumber(existing.sale.materialReimbursement),
              helperShares: (
                (existing.sale.helperShares ?? []) as unknown as Record<string, unknown>[]
              ).map((a) => sanitizeAlloc(a, 'sale')),
              totalHelperShares: sanitizeNonNegativeNumber(existing.sale.totalHelperShares),
              ownerNetProfit: Number.isFinite(Number(existing.sale.ownerNetProfit))
                ? Number(existing.sale.ownerNetProfit)
                : 0,
            }
          : undefined,
      };
    }

    // Legacy v1 plant migration
    const pottedByPlanter = Boolean(p.pottedByPlanter);
    const planterFee = sanitizeNonNegativeNumber(p.planterFee);
    const pottingHelpers: HelperAllocation[] =
      pottedByPlanter && planterHelper
        ? [
            {
              helperId: planterHelper.id,
              helperName: planterHelper.name,
              roleLabel: planterHelper.roleLabel,
              stage: 'potting',
              payType: 'fixed',
              rate: planterFee,
              amount: planterFee,
            },
          ]
        : [];

    let sale = undefined;
    if (p.status === 'sold' && p.sale && typeof p.sale === 'object') {
      const s = p.sale as Record<string, unknown>;
      if (Array.isArray(s.helperShares)) {
        const shares = (s.helperShares as Record<string, unknown>[]).map((a) =>
          sanitizeAlloc(a, 'sale'),
        );
        sale = {
          soldAt: sanitizeText(s.soldAt, 20),
          soldTimestamp: Number.isFinite(Number(s.soldTimestamp))
            ? Number(s.soldTimestamp)
            : Date.now(),
          salePrice: sanitizeNonNegativeNumber(s.salePrice),
          customerName: sanitizeText(s.customerName, 100) || undefined,
          commissionBasis: normalizeCommissionBasis(s.commissionBasis as string | undefined),
          materialReimbursement: sanitizeNonNegativeNumber(s.materialReimbursement),
          helperShares: shares,
          totalHelperShares: shares.reduce((acc, h) => acc + h.amount, 0),
          ownerNetProfit: Number.isFinite(Number(s.ownerNetProfit)) ? Number(s.ownerNetProfit) : 0,
        };
      } else {
        const helperShares: HelperAllocation[] = [];
        const pEarned = sanitizeNonNegativeNumber(s.planterEarned);
        if (pEarned > 0 && planterHelper) {
          helperShares.push({
            helperId: planterHelper.id,
            helperName: planterHelper.name,
            roleLabel: planterHelper.roleLabel,
            stage: 'potting',
            payType: 'fixed',
            rate: pEarned,
            amount: pEarned,
          });
        }
        const sEarned = sanitizeNonNegativeNumber(s.salesHelperEarned);
        if (Boolean(s.broughtBySalesHelper) && salesHelper) {
          helperShares.push({
            helperId: salesHelper.id,
            helperName: salesHelper.name,
            roleLabel: salesHelper.roleLabel,
            stage: 'sale',
            payType: 'percent',
            rate: sanitizeNonNegativeNumber(s.salesCommissionPercent, 100),
            amount: sEarned,
          });
        }
        const totalHelperShares = helperShares.reduce((acc, h) => acc + h.amount, 0);
        sale = {
          soldAt: sanitizeText(s.soldAt, 20),
          soldTimestamp: Number.isFinite(Number(s.soldTimestamp))
            ? Number(s.soldTimestamp)
            : Date.now(),
          salePrice: sanitizeNonNegativeNumber(s.salePrice),
          customerName: sanitizeText(s.customerName, 100) || undefined,
          commissionBasis: normalizeCommissionBasis(s.salesCommissionBasis as string | undefined),
          materialReimbursement: sanitizeNonNegativeNumber(s.materialReimbursement),
          helperShares,
          totalHelperShares,
          ownerNetProfit: Number.isFinite(Number(s.ownerNetProfit)) ? Number(s.ownerNetProfit) : 0,
        };
      }
    }

    return {
      id: sanitizeText(p.id, 64) || `plt_legacy_${idx}`,
      name: sanitizeText(p.name, 120) || 'Untitled Plant',
      category: sanitizeText(p.category, 40) || 'Indoor',
      potSize: p.potSize === 'Small' || p.potSize === 'Large' ? p.potSize : 'Medium',
      notes: sanitizeText(p.notes, MAX_NOTES_LENGTH) || undefined,
      photoDataUrl: sanitizeImageDataUrl(p.photoDataUrl),
      listingPrice: sanitizeNonNegativeNumber(p.listingPrice),
      materials: cleanMaterials,
      pottingHelpers,
      status: p.status === 'sold' ? 'sold' : 'available',
      pottedDate: sanitizeText(p.pottedDate, 20),
      createdAt: Number.isFinite(Number(p.createdAt)) ? Number(p.createdAt) : Date.now(),
      sale,
    };
  });

  const payouts: HelperPayout[] = (Array.isArray(raw.payouts) ? raw.payouts : []).map(
    (item, idx) => {
      const pay = item as Record<string, unknown>;
      if (typeof pay.helperId === 'string') {
        return {
          id: sanitizeText(pay.id, 64) || `pay_restored_${idx}`,
          helperId: sanitizeText(pay.helperId, 64) || DEFAULT_PLANTER_ID,
          helperName: sanitizeText(pay.helperName, 80) || 'Helper',
          amount: sanitizeNonNegativeNumber(pay.amount),
          date: sanitizeText(pay.date, 20),
          note: sanitizeText(pay.note, MAX_NOTES_LENGTH) || undefined,
          createdAt: Number.isFinite(Number(pay.createdAt)) ? Number(pay.createdAt) : Date.now(),
        };
      }
      const isSales = pay.role === 'sales';
      const target = isSales ? salesHelper : planterHelper;
      return {
        id: sanitizeText(pay.id, 64) || `pay_legacy_${idx}`,
        helperId: target?.id ?? (isSales ? DEFAULT_SALES_ID : DEFAULT_PLANTER_ID),
        helperName: target?.name ?? (isSales ? 'Sales Helper' : 'Planter Helper'),
        amount: sanitizeNonNegativeNumber(pay.amount),
        date: sanitizeText(pay.date, 20),
        note: sanitizeText(pay.note, MAX_NOTES_LENGTH) || undefined,
        createdAt: Number.isFinite(Number(pay.createdAt)) ? Number(pay.createdAt) : Date.now(),
      };
    },
  );

  const validSupplyCats: SupplyCategory[] = ['pot', 'compost', 'stones', 'plant', 'other'];
  const supplies: SupplyExpense[] = (Array.isArray(raw.supplies) ? raw.supplies : []).map(
    (item, idx) => {
      const s = item as Record<string, unknown>;
      const cat = validSupplyCats.includes(s.category as SupplyCategory)
        ? (s.category as SupplyCategory)
        : 'other';
      const qty = Math.max(1, sanitizeNonNegativeNumber(s.quantity, 1_000_000));
      const total = sanitizeNonNegativeNumber(s.totalCost);
      return {
        id: sanitizeText(s.id, 64) || `sup_restored_${idx}`,
        category: cat,
        name: sanitizeText(s.name, 120) || 'Supply Item',
        quantity: qty,
        unitLabel: sanitizeText(s.unitLabel, 30) || 'units',
        totalCost: total,
        unitCost: sanitizeNonNegativeNumber(s.unitCost) || Math.round((total / qty) * 100) / 100,
        date: sanitizeText(s.date, 20),
        notes: sanitizeText(s.notes, MAX_NOTES_LENGTH) || undefined,
        createdAt: Number.isFinite(Number(s.createdAt)) ? Number(s.createdAt) : Date.now(),
      };
    },
  );

  plants.sort((a, b) => b.createdAt - a.createdAt);
  supplies.sort((a, b) => b.createdAt - a.createdAt);
  payouts.sort((a, b) => b.createdAt - a.createdAt);
  helpers.sort((a, b) => a.createdAt - b.createdAt);

  return { plants, supplies, payouts, helpers, settings };
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.plants)) {
        db.createObjectStore(STORES.plants, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.supplies)) {
        db.createObjectStore(STORES.supplies, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.payouts)) {
        db.createObjectStore(STORES.payouts, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.helpers)) {
        db.createObjectStore(STORES.helpers, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.meta)) {
        db.createObjectStore(STORES.meta, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function putInStore<T>(storeName: string, item: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteFromStore(storeName: string, id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadAllData(): Promise<{
  plants: PlantItem[];
  supplies: SupplyExpense[];
  payouts: HelperPayout[];
  helpers: Helper[];
  settings: AppSettings;
}> {
  const db = await openDB();
  const [rawPlants, rawSupplies, rawPayouts, rawHelpers, settingsEntry] = await Promise.all([
    getAllFromStore<unknown>(STORES.plants),
    getAllFromStore<unknown>(STORES.supplies),
    getAllFromStore<unknown>(STORES.payouts),
    getAllFromStore<unknown>(STORES.helpers),
    new Promise<{ key: string; value: Record<string, unknown> } | undefined>((resolve, reject) => {
      const tx = db.transaction(STORES.meta, 'readonly');
      const req = tx.objectStore(STORES.meta).get('settings');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }),
  ]);

  const normalized = normalizeDataset({
    plants: rawPlants,
    supplies: rawSupplies,
    payouts: rawPayouts,
    helpers: rawHelpers,
    settings: settingsEntry?.value,
  });

  // Persist default/migrated helpers on first load if helpers store was empty
  if (rawHelpers.length === 0 && normalized.helpers.length > 0) {
    await replaceAllData(normalized);
  }

  return normalized;
}

export async function savePlant(plant: PlantItem): Promise<void> {
  await putInStore(STORES.plants, plant);
}

export async function removePlant(id: string): Promise<void> {
  await deleteFromStore(STORES.plants, id);
}

export async function saveSupply(supply: SupplyExpense): Promise<void> {
  await putInStore(STORES.supplies, supply);
}

export async function removeSupply(id: string): Promise<void> {
  await deleteFromStore(STORES.supplies, id);
}

export async function savePayout(payout: HelperPayout): Promise<void> {
  await putInStore(STORES.payouts, payout);
}

export async function removePayout(id: string): Promise<void> {
  await deleteFromStore(STORES.payouts, id);
}

export async function saveHelper(helper: Helper): Promise<void> {
  await putInStore(STORES.helpers, helper);
}

export async function removeHelper(id: string): Promise<void> {
  await deleteFromStore(STORES.helpers, id);
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await putInStore(STORES.meta, { key: 'settings', value: settings });
}

export async function replaceAllData(payload: {
  plants: PlantItem[];
  supplies: SupplyExpense[];
  payouts: HelperPayout[];
  helpers: Helper[];
  settings: AppSettings;
}): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(
      [STORES.plants, STORES.supplies, STORES.payouts, STORES.helpers, STORES.meta],
      'readwrite',
    );
    const plantsStore = tx.objectStore(STORES.plants);
    const suppliesStore = tx.objectStore(STORES.supplies);
    const payoutsStore = tx.objectStore(STORES.payouts);
    const helpersStore = tx.objectStore(STORES.helpers);
    const metaStore = tx.objectStore(STORES.meta);

    plantsStore.clear();
    suppliesStore.clear();
    payoutsStore.clear();
    helpersStore.clear();

    for (const p of payload.plants) plantsStore.put(p);
    for (const s of payload.supplies) suppliesStore.put(s);
    for (const pay of payload.payouts) payoutsStore.put(pay);
    for (const h of payload.helpers) helpersStore.put(h);
    metaStore.put({ key: 'settings', value: { ...DEFAULT_SETTINGS, ...payload.settings } });

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearBusinessRecords(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.plants, STORES.supplies, STORES.payouts], 'readwrite');
    tx.objectStore(STORES.plants).clear();
    tx.objectStore(STORES.supplies).clear();
    tx.objectStore(STORES.payouts).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function buildBackupPayload(data: {
  plants: PlantItem[];
  supplies: SupplyExpense[];
  payouts: HelperPayout[];
  helpers: Helper[];
  settings: AppSettings;
}): BackupPayload {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    settings: data.settings,
    helpers: data.helpers,
    plants: data.plants,
    supplies: data.supplies,
    payouts: data.payouts,
  };
}
