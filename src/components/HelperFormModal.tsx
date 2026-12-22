import React, { useState } from 'react';
import { Archive, RotateCcw, UserPlus, X } from 'lucide-react';
import { AppSettings, Helper, HelperStage, PayType } from '../types';
import { generateId } from '../utils/format';

interface Props {
  initialHelper?: Helper | null;
  settings: AppSettings;
  onSave: (helper: Helper) => Promise<void>;
  onClose: () => void;
}

const ROLE_PRESETS: Array<{
  label: string;
  stage: HelperStage;
  payType: PayType;
  rate: number;
}> = [
  { label: 'Planter', stage: 'potting', payType: 'fixed', rate: 150 },
  { label: 'Sales', stage: 'sale', payType: 'percent', rate: 20 },
  { label: 'Delivery', stage: 'sale', payType: 'fixed', rate: 200 },
  { label: 'All-Rounder', stage: 'any', payType: 'fixed', rate: 150 },
];

export const HelperFormModal: React.FC<Props> = ({
  initialHelper,
  settings,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(initialHelper?.name ?? '');
  const [roleLabel, setRoleLabel] = useState(initialHelper?.roleLabel ?? 'Planter');
  const [stage, setStage] = useState<HelperStage>(initialHelper?.stage ?? 'potting');
  const [payType, setPayType] = useState<PayType>(initialHelper?.payType ?? 'fixed');
  const [defaultRate, setDefaultRate] = useState(
    initialHelper ? String(initialHelper.defaultRate) : '150',
  );
  const [active, setActive] = useState(initialHelper?.active ?? true);
  const [saving, setSaving] = useState(false);

  const applyPreset = (preset: (typeof ROLE_PRESETS)[number]) => {
    setRoleLabel(preset.label);
    setStage(preset.stage);
    setPayType(preset.payType);
    if (!initialHelper) {
      setDefaultRate(String(preset.rate));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave({
        id: initialHelper?.id ?? generateId('hlp'),
        name: name.trim(),
        roleLabel: roleLabel.trim() || 'Helper',
        stage,
        payType,
        defaultRate: Math.max(0, Number(defaultRate) || 0),
        active,
        createdAt: initialHelper?.createdAt ?? Date.now(),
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
      aria-label="Team Member"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs"
    >
      <div className="w-full max-w-md max-h-[92dvh] flex flex-col bg-[#F6F4EE] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#E6E2D8]">
          <div>
            <h2 className="text-lg font-bold text-[#1A2620]">
              {initialHelper ? 'Edit Team Member' : 'Add Team Member'}
            </h2>
            <p className="text-xs text-[#64756C]">
              Configure how this person helps &amp; earns
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#F0ECE2] text-[#45564D]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#516359] uppercase mb-1">
                Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Kamala, Mala, Nimal"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm font-medium focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516359] uppercase mb-1.5">
                Quick Role Presets
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {ROLE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                      roleLabel === p.label
                        ? 'bg-[#1F5A3D] text-white'
                        : 'bg-[#F0ECE2] text-[#4C5E54]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={roleLabel}
                onChange={(e) => setRoleLabel(e.target.value)}
                placeholder="Or type any custom role"
                className="w-full px-3.5 py-2 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-xs font-medium focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516359] uppercase mb-1.5">
                Where do they help?
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'potting', label: 'Potting' },
                    { id: 'sale', label: 'Sales / Ref' },
                    { id: 'any', label: 'Both' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStage(opt.id)}
                    className={`py-2 rounded-xl text-xs font-bold border transition ${
                      stage === opt.id
                        ? 'bg-[#E6F2EB] border-[#1F5A3D] text-[#1F5A3D]'
                        : 'bg-[#F8F6F1] border-[#E5E0D5] text-[#55665D]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516359] uppercase mb-1.5">
                Payment Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPayType('fixed')}
                  className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                    payType === 'fixed'
                      ? 'bg-[#E6F2EB] border-[#1F5A3D] text-[#1F5A3D]'
                      : 'bg-[#F8F6F1] border-[#E5E0D5] text-[#55665D]'
                  }`}
                >
                  Fixed Amount ({settings.currencySymbol})
                </button>
                <button
                  type="button"
                  onClick={() => setPayType('percent')}
                  className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                    payType === 'percent'
                      ? 'bg-[#FFF3EE] border-[#C86D51] text-[#C86D51]'
                      : 'bg-[#F8F6F1] border-[#E5E0D5] text-[#55665D]'
                  }`}
                >
                  Commission (%)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516359] uppercase mb-1">
                Default {payType === 'fixed' ? `Amount (${settings.currencySymbol})` : 'Commission (%)'}
              </label>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                max={payType === 'percent' ? '100' : undefined}
                value={defaultRate}
                onChange={(e) => setDefaultRate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-base font-bold text-[#1F5A3D] focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
              />
              <p className="text-[11px] text-[#64756C] mt-1">
                You can still adjust this amount individually on any plant or sale.
              </p>
            </div>
          </div>

          {initialHelper && (
            <button
              type="button"
              onClick={() => setActive(!active)}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border ${
                active
                  ? 'bg-white border-[#E5DDD0] text-[#8A5A2B]'
                  : 'bg-[#EBF4EE] border-[#C6E0D0] text-[#1F5A3D]'
              }`}
            >
              {active ? (
                <>
                  <Archive className="w-4 h-4" /> Archive Helper (hides from pickers, keeps history)
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4" /> Reactivate Helper
                </>
              )}
            </button>
          )}

          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="w-full py-3.5 rounded-2xl bg-[#1F5A3D] text-white font-bold text-base shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <UserPlus className="w-5 h-5" />
            {saving ? 'Saving…' : initialHelper ? 'Save Changes' : 'Add to Team'}
          </button>
        </form>
      </div>
    </div>
  );
};
