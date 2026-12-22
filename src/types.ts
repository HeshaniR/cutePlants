export type SupplyCategory = 'pot' | 'compost' | 'stones' | 'plant' | 'other';

export const BULK_SUPPLY_CATEGORIES: SupplyCategory[] = ['compost', 'stones', 'other'];

export interface SupplyExpense {
  id: string;
  category: SupplyCategory;
  name: string;
  quantity: number;
  unitLabel: string;
  totalCost: number;
  unitCost: number;
  date: string; // YYYY-MM-DD
  notes?: string;
  createdAt: number;
}

export interface PlantMaterials {
  potCost: number;
  basePlantCost: number;
  otherCost: number;
  /** @deprecated Legacy optional fields kept for restoring older backups */
  compostCost?: number;
  /** @deprecated Legacy optional fields kept for restoring older backups */
  stonesCost?: number;
}

export type CommissionBasis =
  | 'profit_after_materials_and_fixed'
  | 'profit_after_materials'
  | 'sale_price';

export type PayType = 'fixed' | 'percent';
export type HelperStage = 'potting' | 'sale' | 'any';

export interface Helper {
  id: string;
  name: string;
  roleLabel: string;
  stage: HelperStage;
  payType: PayType;
  defaultRate: number; // Fixed Rs. amount or % rate
  active: boolean;
  createdAt: number;
}

export interface HelperAllocation {
  helperId: string;
  helperName: string; // Snapshot for historical readability
  roleLabel: string;
  stage: 'potting' | 'sale';
  payType: PayType;
  rate: number; // Fixed Rs. or % rate applied
  amount: number; // Calculated Rs. earned
  customAmount?: number | null; // Optional manual Rs. override for % helpers
}

export interface SaleRecord {
  soldAt: string; // YYYY-MM-DD
  soldTimestamp: number;
  salePrice: number;
  customerName?: string;
  commissionBasis: CommissionBasis;
  materialReimbursement: number;
  helperShares: HelperAllocation[];
  totalHelperShares: number;
  ownerNetProfit: number;
}

export interface PlantItem {
  id: string;
  name: string;
  category: string;
  potSize: 'Small' | 'Medium' | 'Large';
  notes?: string;
  photoDataUrl?: string;
  listingPrice: number;
  materials: PlantMaterials;
  pottingHelpers: HelperAllocation[];
  status: 'available' | 'sold';
  pottedDate: string; // YYYY-MM-DD
  createdAt: number;
  sale?: SaleRecord;
}

export interface HelperPayout {
  id: string;
  helperId: string;
  helperName: string; // Snapshot
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: number;
}

export interface AppSettings {
  businessName: string;
  phoneNumber: string;
  currencySymbol: string;
  commissionBasis: CommissionBasis;
  pottingEarnsOn: 'sold' | 'potted';
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  settings: AppSettings;
  helpers: Helper[];
  plants: PlantItem[];
  supplies: SupplyExpense[];
  payouts: HelperPayout[];
}

export type TabId = 'home' | 'plants' | 'supplies' | 'profits' | 'settings';
