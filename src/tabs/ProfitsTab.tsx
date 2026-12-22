import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Trash2, UserPlus, Users, Wallet } from 'lucide-react';
import { AppSettings, Helper, HelperPayout, PlantItem, SupplyExpense } from '../types';
import { formatMoney, formatShortDate, isDateInPeriod } from '../utils/format';
import {
  buildHelperLedger,
  calculateBusinessNetProfit,
  getBulkSuppliesTotal,
  getUnitStockSuppliesTotal,
} from '../utils/profit';

interface Props {
  plants: PlantItem[];
  supplies: SupplyExpense[];
  payouts: HelperPayout[];
  helpers: Helper[];
  settings: AppSettings;
  onRecordPayout: (helperId: string, helperName: string, owed: number) => void;
  onDeletePayout: (id: string) => Promise<void>;
  onAddHelper: () => void;
  onOpenPlant: (plant: PlantItem) => void;
}

type PeriodFilter = 'all' | 'this_month' | 'last_month' | 'this_week';

export const ProfitsTab: React.FC<Props> = ({
  plants,
  supplies,
  payouts,
  helpers,
  settings,
  onRecordPayout,
  onDeletePayout,
  onAddHelper,
  onOpenPlant,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('all');

  const periodSoldPlants = useMemo(
    () =>
      plants.filter(
        (p) => p.status === 'sold' && p.sale && isDateInPeriod(p.sale.soldAt, period),
      ),
    [plants, period],
  );

  const periodSupplies = useMemo(
    () => supplies.filter((s) => isDateInPeriod(s.date, period)),
    [supplies, period],
  );

  const periodBulkExpenses = useMemo(() => getBulkSuppliesTotal(periodSupplies), [periodSupplies]);
  const periodUnitStockSpent = useMemo(
    () => getUnitStockSuppliesTotal(periodSupplies),
    [periodSupplies],
  );

  const periodStats = useMemo(() => {
    let revenue = 0;
    let materialReimbursement = 0;
    let totalHelperShares = 0;
    let ownerSalesProfit = 0;
    const perHelperEarned = new Map<string, { name: string; amount: number }>();

    for (const p of periodSoldPlants) {
      if (!p.sale) continue;
      revenue += p.sale.salePrice;
      materialReimbursement += p.sale.materialReimbursement;
      totalHelperShares += p.sale.totalHelperShares;
      ownerSalesProfit += p.sale.ownerNetProfit;

      for (const sh of p.sale.helperShares) {
        const cur = perHelperEarned.get(sh.helperId) ?? { name: sh.helperName, amount: 0 };
        cur.amount += sh.amount;
        perHelperEarned.set(sh.helperId, cur);
      }
    }

    const businessNetProfit = calculateBusinessNetProfit(ownerSalesProfit, periodSupplies);

    return {
      revenue,
      materialReimbursement,
      totalHelperShares,
      ownerSalesProfit,
      businessNetProfit,
      perHelperBreakdown: Array.from(perHelperEarned.values()),
    };
  }, [periodSoldPlants, periodSupplies]);

  const ledger = useMemo(
    () => buildHelperLedger(helpers, plants, payouts, settings),
    [helpers, plants, payouts, settings],
  );

  return (
    <div className="space-y-5">
      {/* Period Selector */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'all', label: 'All Time' },
            { id: 'this_month', label: 'This Month' },
            { id: 'last_month', label: 'Last Month' },
            { id: 'this_week', label: 'Last 7 Days' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setPeriod(item.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1.5 transition ${
              period === item.id
                ? 'bg-[#1F5A3D] text-white shadow-xs'
                : 'bg-white border border-[#E6E2D8] text-[#4C5E54]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            {item.label}
          </button>
        ))}
      </div>

      {/* Financial Split Summary */}
      <div className="bg-white rounded-3xl p-5 border border-[#E6E2D8] shadow-xs space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#64756C]">
              Business Net Profit
            </div>
            <div
              className={`text-2xl font-extrabold mt-0.5 ${
                periodStats.businessNetProfit < 0 ? 'text-[#C86D51]' : 'text-[#1F5A3D]'
              }`}
            >
              {formatMoney(periodStats.businessNetProfit, settings.currencySymbol)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#64756C]">Total Sales ({periodSoldPlants.length})</div>
            <div className="text-base font-extrabold text-[#1A2620]">
              {formatMoney(periodStats.revenue, settings.currencySymbol)}
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-3 border-t border-[#F0ECE2] text-xs">
          <div className="flex justify-between">
            <span className="text-[#55665D]">1. Direct Costs Reimbursed (Pots &amp; Plants)</span>
            <span className="font-bold text-[#1A2620]">
              {formatMoney(periodStats.materialReimbursement, settings.currencySymbol)}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-[#55665D]">2. Team Helper Shares (All Helpers)</span>
            <span className="font-bold text-[#C86D51]">
              {formatMoney(periodStats.totalHelperShares, settings.currencySymbol)}
            </span>
          </div>

          {periodStats.perHelperBreakdown.length > 0 && (
            <div className="pl-3 border-l-2 border-[#EFECE4] space-y-1 text-[11px] text-[#64756C]">
              {periodStats.perHelperBreakdown.map((h) => (
                <div key={h.name} className="flex justify-between">
                  <span>{h.name}</span>
                  <span className="font-semibold text-[#45564D]">
                    {formatMoney(h.amount, settings.currencySymbol)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between pt-2 border-t border-[#F0ECE2]">
            <span className="font-semibold text-[#33453B]">Owner Profit from Plant Sales</span>
            <span className="font-bold text-[#1F5A3D]">
              {formatMoney(periodStats.ownerSalesProfit, settings.currencySymbol)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#7D5224]">− Bulk Supplies (Compost, Stones, Other)</span>
            <span className="font-bold text-[#8A5A2B]">
              -{formatMoney(periodBulkExpenses, settings.currencySymbol)}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-[#F0ECE2]">
            <span className="font-bold text-[#1A2620]">= Business Net Profit</span>
            <span
              className={`font-extrabold ${
                periodStats.businessNetProfit < 0 ? 'text-[#C86D51]' : 'text-[#1F5A3D]'
              }`}
            >
              {formatMoney(periodStats.businessNetProfit, settings.currencySymbol)}
            </span>
          </div>
          <div className="flex justify-between text-[11px] text-[#78887F] pt-1">
            <span>Pots &amp; starter plants bought in period</span>
            <span>{formatMoney(periodUnitStockSpent, settings.currencySymbol)}</span>
          </div>
        </div>
      </div>

      {/* Generalized Team Earnings & Payout Settlements */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-[#1A2620] flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#1F5A3D]" />
            Team Earnings &amp; Settlements
          </h3>
          <button
            type="button"
            onClick={onAddHelper}
            className="text-xs font-bold text-[#1F5A3D] flex items-center gap-1"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add Helper
          </button>
        </div>

        {ledger.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center border border-dashed border-[#D5CFC2] text-xs text-[#64756C]">
            No helpers yet. Tap <strong>Add Helper</strong> to add planters, sales referrers, or
            delivery helpers.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ledger.map((member) => (
            <div
              key={member.helperId}
              className={`bg-white rounded-2xl p-4 border shadow-xs space-y-3 ${
                member.active ? 'border-[#E6E2D8]' : 'border-[#E6E2D8] opacity-80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-[#1A2620] truncate">
                      {member.name}
                    </span>
                    {!member.active && (
                      <span className="px-2 py-0.5 rounded-md bg-[#EFECE4] text-[#64756C] text-[10px] font-bold">
                        Archived
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#64756C]">
                    {member.roleLabel} •{' '}
                    {member.payType === 'fixed'
                      ? `${formatMoney(member.defaultRate, settings.currencySymbol)} fixed`
                      : `${member.defaultRate}% commission`}
                    {member.pottingCount > 0 ? ` • ${member.pottingCount} potted` : ''}
                    {member.saleCount > 0
                      ? ` • ${member.saleCount} ${member.saleCount === 1 ? 'sale' : 'sales'}`
                      : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRecordPayout(member.helperId, member.name, member.owed)}
                  className="px-3.5 py-2 rounded-xl bg-[#1F5A3D] text-white text-xs font-bold flex items-center gap-1.5 shrink-0 active:scale-95 transition"
                >
                  <Wallet className="w-3.5 h-3.5" /> Pay Now
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#F2EFE7] text-xs">
                <div>
                  <div className="text-[10px] text-[#78887F] uppercase font-semibold">Earned</div>
                  <div className="font-bold text-[#1A2620] mt-0.5">
                    {formatMoney(member.earned, settings.currencySymbol)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#78887F] uppercase font-semibold">Paid</div>
                  <div className="font-bold text-[#2D7A53] mt-0.5">
                    {formatMoney(member.paid, settings.currencySymbol)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#78887F] uppercase font-semibold">
                    Balance Owed
                  </div>
                  <div
                    className={`font-extrabold mt-0.5 ${
                      member.owed > 0 ? 'text-[#C86D51]' : 'text-[#1F5A3D]'
                    }`}
                  >
                    {formatMoney(Math.max(0, member.owed), settings.currencySymbol)}
                  </div>
                </div>
              </div>
            </div>
          ))}
          </div>
        )}
      </div>

      {/* Per-Sale Profit Ledger */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-[#1A2620] px-1">
          Sales Breakdown ({periodSoldPlants.length})
        </h3>
        {periodSoldPlants.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center border border-dashed border-[#D5CFC2] text-xs text-[#64756C]">
            No completed sales in this period yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {periodSoldPlants.map((plant) => (
              <button
                key={plant.id}
                type="button"
                onClick={() => onOpenPlant(plant)}
                className="w-full text-left bg-white rounded-2xl p-3.5 border border-[#E6E2D8] shadow-xs space-y-2 active:scale-[0.99] transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#1A2620] truncate">{plant.name}</div>
                    <div className="text-[11px] text-[#64756C]">
                      {formatShortDate(plant.sale!.soldAt)}
                      {plant.sale?.customerName ? ` • ${plant.sale.customerName}` : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-extrabold text-[#1A2620]">
                      {formatMoney(plant.sale!.salePrice, settings.currencySymbol)}
                    </div>
                    <div className="text-[11px] font-bold text-[#1F5A3D]">
                      Sale Profit: {formatMoney(plant.sale!.ownerNetProfit, settings.currencySymbol)}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                  <span className="px-2 py-0.5 rounded-md bg-[#F2F0E8] text-[#4C5E54]">
                    Direct: {formatMoney(plant.sale!.materialReimbursement, settings.currencySymbol)}
                  </span>
                  {plant.sale!.helperShares.map((sh, idx) => (
                    <span
                      key={`${sh.stage}_${sh.helperId}_${idx}`}
                      className={`px-2 py-0.5 rounded-md ${
                        sh.stage === 'sale'
                          ? 'bg-[#FBECE6] text-[#C86D51]'
                          : 'bg-[#FBF2E6] text-[#8A5A2B]'
                      }`}
                    >
                      {sh.helperName}: {formatMoney(sh.amount, settings.currencySymbol)}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Payout History */}
      {payouts.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-sm font-bold text-[#1A2620] px-1">Payout History</h3>
          <div className="bg-white rounded-2xl border border-[#E6E2D8] divide-y divide-[#F0ECE2]">
            {payouts.map((pay) => (
              <div key={pay.id} className="px-4 py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-[#2D7A53] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#1A2620]">Paid {pay.helperName}</div>
                    <div className="text-[11px] text-[#64756C] truncate">
                      {formatShortDate(pay.date)}
                      {pay.note ? ` • ${pay.note}` : ''}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-extrabold text-[#1F5A3D]">
                    {formatMoney(pay.amount, settings.currencySymbol)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeletePayout(pay.id)}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                    aria-label="Delete payout"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
