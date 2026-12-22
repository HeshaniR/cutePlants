import React, { useRef, useState } from 'react';
import {
  Database,
  Download,
  Edit3,
  FileSpreadsheet,
  Save,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  AppSettings,
  CommissionBasis,
  Helper,
  HelperPayout,
  PlantItem,
  SupplyExpense,
} from '../types';
import {
  exportFullBackupJson,
  exportSalesCsv,
  exportSuppliesCsv,
  parseBackupJson,
} from '../utils/export';
import { formatMoney } from '../utils/format';

interface Props {
  settings: AppSettings;
  helpers: Helper[];
  plants: PlantItem[];
  supplies: SupplyExpense[];
  payouts: HelperPayout[];
  onSaveSettings: (settings: AppSettings) => Promise<void>;
  onAddHelper: () => void;
  onEditHelper: (helper: Helper) => void;
  onRestoreBackup: (data: {
    plants: PlantItem[];
    supplies: SupplyExpense[];
    payouts: HelperPayout[];
    helpers: Helper[];
    settings: AppSettings;
  }) => Promise<void>;
  onLoadSampleData: () => Promise<void>;
  onClearAllData: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const SettingsTab: React.FC<Props> = ({
  settings,
  helpers,
  plants,
  supplies,
  payouts,
  onSaveSettings,
  onAddHelper,
  onEditHelper,
  onRestoreBackup,
  onLoadSampleData,
  onClearAllData,
  onToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings(form);
      onToast('Settings saved!');
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const payload = await parseBackupJson(file);
      await onRestoreBackup({
        plants: payload.plants,
        supplies: payload.supplies,
        payouts: payload.payouts,
        helpers: payload.helpers,
        settings: payload.settings,
      });
      setForm(payload.settings);
      onToast(
        `Restored ${payload.plants.length} plants, ${payload.helpers.length} helpers & ${payload.supplies.length} supplies!`,
      );
    } catch (err) {
      onToast((err as Error).message || 'Could not restore backup file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      {/* Team Members Directory (Unlimited Helpers) */}
      <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#1F5A3D]" />
            <div>
              <h3 className="text-sm font-bold text-[#1A2620]">Team &amp; Helpers ({helpers.length})</h3>
              <p className="text-[11px] text-[#64756C]">
                Add as many planters, referrers, or delivery helpers as you need
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onAddHelper}
            className="px-3 py-2 rounded-xl bg-[#1F5A3D] text-white text-xs font-bold flex items-center gap-1 shrink-0 active:scale-95"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add
          </button>
        </div>

        {helpers.length === 0 ? (
          <div className="p-4 rounded-xl bg-[#F8F6F1] text-xs text-[#64756C] text-center">
            No helpers added yet. Tap <strong>Add</strong> to create your first helper.
          </div>
        ) : (
          <div className="divide-y divide-[#F0ECE2] border border-[#F0ECE2] rounded-xl overflow-hidden">
            {helpers.map((h) => (
              <div
                key={h.id}
                className={`px-3.5 py-3 flex items-center justify-between gap-2 bg-[#FCFBF8] ${
                  !h.active ? 'opacity-60' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-[#1A2620] truncate">{h.name}</span>
                    {!h.active && (
                      <span className="px-1.5 py-0.5 rounded bg-[#EAE6DC] text-[10px] font-bold text-[#5F6F66]">
                        Archived
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#64756C]">
                    {h.roleLabel} •{' '}
                    {h.stage === 'potting'
                      ? 'Potting'
                      : h.stage === 'sale'
                        ? 'Sales/Ref'
                        : 'Both'}{' '}
                    •{' '}
                    <strong className="text-[#1F5A3D]">
                      {h.payType === 'fixed'
                        ? formatMoney(h.defaultRate, settings.currencySymbol)
                        : `${h.defaultRate}%`}
                    </strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onEditHelper(h)}
                  className="p-2 rounded-xl bg-white border border-[#E6E2D8] text-[#45564D] shrink-0"
                  aria-label={`Edit ${h.name}`}
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        {/* Business Profile */}
        <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-3.5">
          <h3 className="text-sm font-bold text-[#1A2620]">Business Profile</h3>
          <div>
            <label className="block text-xs font-semibold text-[#516359] mb-1">
              Nursery Name (shown on WhatsApp plant cards)
            </label>
            <input
              type="text"
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm font-medium focus:outline-none focus:border-[#1F5A3D]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#516359] mb-1">
                WhatsApp / Phone
              </label>
              <input
                type="tel"
                value={form.phoneNumber}
                onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                placeholder="077 123 4567"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm focus:outline-none focus:border-[#1F5A3D]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#516359] mb-1">Currency</label>
              <select
                value={form.currencySymbol}
                onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm font-semibold focus:outline-none focus:border-[#1F5A3D]"
              >
                <option value="Rs.">LKR (Rs.)</option>
                <option value="₹">INR (₹)</option>
                <option value="$">USD ($)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Global Profit Sharing Rules */}
        <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-3.5">
          <h3 className="text-sm font-bold text-[#1A2620]">Profit Sharing Rules</h3>

          <div>
            <label className="block text-xs font-semibold text-[#516359] mb-1">
              Calculate Percentage (%) Commissions On:
            </label>
            <select
              value={form.commissionBasis}
              onChange={(e) =>
                setForm({ ...form, commissionBasis: e.target.value as CommissionBasis })
              }
              className="w-full px-3 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-xs font-semibold focus:outline-none focus:border-[#1F5A3D]"
            >
              <option value="profit_after_materials_and_fixed">
                Net Profit (Sale − Direct − Fixed) [Rec.]
              </option>
              <option value="profit_after_materials">
                Gross Profit (Sale Price − Direct Costs)
              </option>
              <option value="sale_price">Total Sale Price</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#516359] mb-1">
              When do potting helpers earn their fixed fee?
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, pottingEarnsOn: 'sold' })}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                  form.pottingEarnsOn === 'sold'
                    ? 'bg-[#E6F2EB] border-[#1F5A3D] text-[#1F5A3D]'
                    : 'bg-[#F8F6F1] border-[#E5E0D5] text-[#55665D]'
                }`}
              >
                When Plant is Sold
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, pottingEarnsOn: 'potted' })}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                  form.pottingEarnsOn === 'potted'
                    ? 'bg-[#E6F2EB] border-[#1F5A3D] text-[#1F5A3D]'
                    : 'bg-[#F8F6F1] border-[#E5E0D5] text-[#55665D]'
                }`}
              >
                As Soon as Potted
              </button>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-2xl bg-[#1F5A3D] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 active:scale-[0.99] transition"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving…' : 'Save Business Settings'}
        </button>
      </form>

      {/* Backup & Export */}
      <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-3">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-[#1F5A3D]" />
          <h3 className="text-sm font-bold text-[#1A2620]">Offline Data &amp; Backup</h3>
        </div>
        <p className="text-xs text-[#64756C]">
          All photos, team members, plants, supplies, and profits are stored privately on your
          phone. Export a JSON backup anytime to keep a safe copy.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          onChange={handleRestoreFile}
          className="hidden"
        />

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={async () => {
              try {
                await exportFullBackupJson({ plants, supplies, payouts, helpers, settings });
                onToast('Full JSON backup ready!');
              } catch {
                onToast('Backup cancelled.');
              }
            }}
            className="py-2.5 px-3 rounded-xl bg-[#EBF4EE] text-[#1F5A3D] text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Backup JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="py-2.5 px-3 rounded-xl bg-[#F4F1E8] text-[#35463D] text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Upload className="w-4 h-4" /> Restore JSON
          </button>

          <button
            type="button"
            onClick={async () => {
              try {
                await exportSalesCsv(plants);
                onToast('Plants & profit CSV ready!');
              } catch {
                onToast('Export cancelled.');
              }
            }}
            className="py-2.5 px-3 rounded-xl bg-white border border-[#E0DCD1] text-[#35463D] text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#2D7A53]" /> Plants CSV
          </button>

          <button
            type="button"
            onClick={async () => {
              try {
                await exportSuppliesCsv(supplies);
                onToast('Supplies CSV ready!');
              } catch {
                onToast('Export cancelled.');
              }
            }}
            className="py-2.5 px-3 rounded-xl bg-white border border-[#E0DCD1] text-[#35463D] text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#C86D51]" /> Supplies CSV
          </button>
        </div>

        <div className="pt-3 border-t border-[#F0ECE2] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onLoadSampleData}
            className="px-3 py-2 rounded-xl bg-[#F6F4EE] text-[#1F5A3D] text-xs font-bold flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" /> Load Demo Data
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="px-3 py-2 rounded-xl bg-red-50 text-red-600 text-xs font-bold flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Records
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => {
                await onClearAllData();
                setConfirmClear(false);
                onToast('All plants, supplies & payouts cleared.');
              }}
              className="px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-bold"
            >
              Confirm Clear
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
