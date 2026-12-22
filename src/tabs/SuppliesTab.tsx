import React, { useMemo, useState } from 'react';
import { Edit3, Package, Plus, Trash2 } from 'lucide-react';
import { AppSettings, SupplyCategory, SupplyExpense } from '../types';
import { formatMoney, formatShortDate } from '../utils/format';
import {
  getBulkSuppliesTotal,
  getUnitStockSuppliesTotal,
  isBulkSupplyCategory,
} from '../utils/profit';

interface Props {
  supplies: SupplyExpense[];
  settings: AppSettings;
  onAddSupply: () => void;
  onEditSupply: (supply: SupplyExpense) => void;
  onDeleteSupply: (id: string) => Promise<void>;
}

const CATEGORY_META: Record<
  SupplyCategory,
  { label: string; badgeBg: string; badgeText: string }
> = {
  pot: { label: 'Pots', badgeBg: 'bg-[#FBECE6]', badgeText: 'text-[#B45337]' },
  compost: { label: 'Compost', badgeBg: 'bg-[#EFECE1]', badgeText: 'text-[#6A5738]' },
  stones: { label: 'Stones', badgeBg: 'bg-[#E9EEF0]', badgeText: 'text-[#445B66]' },
  plant: { label: 'Plants', badgeBg: 'bg-[#E6F3EC]', badgeText: 'text-[#1F5A3D]' },
  other: { label: 'Other', badgeBg: 'bg-[#F2EEF5]', badgeText: 'text-[#5F4B73]' },
};

export const SuppliesTab: React.FC<Props> = ({
  supplies,
  settings,
  onAddSupply,
  onEditSupply,
  onDeleteSupply,
}) => {
  const [filterCat, setFilterCat] = useState<'all' | SupplyCategory>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const totalsByCategory = useMemo(() => {
    const totals: Record<SupplyCategory, number> = {
      pot: 0,
      compost: 0,
      stones: 0,
      plant: 0,
      other: 0,
    };
    for (const s of supplies) {
      totals[s.category] = (totals[s.category] ?? 0) + s.totalCost;
    }
    return totals;
  }, [supplies]);

  const grandTotal = useMemo(
    () => supplies.reduce((sum, s) => sum + s.totalCost, 0),
    [supplies],
  );
  const bulkTotal = useMemo(() => getBulkSuppliesTotal(supplies), [supplies]);
  const unitStockTotal = useMemo(() => getUnitStockSuppliesTotal(supplies), [supplies]);

  const visible = useMemo(
    () => (filterCat === 'all' ? supplies : supplies.filter((s) => s.category === filterCat)),
    [supplies, filterCat],
  );

  return (
    <div className="space-y-4">
      {/* Summary Header Card */}
      <div className="rounded-3xl bg-white p-5 border border-[#E6E2D8] shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#64756C]">
              Total Supplies Investment
            </div>
            <div className="text-2xl font-extrabold text-[#1A2620] mt-0.5">
              {formatMoney(grandTotal, settings.currencySymbol)}
            </div>
          </div>
          <button
            type="button"
            onClick={onAddSupply}
            className="px-3.5 py-2.5 rounded-2xl bg-[#1F5A3D] text-white text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-xs active:scale-95 transition"
          >
            <Plus className="w-4 h-4" /> Buy Supply
          </button>
        </div>

        {/* Split between Per-Unit Stock and Bulk Expenses */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-[#EBF4EE] border border-[#D4E6DB]">
            <div className="text-[11px] font-semibold text-[#2E5E46]">
              Per-Unit Stock (Pots &amp; Plants)
            </div>
            <div className="text-sm font-extrabold text-[#1F5A3D] mt-0.5">
              {formatMoney(unitStockTotal, settings.currencySymbol)}
            </div>
            <div className="text-[10px] text-[#4C735F]">Reimbursed per sold plant</div>
          </div>

          <div className="p-3 rounded-xl bg-[#FBF4EB] border border-[#EFE0CB]">
            <div className="text-[11px] font-semibold text-[#7D5224]">
              Bulk Expenses (Compost/Stones)
            </div>
            <div className="text-sm font-extrabold text-[#8A5A2B] mt-0.5">
              {formatMoney(bulkTotal, settings.currencySymbol)}
            </div>
            <div className="text-[10px] text-[#9A6E3E]">Deducted from Business Profit</div>
          </div>
        </div>

        {/* Category Breakdown Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(['pot', 'compost', 'stones', 'plant'] as SupplyCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(filterCat === cat ? 'all' : cat)}
              className={`p-2.5 rounded-xl border text-left transition ${
                filterCat === cat
                  ? 'border-[#1F5A3D] bg-[#EBF4EE]'
                  : 'border-[#EFECE4] bg-[#FAF8F3]'
              }`}
            >
              <div className="text-[11px] font-semibold text-[#5C6E64]">
                {CATEGORY_META[cat].label}
              </div>
              <div className="text-sm font-extrabold text-[#1A2620] mt-0.5">
                {formatMoney(totalsByCategory[cat], settings.currencySymbol)}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {(['all', 'pot', 'compost', 'stones', 'plant', 'other'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition ${
              filterCat === cat
                ? 'bg-[#1F5A3D] text-white'
                : 'bg-white border border-[#E6E2D8] text-[#4C5E54]'
            }`}
          >
            {cat === 'all' ? `All (${supplies.length})` : CATEGORY_META[cat].label}
          </button>
        ))}
      </div>

      {/* Expense List */}
      {visible.length === 0 ? (
        <div className="rounded-3xl bg-white border border-dashed border-[#D3CDC0] p-8 text-center space-y-2.5">
          <Package className="w-9 h-9 text-[#92A89C] mx-auto" />
          <div className="text-sm font-bold text-[#1A2620]">No supply purchases logged</div>
          <p className="text-xs text-[#64756C]">
            Log your pots, bulk compost bags, sacks of pebbles, or starter plants here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {visible.map((item) => {
            const meta = CATEGORY_META[item.category];
            const bulk = isBulkSupplyCategory(item.category);
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-4 border border-[#E6E2D8] shadow-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${meta.badgeBg} ${meta.badgeText}`}
                      >
                        {meta.label}
                      </span>
                      {bulk && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#FBF4EB] text-[#8A5A2B]">
                          Bulk Expense
                        </span>
                      )}
                      <span className="text-[11px] text-[#78887F]">
                        {formatShortDate(item.date)}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-[#1A2620] mt-1">{item.name}</h4>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-base font-extrabold text-[#1A2620]">
                      {formatMoney(item.totalCost, settings.currencySymbol)}
                    </div>
                    {!bulk && (
                      <div className="text-[11px] font-semibold text-[#2D7A53]">
                        {formatMoney(item.unitCost, settings.currencySymbol)} / unit
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#F2EFE7] text-xs">
                  <div className="text-[#64756C] truncate pr-2">
                    Qty: <strong>{item.quantity}</strong> {item.unitLabel}
                    {item.notes ? ` • ${item.notes}` : ''}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditSupply(item)}
                      className="p-1.5 rounded-lg bg-[#F5F2EA] text-[#45564D]"
                      aria-label="Edit supply"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteId === item.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteSupply(item.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-1 rounded-lg bg-red-600 text-white text-[10px] font-bold"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="p-1.5 rounded-lg bg-red-50 text-red-600"
                        aria-label="Delete supply"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
