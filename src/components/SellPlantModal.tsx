import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, UserCheck, X } from 'lucide-react';
import { AppSettings, Helper, PlantItem } from '../types';
import { buildSaleRecord, calculateSaleSplit, HelperShareInput } from '../utils/profit';
import { formatMoney, todayISO } from '../utils/format';

interface Props {
  plant: PlantItem;
  settings: AppSettings;
  helpers: Helper[];
  onConfirmSale: (updatedPlant: PlantItem) => Promise<void>;
  onClose: () => void;
}

export const SellPlantModal: React.FC<Props> = ({
  plant,
  settings,
  helpers,
  onConfirmSale,
  onClose,
}) => {
  const [salePrice, setSalePrice] = useState(String(plant.sale?.salePrice ?? plant.listingPrice));
  const [soldAt, setSoldAt] = useState(plant.sale?.soldAt ?? todayISO());
  const [customerName, setCustomerName] = useState(plant.sale?.customerName ?? '');

  // Potting helpers carried from the plant (or existing sale if editing)
  const [pottingShares, setPottingShares] = useState<HelperShareInput[]>(() => {
    if (plant.sale) {
      return plant.sale.helperShares
        .filter((h) => h.stage === 'potting')
        .map((h) => ({ ...h }));
    }
    return (plant.pottingHelpers ?? []).map((h) => ({ ...h, stage: 'potting' }));
  });

  // Sale-stage helpers (referrers, delivery, etc.)
  const [saleShares, setSaleShares] = useState<HelperShareInput[]>(() => {
    if (plant.sale) {
      return plant.sale.helperShares
        .filter((h) => h.stage === 'sale')
        .map((h) => ({ ...h }));
    }
    return [];
  });

  const [saving, setSaving] = useState(false);

  const saleCandidates = useMemo(
    () => helpers.filter((h) => h.active && (h.stage === 'sale' || h.stage === 'any')),
    [helpers],
  );

  const toggleSaleHelper = (helper: Helper) => {
    setSaleShares((prev) => {
      const exists = prev.some((x) => x.helperId === helper.id);
      if (exists) {
        return prev.filter((x) => x.helperId !== helper.id);
      }
      return [
        ...prev,
        {
          helperId: helper.id,
          helperName: helper.name,
          roleLabel: helper.roleLabel,
          stage: 'sale',
          payType: helper.payType,
          rate: helper.defaultRate,
          customAmount: null,
        },
      ];
    });
  };

  const updateShareRate = (
    stage: 'potting' | 'sale',
    helperId: string,
    rawVal: string,
  ) => {
    const num = Math.max(0, Number(rawVal) || 0);
    const updater = (prev: HelperShareInput[]) =>
      prev.map((h) => (h.helperId === helperId ? { ...h, rate: num, customAmount: null } : h));
    if (stage === 'potting') setPottingShares(updater);
    else setSaleShares(updater);
  };

  const toggleCustomAmount = (
    stage: 'potting' | 'sale',
    helperId: string,
    computedAmt: number,
  ) => {
    const updater = (prev: HelperShareInput[]) =>
      prev.map((h) => {
        if (h.helperId !== helperId) return h;
        const currentlyCustom = h.customAmount !== undefined && h.customAmount !== null;
        return { ...h, customAmount: currentlyCustom ? null : computedAmt };
      });
    if (stage === 'potting') setPottingShares(updater);
    else setSaleShares(updater);
  };

  const updateCustomAmount = (
    stage: 'potting' | 'sale',
    helperId: string,
    rawVal: string,
  ) => {
    const num = Math.max(0, Number(rawVal) || 0);
    const updater = (prev: HelperShareInput[]) =>
      prev.map((h) => (h.helperId === helperId ? { ...h, customAmount: num } : h));
    if (stage === 'potting') setPottingShares(updater);
    else setSaleShares(updater);
  };

  const numericSalePrice = Number(salePrice) || 0;
  const combinedHelpers = useMemo(
    () => [...pottingShares, ...saleShares],
    [pottingShares, saleShares],
  );

  const split = calculateSaleSplit({
    salePrice: numericSalePrice,
    materials: plant.materials,
    helpers: combinedHelpers,
    commissionBasis: settings.commissionBasis,
  });

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numericSalePrice <= 0) return;
    setSaving(true);
    try {
      const sale = buildSaleRecord({
        soldAt,
        salePrice: numericSalePrice,
        customerName,
        materials: plant.materials,
        helpers: combinedHelpers,
        commissionBasis: settings.commissionBasis,
      });
      await onConfirmSale({
        ...plant,
        status: 'sold',
        sale,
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
      aria-label="Record Plant Sale"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg max-h-[92dvh] flex flex-col bg-[#F6F4EE] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#E6E2D8]">
          <div>
            <h2 className="text-lg font-bold text-[#1A2620]">Record Plant Sale</h2>
            <p className="text-xs text-[#64756C]">{plant.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#F0ECE2] text-[#45564D]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="overflow-y-auto px-5 py-4 space-y-4 flex-1">
          <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#516359] uppercase mb-1">
                  Final Sale Price ({settings.currencySymbol})
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-lg font-bold text-[#1F5A3D] focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#516359] uppercase mb-1">
                  Sale Date
                </label>
                <input
                  type="date"
                  value={soldAt}
                  onChange={(e) => setSoldAt(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm font-medium focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516359] uppercase mb-1">
                Customer Name (optional)
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g., Dilani / WhatsApp Order"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
              />
            </div>
          </div>

          {/* Sale / Referral / Delivery Helpers Picker */}
          <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-3">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#C86D51]" />
              <div>
                <h3 className="text-sm font-bold text-[#1A2620]">
                  Sale / Referral / Delivery Helpers
                </h3>
                <p className="text-xs text-[#64756C]">
                  Tap anyone who brought this buyer or helped with this sale
                </p>
              </div>
            </div>

            {saleCandidates.length === 0 ? (
              <p className="text-xs text-[#64756C] bg-[#F8F6F1] p-3 rounded-xl">
                No active sales/delivery helpers configured. Add them anytime in{' '}
                <strong>Settings</strong>.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {saleCandidates.map((h) => {
                  const selected = saleShares.some((x) => x.helperId === h.id);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => toggleSaleHelper(h)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                        selected
                          ? 'bg-[#C86D51] border-[#C86D51] text-white shadow-xs'
                          : 'bg-[#FFF8F5] border-[#EDD8CE] text-[#6E4436]'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                      <span>{h.name}</span>
                      <span className="opacity-85 font-normal">
                        ({h.payType === 'fixed'
                          ? formatMoney(h.defaultRate, settings.currencySymbol)
                          : `${h.defaultRate}%`})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Inline controls for selected sale helpers */}
            {saleShares.length > 0 && (
              <div className="space-y-2.5 pt-2.5 border-t border-[#F2E5DF]">
                {saleShares.map((sh) => {
                  const resolved = split.helperShares.find(
                    (s) => s.stage === 'sale' && s.helperId === sh.helperId,
                  );
                  const isCustom = sh.customAmount !== undefined && sh.customAmount !== null;

                  return (
                    <div
                      key={sh.helperId}
                      className="p-2.5 rounded-xl bg-[#FFF8F5] border border-[#F2DDD4] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1A2620] truncate">
                            {sh.helperName}
                          </div>
                          <div className="text-[10px] text-[#7E5749]">{sh.roleLabel}</div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {sh.payType === 'percent' && isCustom ? (
                            <>
                              <input
                                type="number"
                                inputMode="decimal"
                                min="0"
                                value={sh.customAmount ?? 0}
                                onChange={(e) =>
                                  updateCustomAmount('sale', sh.helperId, e.target.value)
                                }
                                className="w-24 px-2 py-1 rounded-lg bg-white border border-[#E5CFC5] text-right text-sm font-bold"
                              />
                              <span className="text-xs font-bold text-[#6E4436]">
                                {settings.currencySymbol}
                              </span>
                            </>
                          ) : (
                            <>
                              <input
                                type="number"
                                inputMode="decimal"
                                min="0"
                                max={sh.payType === 'percent' ? '100' : undefined}
                                value={sh.rate}
                                onChange={(e) =>
                                  updateShareRate('sale', sh.helperId, e.target.value)
                                }
                                className="w-24 px-2 py-1 rounded-lg bg-white border border-[#E5CFC5] text-right text-sm font-bold"
                              />
                              <span className="text-xs font-bold text-[#6E4436]">
                                {sh.payType === 'fixed' ? settings.currencySymbol : '%'}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {sh.payType === 'percent' && (
                        <div className="flex items-center justify-between text-[11px] text-[#6E4436]">
                          <span>
                            Calculated:{' '}
                            <strong>
                              {formatMoney(resolved?.amount ?? 0, settings.currencySymbol)}
                            </strong>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              toggleCustomAmount('sale', sh.helperId, resolved?.amount ?? 0)
                            }
                            className="underline font-semibold"
                          >
                            {isCustom ? 'Use % rate' : 'Enter custom Rs.'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live Profit Split Breakdown */}
          <div className="bg-white rounded-2xl p-4 border border-[#DCE8E0] shadow-xs space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#1F5A3D]">
              Profit Division Breakdown
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-[#56685E]">Sale Price Collected</span>
              <span className="font-bold text-[#1A2620]">
                {formatMoney(split.salePrice, settings.currencySymbol)}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-[#56685E]">1. Reimburse Your Direct Costs</span>
              <span className="font-semibold text-[#2E5E46]">
                {formatMoney(split.materialReimbursement, settings.currencySymbol)}
              </span>
            </div>

            {split.helperShares.length === 0 ? (
              <div className="flex justify-between text-xs text-[#78887F]">
                <span>2. Helper Shares</span>
                <span>None (100% yours)</span>
              </div>
            ) : (
              split.helperShares.map((hs, idx) => (
                <div
                  key={`${hs.stage}_${hs.helperId}_${idx}`}
                  className="flex justify-between text-sm"
                >
                  <span className="text-[#56685E] truncate pr-2">
                    {hs.helperName}{' '}
                    <span className="text-xs text-[#7B8B82]">
                      ({hs.roleLabel}
                      {hs.payType === 'percent' && hs.customAmount === undefined
                        ? ` • ${hs.rate}%`
                        : ''}
                      )
                    </span>
                  </span>
                  <span
                    className={`font-semibold shrink-0 ${
                      hs.stage === 'sale' ? 'text-[#C86D51]' : 'text-[#8A5A2B]'
                    }`}
                  >
                    {formatMoney(hs.amount, settings.currencySymbol)}
                  </span>
                </div>
              ))
            )}

            <div className="pt-2.5 border-t border-[#E6ECE8] flex justify-between items-baseline">
              <div>
                <div className="text-sm font-bold text-[#1A2620]">Your Sale Profit</div>
                <div className="text-[11px] text-[#64756C]">
                  Total cash you keep (direct + profit):{' '}
                  <strong>{formatMoney(split.ownerTotalTakeHome, settings.currencySymbol)}</strong>
                </div>
              </div>
              <span
                className={`text-xl font-extrabold ${
                  split.ownerNetProfit < 0 ? 'text-red-600' : 'text-[#1F5A3D]'
                }`}
              >
                {formatMoney(split.ownerNetProfit, settings.currencySymbol)}
              </span>
            </div>

            {split.ownerNetProfit < 0 && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-50 text-red-700 text-xs font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                This sale price is lower than your direct costs + helper shares!
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || numericSalePrice <= 0}
            className="w-full py-3.5 rounded-2xl bg-[#1F5A3D] text-white font-bold text-base shadow-md flex items-center justify-center gap-2 active:scale-[0.99] transition disabled:opacity-60"
          >
            <CheckCircle2 className="w-5 h-5" />
            {saving ? 'Recording Sale…' : 'Confirm Sale & Split Profit'}
          </button>
        </form>
      </div>
    </div>
  );
};
