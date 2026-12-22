import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  MessageCircle,
  RotateCcw,
  Share2,
  Sprout,
  Trash2,
  X,
} from 'lucide-react';
import { AppSettings, PlantItem } from '../types';
import { formatMoney, formatShortDate } from '../utils/format';
import { getMaterialTotal } from '../utils/profit';
import {
  buildPlantShareText,
  generatePlantCardDataUrl,
  shareOrDownloadPlantCard,
} from '../utils/image';

interface Props {
  plant: PlantItem;
  settings: AppSettings;
  onSellClick: () => void;
  onEditClick: () => void;
  onUndoSale: () => Promise<void>;
  onDelete: () => Promise<void>;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export const PlantDetailModal: React.FC<Props> = ({
  plant,
  settings,
  onSellClick,
  onEditClick,
  onUndoSale,
  onDelete,
  onClose,
  onToast,
}) => {
  const [generatingCard, setGeneratingCard] = useState(false);
  const [sharingCard, setSharingCard] = useState(false);
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const totalMaterials = getMaterialTotal(plant.materials);

  const handleOpenCardPreview = async () => {
    setGeneratingCard(true);
    try {
      const dataUrl = await generatePlantCardDataUrl(plant, settings);
      setCardPreviewUrl(dataUrl);
    } catch {
      onToast('Could not create plant card image.');
    } finally {
      setGeneratingCard(false);
    }
  };

  const handleShareCard = async () => {
    setSharingCard(true);
    try {
      const result = await shareOrDownloadPlantCard(
        plant,
        settings,
        cardPreviewUrl ?? undefined,
      );
      onToast(
        result === 'shared'
          ? 'Share sheet opened — choose WhatsApp to send!'
          : 'Plant card saved! Ready to send on WhatsApp.',
      );
    } catch (err) {
      const msg = (err as Error)?.message || '';
      if ((err as Error)?.name !== 'AbortError' && !/cancel/i.test(msg)) {
        onToast('Could not open share sheet. Try "WhatsApp Text" instead.');
      }
    } finally {
      setSharingCard(false);
    }
  };

  const handleOpenWhatsAppText = () => {
    const text = buildPlantShareText(plant, settings);
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Plant Details"
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg max-h-[93dvh] flex flex-col bg-[#F6F4EE] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        {/* Top Photo Header */}
        <div className="relative h-56 max-h-[38dvh] bg-[#DCEADF] shrink-0">
          {plant.photoDataUrl ? (
            <img src={plant.photoDataUrl} alt={plant.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-[#1F5A3D]/60">
              <Sprout className="w-16 h-16" />
              <span className="text-sm font-medium mt-2">No photo captured</span>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-black/45 text-white backdrop-blur-xs"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute top-4 left-4">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide shadow ${
                plant.status === 'sold'
                  ? 'bg-[#C86D51] text-white'
                  : 'bg-[#1F5A3D] text-white'
              }`}
            >
              {plant.status === 'sold' ? 'Sold' : 'Available'}
            </span>
          </div>

          <div className="absolute bottom-3 right-3 px-3.5 py-1.5 rounded-xl bg-white/95 backdrop-blur-xs shadow font-extrabold text-lg text-[#1F5A3D]">
            {formatMoney(plant.sale?.salePrice ?? plant.listingPrice, settings.currencySymbol)}
          </div>
        </div>

        {/* Scrollable Details */}
        <div className="overflow-y-auto px-5 py-4 space-y-4 flex-1">
          <div>
            <h2 className="text-xl font-extrabold text-[#1A2620]">{plant.name}</h2>
            <p className="text-xs font-medium text-[#5F7167] mt-0.5">
              {plant.category} • {plant.potSize} Pot • Potted {formatShortDate(plant.pottedDate)}
            </p>
            {plant.notes && (
              <p className="text-sm text-[#43534A] mt-2 bg-white/80 p-3 rounded-xl border border-[#E8E4DA]">
                {plant.notes}
              </p>
            )}
          </div>

          {/* Action Row */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleOpenCardPreview}
              disabled={generatingCard}
              className="py-3 px-4 rounded-2xl bg-[#E7F3EC] text-[#1F5A3D] font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition"
            >
              <Share2 className="w-4 h-4" />
              {generatingCard ? 'Creating…' : 'WhatsApp Card'}
            </button>

            {plant.status === 'available' ? (
              <button
                type="button"
                onClick={onSellClick}
                className="py-3 px-4 rounded-2xl bg-[#1F5A3D] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                Mark as Sold
              </button>
            ) : (
              <button
                type="button"
                onClick={onSellClick}
                className="py-3 px-4 rounded-2xl bg-[#C86D51] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition"
              >
                <Edit3 className="w-4 h-4" />
                Edit Sale
              </button>
            )}
          </div>

          {/* Live WhatsApp Plant Card Preview Panel */}
          {cardPreviewUrl && (
            <div className="bg-white rounded-2xl p-4 border-2 border-[#2D7A53]/30 shadow-sm space-y-3 animate-cute-pop">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F5A3D]">
                    WhatsApp Plant Card Preview
                  </h3>
                  <p className="text-[11px] text-[#64756C]">
                    Share this price poster to customers or your sales helpers
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCardPreviewUrl(null)}
                  className="p-1.5 rounded-full bg-[#F0ECE2] text-[#45564D]"
                  aria-label="Close card preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <img
                src={cardPreviewUrl}
                alt={`${plant.name} WhatsApp price card`}
                className="w-full max-h-80 object-contain rounded-xl border border-[#E6E2D8] bg-[#F6F4EE]"
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleShareCard}
                  disabled={sharingCard}
                  className="py-2.5 px-3 rounded-xl bg-[#1F5A3D] text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
                >
                  <Share2 className="w-4 h-4" />
                  {sharingCard ? 'Opening…' : 'Share Image'}
                </button>
                <button
                  type="button"
                  onClick={handleOpenWhatsAppText}
                  className="py-2.5 px-3 rounded-xl bg-[#E7F3EC] text-[#1F5A3D] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Text
                </button>
              </div>
            </div>
          )}

          {/* Sale Receipt if Sold */}
          {plant.status === 'sold' && plant.sale && (
            <div className="bg-white rounded-2xl p-4 border border-[#DCE8E0] space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F5A3D]">
                  Sale &amp; Profit Split
                </h3>
                <span className="text-xs text-[#64756C]">{formatShortDate(plant.sale.soldAt)}</span>
              </div>
              {plant.sale.customerName && (
                <div className="text-xs text-[#516359]">
                  Customer: <strong>{plant.sale.customerName}</strong>
                </div>
              )}
              <div className="pt-1 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#56685E]">Final Sale Price</span>
                  <span className="font-bold">
                    {formatMoney(plant.sale.salePrice, settings.currencySymbol)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#56685E]">Direct Costs Reimbursed</span>
                  <span className="font-semibold text-[#2E5E46]">
                    {formatMoney(plant.sale.materialReimbursement, settings.currencySymbol)}
                  </span>
                </div>

                {plant.sale.helperShares.map((hs, idx) => (
                  <div
                    key={`${hs.stage}_${hs.helperId}_${idx}`}
                    className="flex justify-between"
                  >
                    <span className="text-[#56685E]">
                      {hs.helperName}{' '}
                      <span className="text-xs text-[#78887F]">
                        ({hs.roleLabel}
                        {hs.payType === 'percent' && hs.customAmount === undefined
                          ? ` ${hs.rate}%`
                          : ''}
                        )
                      </span>
                    </span>
                    <span
                      className={`font-semibold ${
                        hs.stage === 'sale' ? 'text-[#C86D51]' : 'text-[#8A5A2B]'
                      }`}
                    >
                      {formatMoney(hs.amount, settings.currencySymbol)}
                    </span>
                  </div>
                ))}

                <div className="flex justify-between pt-2 border-t border-[#ECF0ED] font-extrabold text-[#1F5A3D]">
                  <span>Your Sale Profit</span>
                  <span>{formatMoney(plant.sale.ownerNetProfit, settings.currencySymbol)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Direct Cost & Potting Helpers Breakdown */}
          <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-2 text-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#516359]">
              Direct Costs &amp; Potting Team
            </h3>
            <div className="grid grid-cols-2 gap-y-1.5 text-xs">
              <span className="text-[#64756C]">Pot</span>
              <span className="text-right font-semibold">
                {formatMoney(plant.materials.potCost, settings.currencySymbol)}
              </span>
              <span className="text-[#64756C]">Base Plant</span>
              <span className="text-right font-semibold">
                {formatMoney(plant.materials.basePlantCost, settings.currencySymbol)}
              </span>
              {plant.materials.otherCost > 0 && (
                <>
                  <span className="text-[#64756C]">Other Direct Cost</span>
                  <span className="text-right font-semibold">
                    {formatMoney(plant.materials.otherCost, settings.currencySymbol)}
                  </span>
                </>
              )}
            </div>
            <div className="flex justify-between pt-2 border-t border-[#EFECE4] font-bold">
              <span>Total Direct Cost</span>
              <span>{formatMoney(totalMaterials, settings.currencySymbol)}</span>
            </div>

            <div className="pt-2 border-t border-[#EFECE4] space-y-1 text-xs">
              <div className="text-[#64756C] font-semibold">Potted By</div>
              {plant.pottingHelpers.length === 0 ? (
                <div className="text-[#516359]">Self (no helper)</div>
              ) : (
                plant.pottingHelpers.map((ph) => (
                  <div key={ph.helperId} className="flex justify-between text-[#1A2620]">
                    <span>
                      {ph.helperName} ({ph.roleLabel})
                    </span>
                    <span className="font-semibold">
                      {ph.payType === 'fixed'
                        ? formatMoney(ph.rate, settings.currencySymbol)
                        : `${ph.rate}%`}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Secondary Actions */}
          <div className="flex items-center justify-between gap-2 pt-1 pb-2">
            <button
              type="button"
              onClick={onEditClick}
              className="px-3.5 py-2.5 rounded-xl bg-white border border-[#E0DCD1] text-xs font-bold text-[#33453B] flex items-center gap-1.5"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit Plant
            </button>

            {plant.status === 'sold' && (
              <button
                type="button"
                onClick={onUndoSale}
                className="px-3.5 py-2.5 rounded-xl bg-white border border-[#E0DCD1] text-xs font-bold text-[#8A5A2B] flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Mark Unsold
              </button>
            )}

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-3.5 py-2.5 rounded-xl bg-red-50 text-xs font-bold text-red-600 flex items-center gap-1.5 ml-auto"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            ) : (
              <button
                type="button"
                onClick={onDelete}
                className="px-3.5 py-2.5 rounded-xl bg-red-600 text-xs font-bold text-white ml-auto"
              >
                Tap to Confirm Delete
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
