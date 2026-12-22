import React, { useMemo } from 'react';
import {
  ArrowRight,
  Camera,
  Coins,
  Package,
  ShoppingBag,
  Sparkles,
  Sprout,
  Users,
} from 'lucide-react';
import { AppSettings, Helper, HelperPayout, PlantItem, SupplyExpense, TabId } from '../types';
import { formatMoney, formatShortDate } from '../utils/format';
import {
  buildHelperLedger,
  calculateBusinessNetProfit,
  getBulkSuppliesTotal,
  getUnitStockSuppliesTotal,
} from '../utils/profit';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { GrowthGardenCard } from '../components/GrowthGardenCard';
import { CuteLogo } from '../components/CuteLogo';

interface Props {
  plants: PlantItem[];
  supplies: SupplyExpense[];
  payouts: HelperPayout[];
  helpers: Helper[];
  settings: AppSettings;
  onCapturePlant: () => void;
  onAddSupply: () => void;
  onNavigate: (tab: TabId) => void;
  onOpenPlant: (plant: PlantItem) => void;
  onLoadSampleData: () => Promise<void>;
}

export const HomeTab: React.FC<Props> = ({
  plants,
  supplies,
  payouts,
  helpers,
  settings,
  onCapturePlant,
  onAddSupply,
  onNavigate,
  onOpenPlant,
  onLoadSampleData,
}) => {
  const {
    availablePlants,
    soldPlants,
    totalRevenue,
    totalOwnerSalesProfit,
    totalDirectCostsReimbursed,
    totalBulkExpenses,
    totalUnitStockSpent,
    businessNetProfit,
  } = useMemo(() => {
    const avail: PlantItem[] = [];
    const sold: PlantItem[] = [];
    let revenue = 0;
    let ownerSalesProfit = 0;
    let directCostsReimbursed = 0;

    for (const p of plants) {
      if (p.status === 'sold' && p.sale) {
        sold.push(p);
        revenue += p.sale.salePrice;
        ownerSalesProfit += p.sale.ownerNetProfit;
        directCostsReimbursed += p.sale.materialReimbursement;
      } else if (p.status === 'available') {
        avail.push(p);
      }
    }

    const bulkExpenses = getBulkSuppliesTotal(supplies);
    const unitStockSpent = getUnitStockSuppliesTotal(supplies);

    return {
      availablePlants: avail,
      soldPlants: sold,
      totalRevenue: revenue,
      totalOwnerSalesProfit: ownerSalesProfit,
      totalDirectCostsReimbursed: directCostsReimbursed,
      totalBulkExpenses: bulkExpenses,
      totalUnitStockSpent: unitStockSpent,
      businessNetProfit: calculateBusinessNetProfit(ownerSalesProfit, supplies),
    };
  }, [plants, supplies]);

  const ledger = useMemo(
    () => buildHelperLedger(helpers, plants, payouts, settings),
    [helpers, plants, payouts, settings],
  );

  const totalHelperOwed = ledger.reduce((sum, h) => sum + Math.max(0, h.owed), 0);
  const isEmpty = plants.length === 0 && supplies.length === 0;

  return (
    <div className="space-y-5">
      {/* Hero Summary Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#1F5A3D] via-[#236645] to-[#17462F] text-white p-5 shadow-lg relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/10 blur-xs pointer-events-none" />
        <div className="relative">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#CBE8D8]">
              Business Net Profit
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold">
              {soldPlants.length} Sold • {availablePlants.length} Ready
            </span>
          </div>

          <div className="text-3xl font-extrabold tracking-tight mt-1">
            <AnimatedCounter
              value={businessNetProfit}
              formatter={(n) => formatMoney(n, settings.currencySymbol)}
            />
          </div>
          <div className="text-[11px] text-[#CBE8D8] mt-0.5">
            Plant sales profit ({formatMoney(totalOwnerSalesProfit, settings.currencySymbol)}) − bulk
            compost &amp; stones ({formatMoney(totalBulkExpenses, settings.currencySymbol)})
          </div>

          <div className="grid grid-cols-3 gap-2.5 mt-4 pt-4 border-t border-white/15 text-xs">
            <div>
              <div className="text-[#BEE0CE] text-[11px]">Total Sales</div>
              <div className="font-bold text-sm mt-0.5">
                <AnimatedCounter
                  value={totalRevenue}
                  formatter={(n) => formatMoney(n, settings.currencySymbol)}
                />
              </div>
            </div>
            <div>
              <div className="text-[#BEE0CE] text-[11px]">Bulk Costs</div>
              <div className="font-bold text-sm mt-0.5">
                {formatMoney(totalBulkExpenses, settings.currencySymbol)}
              </div>
            </div>
            <div>
              <div className="text-[#BEE0CE] text-[11px]">Team Owed</div>
              <div className="font-bold text-sm mt-0.5 text-[#FFD3C2]">
                {formatMoney(totalHelperOwed, settings.currencySymbol)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* First-time welcome helper */}
      {isEmpty && (
        <div className="rounded-2xl bg-white p-5 border border-[#DCE8E0] space-y-3 shadow-xs">
          <div className="flex items-center gap-2.5 text-[#1F5A3D]">
            <Sparkles className="w-5 h-5" />
            <h3 className="font-bold text-base">Welcome to {settings.businessName}!</h3>
          </div>
          <p className="text-xs text-[#55665D] leading-relaxed">
            Log your pots, starter plants, and bulk compost/stones in Supplies — or capture your
            first potted plant right away. You can also load sample nursery data to preview how
            team profit sharing works.
          </p>
          <button
            type="button"
            onClick={onLoadSampleData}
            className="w-full py-2.5 rounded-xl bg-[#EBF4EE] text-[#1F5A3D] font-bold text-xs active:scale-[0.99] transition"
          >
            Load Sample Nursery Data to Preview
          </button>
        </div>
      )}

      {/* Quick Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onCapturePlant}
          className="flex items-center gap-2.5 sm:gap-3 p-3 sm:p-4 rounded-2xl bg-white border border-[#E6E2D8] shadow-xs active:scale-[0.98] transition text-left"
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#E7F3EC] text-[#1F5A3D] flex items-center justify-center shrink-0">
            <Camera className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-[#1A2620] leading-tight">Capture Plant</div>
            <div className="text-[10px] sm:text-[11px] text-[#64756C]">Photo &amp; price</div>
          </div>
        </button>

        <button
          type="button"
          onClick={onAddSupply}
          className="flex items-center gap-2.5 sm:gap-3 p-3 sm:p-4 rounded-2xl bg-white border border-[#E6E2D8] shadow-xs active:scale-[0.98] transition text-left"
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#FBECE6] text-[#C86D51] flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-[#1A2620] leading-tight">Buy Supplies</div>
            <div className="text-[10px] sm:text-[11px] text-[#64756C]">Pots, compost, stones</div>
          </div>
        </button>
      </div>

      {/* Interactive Nursery Growth Milestone Garden */}
      <GrowthGardenCard soldCount={soldPlants.length} availableCount={availablePlants.length} />

      {/* Helper Balances Preview */}
      <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#1F5A3D]" />
            <h3 className="text-sm font-bold text-[#1A2620]">
              Team Balances ({ledger.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profits')}
            className="text-xs font-bold text-[#1F5A3D] flex items-center gap-1"
          >
            Settle <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {ledger.length === 0 ? (
          <div className="text-xs text-[#64756C] p-3 rounded-xl bg-[#F8F6F1]">
            No team members added yet. Add helpers in Settings or Profits.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {ledger.slice(0, 4).map((member) => (
              <div key={member.helperId} className="p-3 rounded-xl bg-[#F8F6F1]">
                <div className="text-[11px] font-semibold text-[#516359] truncate">
                  {member.name}
                </div>
                <div className="text-base font-extrabold text-[#1A2620] mt-0.5">
                  {formatMoney(Math.max(0, member.owed), settings.currencySymbol)}
                </div>
                <div className="text-[10px] text-[#78887F] truncate">
                  {member.roleLabel} • {member.payType === 'fixed' ? 'Fixed' : `${member.defaultRate}%`}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pot & Plant Stock Cost Recovery Tracker */}
      {totalUnitStockSpent > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#1A2620] flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-[#2D7A53]" />
              Pot &amp; Plant Stock Recovery
            </span>
            <span className="font-bold text-[#1F5A3D]">
              {Math.min(100, Math.round((totalDirectCostsReimbursed / totalUnitStockSpent) * 100))}%
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[#ECE8DD] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#2D7A53] transition-all"
              style={{
                width: `${Math.min(100, (totalDirectCostsReimbursed / totalUnitStockSpent) * 100)}%`,
              }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-[#64756C]">
            <span>
              Recovered from sales:{' '}
              <strong>{formatMoney(totalDirectCostsReimbursed, settings.currencySymbol)}</strong>
            </span>
            <span>
              Pots &amp; plants bought:{' '}
              <strong>{formatMoney(totalUnitStockSpent, settings.currencySymbol)}</strong>
            </span>
          </div>
        </div>
      )}

      {/* Ready to Sell Plants */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-[#1A2620]">
            Ready to Sell ({availablePlants.length})
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('plants')}
            className="text-xs font-bold text-[#1F5A3D] flex items-center gap-1"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {availablePlants.length === 0 ? (
          <div className="rounded-2xl bg-white border border-dashed border-[#D5CFC2] p-6 text-center flex flex-col items-center">
            <CuteLogo mood="sleepy" size={52} className="mb-2" />
            <p className="text-xs font-medium text-[#64756C]">
              No available plants yet. Tap Capture Plant to wake Pip up!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {availablePlants.slice(0, 4).map((plant) => (
              <button
                key={plant.id}
                type="button"
                onClick={() => onOpenPlant(plant)}
                className="bg-white rounded-2xl overflow-hidden border border-[#E6E2D8] shadow-xs text-left active:scale-[0.98] transition"
              >
                <div className="h-32 bg-[#E2EFE7] relative">
                  {plant.photoDataUrl ? (
                    <img
                      src={plant.photoDataUrl}
                      alt={plant.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#1F5A3D]/40">
                      <Sprout className="w-9 h-9" />
                    </div>
                  )}
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-white/95 text-[11px] font-extrabold text-[#1F5A3D] shadow-xs">
                    {formatMoney(plant.listingPrice, settings.currencySymbol)}
                  </span>
                </div>
                <div className="p-2.5">
                  <div className="text-xs font-bold text-[#1A2620] truncate">{plant.name}</div>
                  <div className="text-[10px] text-[#64756C] mt-0.5">
                    {plant.potSize} • {plant.category}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Recent Supplies */}
      {supplies.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-bold text-[#1A2620]">Recent Supply Purchases</h3>
            <button
              type="button"
              onClick={() => onNavigate('supplies')}
              className="text-xs font-bold text-[#1F5A3D] flex items-center gap-1"
            >
              All Supplies <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="bg-white rounded-2xl border border-[#E6E2D8] divide-y divide-[#F0ECE2]">
            {supplies.slice(0, 3).map((sup) => (
              <div key={sup.id} className="px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#F5F1E8] text-[#6F5843] flex items-center justify-center shrink-0">
                    <Package className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#1A2620] truncate">{sup.name}</div>
                    <div className="text-[11px] text-[#64756C]">
                      {sup.quantity} {sup.unitLabel} • {formatShortDate(sup.date)}
                    </div>
                  </div>
                </div>
                <div className="text-xs font-extrabold text-[#1A2620] shrink-0 ml-2">
                  {formatMoney(sup.totalCost, settings.currencySymbol)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
