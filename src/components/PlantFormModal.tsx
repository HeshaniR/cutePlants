import React, { useMemo, useRef, useState } from 'react';
import { Camera, Check, Image as ImageIcon, Loader2, Sparkles, Trash2, Users, X } from 'lucide-react';
import { AppSettings, Helper, HelperAllocation, PlantItem, SupplyExpense } from '../types';
import { compressImageFile } from '../utils/image';
import { calculateSaleSplit, getMaterialTotal } from '../utils/profit';
import { formatMoney, generateId, todayISO } from '../utils/format';

interface Props {
  initialPlant?: PlantItem | null;
  settings: AppSettings;
  helpers: Helper[];
  supplies: SupplyExpense[];
  onSave: (plant: PlantItem) => Promise<void>;
  onClose: () => void;
}

const CATEGORIES = ['Indoor', 'Succulent', 'Flowering', 'Outdoor', 'Herb', 'Bonsai', 'Other'];
const POT_SIZES: Array<'Small' | 'Medium' | 'Large'> = ['Small', 'Medium', 'Large'];

export const PlantFormModal: React.FC<Props> = ({
  initialPlant,
  settings,
  helpers,
  supplies,
  onSave,
  onClose,
}) => {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const pottingCandidates = useMemo(
    () => helpers.filter((h) => h.active && (h.stage === 'potting' || h.stage === 'any')),
    [helpers],
  );

  const [name, setName] = useState(initialPlant?.name ?? '');
  const [category, setCategory] = useState(initialPlant?.category ?? 'Indoor');
  const [potSize, setPotSize] = useState<'Small' | 'Medium' | 'Large'>(
    initialPlant?.potSize ?? 'Medium',
  );
  const [notes, setNotes] = useState(initialPlant?.notes ?? '');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(initialPlant?.photoDataUrl);
  const [listingPrice, setListingPrice] = useState(
    initialPlant ? String(initialPlant.listingPrice) : '',
  );
  const [pottedDate, setPottedDate] = useState(initialPlant?.pottedDate ?? todayISO());

  const [potCost, setPotCost] = useState(
    initialPlant ? String(initialPlant.materials.potCost || '') : '',
  );
  const [basePlantCost, setBasePlantCost] = useState(
    initialPlant ? String(initialPlant.materials.basePlantCost || '') : '',
  );
  const [otherCost, setOtherCost] = useState(
    initialPlant ? String(initialPlant.materials.otherCost || '') : '',
  );

  // Selected potting helpers — pre-select automatically if there's exactly 1 active potting helper for new plants
  const [pottingHelpers, setPottingHelpers] = useState<HelperAllocation[]>(() => {
    if (initialPlant) return initialPlant.pottingHelpers ?? [];
    if (pottingCandidates.length === 1) {
      const h = pottingCandidates[0];
      return [
        {
          helperId: h.id,
          helperName: h.name,
          roleLabel: h.roleLabel,
          stage: 'potting',
          payType: h.payType,
          rate: h.defaultRate,
          amount: h.payType === 'fixed' ? h.defaultRate : 0,
        },
      ];
    }
    return [];
  });

  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const latestUnitCosts = useMemo(() => {
    const pickLatest = (cat: SupplyExpense['category']) =>
      supplies.find((s) => s.category === cat && s.unitCost > 0);
    return {
      pot: pickLatest('pot'),
      plant: pickLatest('plant'),
    };
  }, [supplies]);

  const materials = useMemo(
    () => ({
      potCost: Number(potCost) || 0,
      basePlantCost: Number(basePlantCost) || 0,
      otherCost: Number(otherCost) || 0,
    }),
    [potCost, basePlantCost, otherCost],
  );

  const totalMaterials = getMaterialTotal(materials);
  const numericPrice = Number(listingPrice) || 0;

  const togglePottingHelper = (helper: Helper) => {
    setPottingHelpers((prev) => {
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
          stage: 'potting',
          payType: helper.payType,
          rate: helper.defaultRate,
          amount: helper.payType === 'fixed' ? helper.defaultRate : 0,
        },
      ];
    });
  };

  const updateHelperRate = (helperId: string, rawVal: string) => {
    const num = Math.max(0, Number(rawVal) || 0);
    setPottingHelpers((prev) =>
      prev.map((h) =>
        h.helperId === helperId
          ? { ...h, rate: num, amount: h.payType === 'fixed' ? num : 0 }
          : h,
      ),
    );
  };

  const directPreview = calculateSaleSplit({
    salePrice: numericPrice,
    materials,
    helpers: pottingHelpers,
    commissionBasis: settings.commissionBasis,
  });

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    setError(null);
    try {
      const compressed = await compressImageFile(file);
      setPhotoDataUrl(compressed);
    } catch {
      setError('Could not process that photo. Please try another image.');
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const applyLatestUnitCosts = () => {
    if (latestUnitCosts.pot) setPotCost(String(Math.round(latestUnitCosts.pot.unitCost)));
    if (latestUnitCosts.plant) setBasePlantCost(String(Math.round(latestUnitCosts.plant.unitCost)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a plant name.');
      return;
    }
    if (numericPrice <= 0) {
      setError('Please enter a selling price.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const plant: PlantItem = {
        id: initialPlant?.id ?? generateId('plt'),
        name: name.trim(),
        category,
        potSize,
        notes: notes.trim() || undefined,
        photoDataUrl,
        listingPrice: numericPrice,
        materials,
        pottingHelpers,
        status: initialPlant?.status ?? 'available',
        pottedDate,
        createdAt: initialPlant?.createdAt ?? Date.now(),
        sale: initialPlant?.sale,
      };
      await onSave(plant);
      onClose();
    } catch {
      setError('Failed to save plant. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const hasAnySupplyPreset = Boolean(latestUnitCosts.pot || latestUnitCosts.plant);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Plant Form"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg max-h-[94dvh] flex flex-col bg-[#F6F4EE] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-[#E6E2D8]">
          <div>
            <h2 className="text-lg font-bold text-[#1A2620]">
              {initialPlant ? 'Edit Plant' : 'Capture New Plant'}
            </h2>
            <p className="text-xs text-[#64756C]">Snap photo, set price &amp; direct pot/plant cost</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#F0ECE2] text-[#45564D] hover:bg-[#E5DFD2]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-5 flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
              {error}
            </div>
          )}

          {/* Photo Capture */}
          <div>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoSelect}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelect}
              className="hidden"
            />

            {photoDataUrl ? (
              <div className="relative rounded-2xl overflow-hidden border border-[#E2DDD1] bg-white">
                <img
                  src={photoDataUrl}
                  alt="Plant preview"
                  className="w-full h-56 object-cover"
                />
                <div className="absolute bottom-3 right-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="px-3 py-2 rounded-xl bg-[#1F5A3D]/90 text-white text-xs font-semibold flex items-center gap-1.5 shadow"
                  >
                    <Camera className="w-4 h-4" /> Retake
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoDataUrl(undefined)}
                    className="p-2 rounded-xl bg-red-600/90 text-white shadow"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={compressing}
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2 py-6 px-4 rounded-2xl bg-[#1F5A3D] text-white font-semibold shadow-sm active:scale-[0.99] transition"
                >
                  {compressing ? (
                    <Loader2 className="w-7 h-7 animate-spin" />
                  ) : (
                    <Camera className="w-7 h-7" />
                  )}
                  <span className="text-sm">Take Photo</span>
                </button>
                <button
                  type="button"
                  disabled={compressing}
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2 py-6 px-4 rounded-2xl bg-white border-2 border-dashed border-[#C7D4CC] text-[#1F5A3D] font-semibold active:scale-[0.99] transition"
                >
                  <ImageIcon className="w-7 h-7" />
                  <span className="text-sm">Choose Photo</span>
                </button>
              </div>
            )}
          </div>

          {/* Basic Info */}
          <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#516359] uppercase tracking-wider mb-1.5">
                Plant Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Golden Snake Plant, Peace Lily"
                className="w-full px-3.5 py-3 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-base font-medium focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#516359] uppercase tracking-wider mb-1.5">
                  Selling Price ({settings.currencySymbol}) *
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={listingPrice}
                  onChange={(e) => setListingPrice(e.target.value)}
                  placeholder="1500"
                  className="w-full px-3.5 py-3 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-lg font-bold text-[#1F5A3D] focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#516359] uppercase tracking-wider mb-1.5">
                  Potted Date
                </label>
                <input
                  type="date"
                  value={pottedDate}
                  onChange={(e) => setPottedDate(e.target.value)}
                  className="w-full px-3 py-3 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm font-medium focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516359] uppercase tracking-wider mb-1.5">
                Category
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                      category === cat
                        ? 'bg-[#1F5A3D] text-white'
                        : 'bg-[#F0ECE2] text-[#4C5E54]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516359] uppercase tracking-wider mb-1.5">
                Pot Size
              </label>
              <div className="grid grid-cols-3 gap-2">
                {POT_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setPotSize(sz)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition ${
                      potSize === sz
                        ? 'bg-[#E6F2EB] border-[#1F5A3D] text-[#1F5A3D]'
                        : 'bg-[#F8F6F1] border-[#E5E0D5] text-[#55665D]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#516359] uppercase tracking-wider mb-1.5">
                Notes (optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., White ceramic pot, easy indoor care"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
              />
            </div>
          </div>

          {/* Direct Per-Plant Costs */}
          <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#1A2620]">Direct Plant Costs</h3>
                <p className="text-xs text-[#64756C]">Reimbursed to you first before profit split</p>
              </div>
              {hasAnySupplyPreset && (
                <button
                  type="button"
                  onClick={applyLatestUnitCosts}
                  className="px-2.5 py-1.5 rounded-lg bg-[#E9F4EE] text-[#1F5A3D] text-xs font-semibold flex items-center gap-1 shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Auto-fill
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#516359]">Pot Cost</label>
                  {latestUnitCosts.pot && (
                    <button
                      type="button"
                      onClick={() => setPotCost(String(Math.round(latestUnitCosts.pot!.unitCost)))}
                      className="text-[11px] font-semibold text-[#2D7A53]"
                    >
                      Use {Math.round(latestUnitCosts.pot.unitCost)}
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={potCost}
                  onChange={(e) => setPotCost(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm font-semibold focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#516359]">Plant Bought Cost</label>
                  {latestUnitCosts.plant && (
                    <button
                      type="button"
                      onClick={() =>
                        setBasePlantCost(String(Math.round(latestUnitCosts.plant!.unitCost)))
                      }
                      className="text-[11px] font-semibold text-[#2D7A53]"
                    >
                      Use {Math.round(latestUnitCosts.plant.unitCost)}
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={basePlantCost}
                  onChange={(e) => setBasePlantCost(e.target.value)}
                  placeholder="0 if home-grown"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm font-semibold focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#516359] mb-1">
                Other Direct Cost (optional — e.g., ribbon, saucer)
              </label>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                value={otherCost}
                onChange={(e) => setOtherCost(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-sm font-semibold focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#EFECE4] text-sm">
              <span className="font-semibold text-[#516359]">Total Direct Cost</span>
              <span className="font-bold text-[#1A2620]">
                {formatMoney(totalMaterials, settings.currencySymbol)}
              </span>
            </div>
          </div>

          {/* Generalized Potting Helpers Picker */}
          <div className="bg-white rounded-2xl p-4 border border-[#E6E2D8] space-y-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#1F5A3D]" />
              <div>
                <h3 className="text-sm font-bold text-[#1A2620]">Who Potted This Plant?</h3>
                <p className="text-xs text-[#64756C]">
                  Select one or more helpers, or leave unselected if you potted it yourself
                </p>
              </div>
            </div>

            {pottingCandidates.length === 0 ? (
              <p className="text-xs text-[#64756C] bg-[#F8F6F1] p-3 rounded-xl">
                No active potting helpers yet. Add team members in <strong>Settings</strong>.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {pottingCandidates.map((h) => {
                  const selected = pottingHelpers.some((x) => x.helperId === h.id);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => togglePottingHelper(h)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                        selected
                          ? 'bg-[#1F5A3D] border-[#1F5A3D] text-white shadow-xs'
                          : 'bg-[#F8F6F1] border-[#E0DCD1] text-[#3B4E44]'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                      <span>{h.name}</span>
                      <span className="opacity-80 font-normal">
                        ({h.payType === 'fixed'
                          ? formatMoney(h.defaultRate, settings.currencySymbol)
                          : `${h.defaultRate}%`})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {pottingHelpers.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#EFECE4]">
                {pottingHelpers.map((ph) => (
                  <div key={ph.helperId} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#1A2620] truncate">
                        {ph.helperName}
                      </div>
                      <div className="text-[10px] text-[#64756C]">
                        {ph.roleLabel} • {ph.payType === 'fixed' ? 'Fixed fee' : '% share'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        value={ph.rate}
                        onChange={(e) => updateHelperRate(ph.helperId, e.target.value)}
                        className="w-24 px-2.5 py-1.5 rounded-xl bg-[#F8F6F1] border border-[#E0DCD1] text-right text-sm font-bold focus:outline-none focus:border-[#1F5A3D] focus:bg-white"
                      />
                      <span className="text-xs font-bold text-[#516359] w-6">
                        {ph.payType === 'fixed' ? settings.currencySymbol : '%'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live Profit Preview */}
          {numericPrice > 0 && (
            <div className="rounded-2xl p-4 bg-[#EBF4EE] border border-[#CBE2D4] space-y-1.5 text-xs">
              <div className="font-bold text-[#1F5A3D] text-sm">Estimated Direct Sale Profit</div>
              <div className="flex justify-between text-[#355243]">
                <span>After direct costs &amp; potting helpers (before any sale referrals):</span>
                <span className="font-bold">
                  {formatMoney(directPreview.ownerNetProfit, settings.currencySymbol)}
                </span>
              </div>
              {directPreview.ownerNetProfit < 0 && (
                <div className="text-red-700 font-semibold pt-1">
                  Warning: Selling price is below your direct + potting costs!
                </div>
              )}
            </div>
          )}

          <div className="pt-1 pb-2">
            <button
              type="submit"
              disabled={saving || compressing}
              className="w-full py-3.5 rounded-2xl bg-[#1F5A3D] text-white font-bold text-base shadow-md active:scale-[0.99] transition disabled:opacity-60"
            >
              {saving ? 'Saving…' : initialPlant ? 'Save Changes' : 'Add Plant to Nursery'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
