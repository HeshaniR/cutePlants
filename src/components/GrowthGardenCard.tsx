import React, { useState } from 'react';
import { Droplets, Sparkles } from 'lucide-react';
import { CuteLogo, MascotMood } from './CuteLogo';

interface Props {
  soldCount: number;
  availableCount: number;
}

export interface GrowthMilestone {
  stageName: string;
  tagline: string;
  nextTarget: number | null;
  progressPercent: number;
}

export function getGrowthMilestone(soldCount: number): GrowthMilestone {
  if (soldCount >= 30) {
    return {
      stageName: 'Master Greenhouse',
      tagline: 'Botanical superstar — your nursery is thriving!',
      nextTarget: null,
      progressPercent: 100,
    };
  }
  if (soldCount >= 15) {
    return {
      stageName: 'Blooming Garden',
      tagline: 'Full bloom! Customers love your potted plants.',
      nextTarget: 30,
      progressPercent: Math.round(((soldCount - 15) / 15) * 100),
    };
  }
  if (soldCount >= 5) {
    return {
      stageName: 'Budding Nursery',
      tagline: 'Steady roots — keep sharing WhatsApp plant cards!',
      nextTarget: 15,
      progressPercent: Math.round(((soldCount - 5) / 10) * 100),
    };
  }
  if (soldCount >= 1) {
    return {
      stageName: 'Happy Sprout',
      tagline: 'First sales blooming — your team is off to a great start!',
      nextTarget: 5,
      progressPercent: Math.round((soldCount / 5) * 100),
    };
  }
  return {
    stageName: 'Cozy Seedling',
    tagline: 'Capture a plant and record your first sale to grow Pip!',
    nextTarget: 1,
    progressPercent: 8,
  };
}

const NURSERY_TIPS = [
  'Tip: Tap any plant → WhatsApp Card to share a pretty price poster!',
  'Tip: Bright morning sunlight makes plant photos pop on WhatsApp!',
  'Tip: Log bulk compost & stones in Supplies — Profit tracks them automatically.',
  'Tip: Back up your nursery JSON once a week in Settings for peace of mind.',
  'Pip is watered and glowing! Ready to grow more cute plants today!',
];

export const GrowthGardenCard: React.FC<Props> = ({ soldCount, availableCount }) => {
  const [waterCount, setWaterCount] = useState(0);
  const [justWatered, setJustWatered] = useState(false);

  const milestone = getGrowthMilestone(soldCount);
  const mood: MascotMood = justWatered
    ? 'watered'
    : soldCount >= 5
      ? 'celebrate'
      : soldCount === 0 && availableCount === 0
        ? 'sleepy'
        : 'happy';

  const handleWater = () => {
    setWaterCount((c) => c + 1);
    setJustWatered(true);
    window.setTimeout(() => setJustWatered(false), 1100);
  };

  const activeTip = waterCount > 0 ? NURSERY_TIPS[(waterCount - 1) % NURSERY_TIPS.length] : null;

  return (
    <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#E6E2D8] shadow-xs space-y-3">
      <div className="flex items-center gap-2.5 sm:gap-3.5">
        <CuteLogo mood={mood} size={46} interactive onClick={handleWater} className="shrink-0" />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#C86D51] shrink-0" />
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#2D7A53]">
              Nursery Stage
            </span>
          </div>
          <div className="text-sm font-extrabold text-[#1A2620] leading-tight">
            {milestone.stageName}
          </div>
          <p className="text-[11px] text-[#64756C] leading-snug mt-0.5">{milestone.tagline}</p>
        </div>

        <button
          type="button"
          onClick={handleWater}
          className={`px-2.5 sm:px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 transition active:scale-95 ${
            justWatered
              ? 'bg-[#2D7A53] text-white'
              : 'bg-[#EBF4EE] text-[#1F5A3D] hover:bg-[#DFEFE5]'
          }`}
          aria-label="Water Pip for a daily nursery tip"
        >
          <Droplets className="w-3.5 h-3.5" />
          <span>{justWatered ? 'Happy!' : 'Water'}</span>
        </button>
      </div>

      {/* Progress to next milestone */}
      <div className="space-y-1">
        <div className="h-2 rounded-full bg-[#ECE8DD] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#2D7A53] to-[#6EC292] transition-all duration-500"
            style={{ width: `${Math.max(8, milestone.progressPercent)}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] font-semibold text-[#64756C]">
          <span>{soldCount} {soldCount === 1 ? 'plant' : 'plants'} sold</span>
          <span>
            {milestone.nextTarget
              ? `Next stage at ${milestone.nextTarget} ${milestone.nextTarget === 1 ? 'sale' : 'sales'}`
              : 'Top stage reached!'}
          </span>
        </div>
      </div>

      {/* Interactive speech tip bubble when tapped/watered */}
      {activeTip && (
        <div
          key={waterCount}
          className="animate-cute-pop p-2.5 rounded-xl bg-[#FBF4EB] border border-[#F0DEC8] text-[11px] font-medium text-[#6B4A23]"
        >
          {activeTip}
        </div>
      )}
    </div>
  );
};
