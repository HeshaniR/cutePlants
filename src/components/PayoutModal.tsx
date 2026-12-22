import React, { useState } from 'react';
import { Wallet, X } from 'lucide-react';
import { AppSettings, HelperPayout } from '../types';
import { formatMoney, generateId, todayISO } from '../utils/format';

interface Props {
  helperId: string;
  helperName: string;
  owedBalance: number;
  settings: AppSettings;
  onSave: (payout: HelperPayout) => Promise<void>;
  onClose: () => void;
}

export const PayoutModal: React.FC<Props> = ({
  helperId,
  helperName,
  owedBalance,
  settings,
  onSave,
  onClose,
}) => {
  const [amount, setAmount] = useState(owedBalance > 0 ? String(Math.round(owedBalance)) : '');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const numericAmount = Number(amount) || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numericAmount <= 0) return;
    setSaving(true);
    try {
      await onSave({
        id: generateId('pay'),
        helperId,
        helperName,
        amount: numericAmount,
        date,
        note: note.trim() || undefined,
        createdAt: Date.now(),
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
      aria-label="Helper Payout"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs"
    >
      <div className="w-full max-w-md max-h-[92dvh] flex flex-col bg-[#F6F4EE] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#E6E2D8] shrink-0">
          <div>
            <h2 className="text-lg font-bold text-[#1A2620]">Record Helper Payout</h2>
            <p className="text-xs text-[#64756C]">Paying {helperName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#F0ECE2] text-[#45564D]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4 flex-1">
          <div className="p-3.5 rounded-2xl bg-[#EBF4EE] border border-[#CCE2D4] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#315543]">Current Balance Owed</span>
            <span className="text-base font-extrabold text-[#1F5A3D]">
              {formatMoney(Math.max(0, owedBalance), settings.currencySymbol)}
            </span>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-3.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-[#516359] uppercase">
                  Amount Paid ({settings.currencySymbol}) *
                </label>
                {owedBalance > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmount(String(Math.round(owedBalance)))}
                    className="text-xs font-bold text-[#1F5A3D]"
                  >
                    Pay Full Balance
                  </button>
                )}
              </div>
              <input
                type="number"
                inputMode="decimal"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="500"
                className="w-full px-3.5 py-3 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-lg font-bold text-[#1F5A3D] focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516359] uppercase mb-1">
                Payment Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm font-medium focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516359] uppercase mb-1">
                Note (optional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g., Weekly cash settlement"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || numericAmount <= 0}
            className="w-full py-3.5 rounded-2xl bg-[#1F5A3D] text-white font-bold text-base shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Wallet className="w-5 h-5" />
            {saving ? 'Saving…' : 'Confirm Cash Payout'}
          </button>
        </form>
      </div>
    </div>
  );
};
