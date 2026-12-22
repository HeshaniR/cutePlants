import React, { useDeferredValue, useMemo, useState } from 'react';
import { Camera, CheckCircle2, Search, Sprout } from 'lucide-react';
import { AppSettings, PlantItem } from '../types';
import { formatMoney } from '../utils/format';
import { getMaterialTotal, getPlantPottingFixedTotal } from '../utils/profit';
import { CuteLogo } from '../components/CuteLogo';

interface Props {
  plants: PlantItem[];
  settings: AppSettings;
  onCapturePlant: () => void;
  onOpenPlant: (plant: PlantItem) => void;
  onQuickSell: (plant: PlantItem) => void;
}

export const PlantsTab: React.FC<Props> = ({
  plants,
  settings,
  onCapturePlant,
  onOpenPlant,
  onQuickSell,
}) => {
  const [filter, setFilter] = useState<'all' | 'available' | 'sold'>('available');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const counts = useMemo(
    () => ({
      all: plants.length,
      available: plants.filter((p) => p.status === 'available').length,
      sold: plants.filter((p) => p.status === 'sold').length,
    }),
    [plants],
  );

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return plants.filter((p) => {
      if (filter !== 'all' && p.status !== filter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.notes?.toLowerCase().includes(q) ?? false) ||
        (p.sale?.customerName?.toLowerCase().includes(q) ?? false) ||
        (p.pottingHelpers ?? []).some((h) => h.helperName.toLowerCase().includes(q)) ||
        (p.sale?.helperShares ?? []).some((h) => h.helperName.toLowerCase().includes(q))
      );
    });
  }, [plants, filter, deferredQuery]);

  return (
    <div className="space-y-4">
      {/* Search + Filter */}
      <div className="space-y-3 md:space-y-0 md:flex md:items-center md:gap-3">
        <div className="relative md:flex-1">
          <Search className="w-4 h-4 text-[#78887F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search plant, helper, category, customer…"
            className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border border-[#E6E2D8] text-sm focus:outline-none focus:border-[#1F5A3D]"
          />
        </div>

        <div className="flex gap-2 md:w-80 shrink-0">
          {(
            [
              { id: 'available', label: `Available (${counts.available})` },
              { id: 'sold', label: `Sold (${counts.sold})` },
              { id: 'all', label: `All (${counts.all})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
                filter === tab.id
                  ? 'bg-[#1F5A3D] text-white shadow-xs'
                  : 'bg-white border border-[#E6E2D8] text-[#4C5E54]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Plant Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white border border-dashed border-[#D3CDC0] p-8 text-center space-y-3 flex flex-col items-center">
          <CuteLogo mood="sleepy" size={60} />
          <div>
            <h3 className="text-sm font-bold text-[#1A2620]">
              {plants.length === 0 ? 'No plants in your nursery yet' : 'No matching plants'}
            </h3>
            <p className="text-xs text-[#64756C] mt-1">
              {plants.length === 0
                ? 'Take a photo of a potted plant, set its price and direct costs.'
                : 'Try switching filters or clearing your search.'}
            </p>
          </div>
          {plants.length === 0 && (
            <button
              type="button"
              onClick={onCapturePlant}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1F5A3D] text-white text-xs font-bold"
            >
              <Camera className="w-4 h-4" /> Capture First Plant
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((plant) => {
            const matTotal = getMaterialTotal(plant.materials);
            const expectedMargin = plant.listingPrice - matTotal - getPlantPottingFixedTotal(plant);
            const saleHelpers = (plant.sale?.helperShares ?? []).filter((h) => h.stage === 'sale');

            return (
              <div
                key={plant.id}
                onClick={() => onOpenPlant(plant)}
                className="bg-white rounded-2xl overflow-hidden border border-[#E6E2D8] shadow-xs flex flex-col cursor-pointer active:scale-[0.99] transition"
              >
                <div className="relative h-44 bg-[#DFECE4]">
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
                      <Sprout className="w-12 h-12" />
                    </div>
                  )}

                  <span
                    className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide shadow-xs ${
                      plant.status === 'sold'
                        ? 'bg-[#C86D51] text-white'
                        : 'bg-[#1F5A3D] text-white'
                    }`}
                  >
                    {plant.status === 'sold' ? 'Sold' : 'Available'}
                  </span>

                  <div className="absolute bottom-2.5 right-2.5 px-3 py-1 rounded-xl bg-white/95 backdrop-blur-xs shadow font-extrabold text-sm text-[#1F5A3D]">
                    {formatMoney(
                      plant.sale?.salePrice ?? plant.listingPrice,
                      settings.currencySymbol,
                    )}
                  </div>
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                  <div>
                    <h3 className="font-bold text-base text-[#1A2620] leading-snug">
                      {plant.name}
                    </h3>
                    <div className="text-[11px] text-[#64756C] mt-0.5">
                      {plant.category} • {plant.potSize} Pot • Direct:{' '}
                      <strong>{formatMoney(matTotal, settings.currencySymbol)}</strong>
                    </div>
                  </div>

                  {plant.status === 'available' ? (
                    <div className="flex items-center justify-between pt-2 border-t border-[#F0ECE2]">
                      <div className="text-[11px] text-[#4C5E54]">
                        Est. profit:{' '}
                        <strong className="text-[#1F5A3D]">
                          {formatMoney(expectedMargin, settings.currencySymbol)}
                        </strong>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickSell(plant);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#E7F3EC] text-[#1F5A3D] text-xs font-bold flex items-center gap-1 active:scale-95"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Sell
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between pt-2 border-t border-[#F0ECE2] text-[11px]">
                      <span className="text-[#64756C] truncate pr-2">
                        {saleHelpers.length > 0
                          ? `Sale: ${saleHelpers.map((h) => h.helperName).join(', ')}`
                          : 'Direct sale'}
                      </span>
                      <span className="font-bold text-[#1F5A3D] shrink-0">
                        Profit:{' '}
                        {formatMoney(plant.sale?.ownerNetProfit ?? 0, settings.currencySymbol)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
