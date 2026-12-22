import React, { useState } from 'react';
import { X } from 'lucide-react';
import { AppSettings, SupplyCategory, SupplyExpense } from '../types';
import { formatMoney, generateId, todayISO } from '../utils/format';
import { isBulkSupplyCategory } from '../utils/profit';

interface Props {
  initialSupply?: SupplyExpense | null;
  settings: AppSettings;
  onSave: (supply: SupplyExpense) => Promise<void>;
  onClose: () => void;
}

const CATEGORIES: Array<{
  id: SupplyCategory;
  label: string;
  defaultUnit: string;
  defaultQty: string;
  hint: string;
}> = [
  { id: 'pot', label: 'Pots', defaultUnit: 'pots', defaultQty: '10', hint: 'e.g., 6-inch Clay Pots' },
  {
    id: 'compost',
    label: 'Compost',
    defaultUnit: 'bags',
    defaultQty: '1',
    hint: 'e.g., Organic Compost 10kg Bag',
  },
  {
    id: 'stones',
    label: 'Stones',
    defaultUnit: 'sacks',
    defaultQty: '1',
    hint: 'e.g., White River Pebbles Sack',
  },
  {
    id: 'plant',
    label: 'Plants',
    defaultUnit: 'plants',
    defaultQty: '10',
    hint: 'e.g., Wholesale Cuttings',
  },
  {
    id: 'other',
    label: 'Other',
    defaultUnit: 'items',
    defaultQty: '1',
    hint: 'e.g., Fertilizer, Gardening Tools',
  },
];

export const SupplyFormModal: React.FC<Props> = ({
  initialSupply,
  settings,
  onSave,
  onClose,
}) => {
  const [category, setCategory] = useState<SupplyCategory>(initialSupply?.category ?? 'pot');
  const [name, setName] = useState(initialSupply?.name ?? '');
  const [quantity, setQuantity] = useState(initialSupply ? String(initialSupply.quantity) : '10');
  const [unitLabel, setUnitLabel] = useState(initialSupply?.unitLabel ?? 'pots');
  const [totalCost, setTotalCost] = useState(initialSupply ? String(initialSupply.totalCost) : '');
  const [date, setDate] = useState(initialSupply?.date ?? todayISO());
  const [notes, setNotes] = useState(initialSupply?.notes ?? '');
  const [saving, setSaving] = useState(false);

  const selectedMeta = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];
  const isBulk = isBulkSupplyCategory(category);
  const numQty = Math.max(1, Number(quantity) || 1);
  const numTotal = Math.max(0, Number(totalCost) || 0);
  const computedUnitCost = numQty > 0 ? Math.round((numTotal / numQty) * 100) / 100 : 0;

  const handleCategoryChange = (cat: SupplyCategory) => {
    setCategory(cat);
    if (!initialSupply) {
      const meta = CATEGORIES.find((c) => c.id === cat);
      if (meta) {
        setUnitLabel(meta.defaultUnit);
        setQuantity(meta.defaultQty);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || numTotal <= 0) return;
    setSaving(true);
    try {
      await onSave({
        id: initialSupply?.id ?? generateId('sup'),
        category,
        name: name.trim(),
        quantity: numQty,
        unitLabel: unitLabel.trim() || 'units',
        totalCost: numTotal,
        unitCost: computedUnitCost,
        date,
        notes: notes.trim() || undefined,
        createdAt: initialSupply?.createdAt ?? Date.now(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Supply Purchase"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg max-h-[92dvh] flex flex-col bg-[#F6F4EE] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#E6E2D8]">
          <div>
            <h2 className="text-lg font-bold text-[#1A2620]">
              {initialSupply ? 'Edit Supply Purchase' : 'Log Supply Purchase'}
            </h2>
            <p className="text-xs text-[#64756C]">Track pots, bulk compost, stones &amp; starter plants</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#F0ECE2] text-[#45564D]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          {/* Category Pills */}
          <div className="grid grid-cols-5 gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className={`py-2.5 rounded-xl text-xs font-bold transition ${
                  category === cat.id
                    ? 'bg-[#1F5A3D] text-white shadow-xs'
                    : 'bg-white border border-[#E6E2D8] text-[#4C5E54]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#516359] uppercase mb-1">
                Item Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={selectedMeta.hint}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm font-medium focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#516359] uppercase mb-1">
                  Total Paid ({settings.currencySymbol}) *
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={totalCost}
                  onChange={(e) => setTotalCost(e.target.value)}
                  placeholder="2500"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-base font-bold text-[#1F5A3D] focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#516359] uppercase mb-1">
                  Purchase Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm font-medium focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#516359] uppercase mb-1">
                  {isBulk ? 'Quantity (bags / sacks)' : 'Quantity (count)'}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm font-bold focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#516359] uppercase mb-1">
                  Unit Label
                </label>
                <input
                  type="text"
                  value={unitLabel}
                  onChange={(e) => setUnitLabel(e.target.value)}
                  placeholder={selectedMeta.defaultUnit}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                />
              </div>
            </div>

            {isBulk ? (
              <div className="p-3 rounded-xl bg-[#FBF4EB] border border-[#F0DEC8] text-xs text-[#7D5224]">
                <strong>Bulk Nursery Expense:</strong> Deducted automatically from your overall
                Business Net Profit — no need to split it per single plant.
              </div>
            ) : (
              numTotal > 0 && (
                <div className="p-3 rounded-xl bg-[#EBF4EE] text-xs text-[#1F5A3D] flex items-center justify-between">
                  <span>Auto cost per {unitLabel || 'unit'} (for quick plant pricing):</span>
                  <strong className="text-sm">
                    {formatMoney(computedUnitCost, settings.currencySymbol)}
                  </strong>
                </div>
              )
            )}

            <div>
              <label className="block text-xs font-semibold text-[#516359] uppercase mb-1">
                Supplier / Notes (optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Bought from pottery shop"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || !name.trim() || numTotal <= 0}
            className="w-full py-3.5 rounded-2xl bg-[#1F5A3D] text-white font-bold text-base shadow-md active:scale-[0.99] transition disabled:opacity-60"
          >
            {saving ? 'Saving…' : initialSupply ? 'Update Expense' : 'Save Supply Purchase'}
          </button>
        </form>
      </div>
    </div>
  );
};
