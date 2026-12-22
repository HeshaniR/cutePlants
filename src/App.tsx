import React, { lazy, Suspense, useEffect, useMemo, useState, useTransition } from 'react';
import {
  Camera,
  Download,
  Home,
  Package,
  PieChart,
  Settings,
  Sprout,
} from 'lucide-react';
import {
  AppSettings,
  Helper,
  HelperPayout,
  PlantItem,
  SupplyExpense,
  TabId,
} from './types';
import {
  clearBusinessRecords,
  DEFAULT_SETTINGS,
  loadAllData,
  removePayout,
  removePlant,
  removeSupply,
  replaceAllData,
  saveHelper,
  savePayout,
  savePlant,
  saveSettings,
  saveSupply,
} from './db/storage';
import { HomeTab } from './tabs/HomeTab';
import { CuteLogo, MascotMood } from './components/CuteLogo';
import { CelebrationBurst } from './components/CelebrationBurst';

// Code-split non-initial tabs and modals for faster initial load on mobile networks
const PlantsTab = lazy(() => import('./tabs/PlantsTab').then((m) => ({ default: m.PlantsTab })));
const SuppliesTab = lazy(() =>
  import('./tabs/SuppliesTab').then((m) => ({ default: m.SuppliesTab })),
);
const ProfitsTab = lazy(() =>
  import('./tabs/ProfitsTab').then((m) => ({ default: m.ProfitsTab })),
);
const SettingsTab = lazy(() =>
  import('./tabs/SettingsTab').then((m) => ({ default: m.SettingsTab })),
);

const PlantFormModal = lazy(() =>
  import('./components/PlantFormModal').then((m) => ({ default: m.PlantFormModal })),
);
const PlantDetailModal = lazy(() =>
  import('./components/PlantDetailModal').then((m) => ({ default: m.PlantDetailModal })),
);
const SellPlantModal = lazy(() =>
  import('./components/SellPlantModal').then((m) => ({ default: m.SellPlantModal })),
);
const SupplyFormModal = lazy(() =>
  import('./components/SupplyFormModal').then((m) => ({ default: m.SupplyFormModal })),
);
const PayoutModal = lazy(() =>
  import('./components/PayoutModal').then((m) => ({ default: m.PayoutModal })),
);
const HelperFormModal = lazy(() =>
  import('./components/HelperFormModal').then((m) => ({ default: m.HelperFormModal })),
);

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function upsertSorted<T extends { id: string; createdAt: number }>(
  list: T[],
  item: T,
  order: 'asc' | 'desc' = 'desc',
): T[] {
  const next = list.filter((x) => x.id !== item.id);
  next.push(item);
  next.sort((a, b) => (order === 'desc' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt));
  return next;
}

const TabFallback = () => (
  <div className="py-12 text-center text-xs font-semibold text-[#64756C]">Loading…</div>
);

export function App() {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('home');

  const [plants, setPlants] = useState<PlantItem[]>([]);
  const [supplies, setSupplies] = useState<SupplyExpense[]>([]);
  const [payouts, setPayouts] = useState<HelperPayout[]>([]);
  const [helpers, setHelpers] = useState<Helper[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  // Modals
  const [showPlantForm, setShowPlantForm] = useState(false);
  const [editingPlant, setEditingPlant] = useState<PlantItem | null>(null);
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [sellingPlant, setSellingPlant] = useState<PlantItem | null>(null);

  const [showSupplyForm, setShowSupplyForm] = useState(false);
  const [editingSupply, setEditingSupply] = useState<SupplyExpense | null>(null);

  const [showHelperForm, setShowHelperForm] = useState(false);
  const [editingHelper, setEditingHelper] = useState<Helper | null>(null);

  const [payoutTarget, setPayoutTarget] = useState<{
    helperId: string;
    helperName: string;
    owed: number;
  } | null>(null);

  // PWA install prompt
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  // Toast + Cute Mascot & Celebration state
  const [toast, setToast] = useState<string | null>(null);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const [mascotMood, setMascotMood] = useState<MascotMood>('happy');
  const [mascotTaps, setMascotTaps] = useState(0);
  const [, startTransition] = useTransition();

  const navigateTab = (tab: TabId) => {
    startTransition(() => {
      setActiveTab(tab);
    });
  };

  const triggerCelebration = () => {
    setCelebrationKey((k) => k + 1);
    setMascotMood('celebrate');
    window.setTimeout(() => setMascotMood('happy'), 1800);
  };

  const handleMascotTap = () => {
    const cheers = [
      'Hi! Pip is cheering for your nursery!',
      'Looking lush today! Tap Camera to snap a plant!',
      'Every small sprout grows into a big business!',
      'Tip: Share WhatsApp plant cards to attract buyers!',
    ];
    const nextIdx = mascotTaps % cheers.length;
    setMascotTaps((n) => n + 1);
    setMascotMood('watered');
    showToast(cheers[nextIdx]);
    window.setTimeout(() => setMascotMood('happy'), 1000);
  };

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  const refreshAllFromDb = async () => {
    const data = await loadAllData();
    setPlants(data.plants);
    setSupplies(data.supplies);
    setPayouts(data.payouts);
    setHelpers(data.helpers);
    setSettings(data.settings);
  };

  useEffect(() => {
    refreshAllFromDb()
      .catch(() => showToast('Could not load local database.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      showToast('CutePlants installed on your phone!');
    }
  };

  // Incremental O(1) IndexedDB + React state updates (avoids re-reading all plant photos on every write)
  const handleSavePlant = async (plant: PlantItem) => {
    await savePlant(plant);
    setPlants((prev) => upsertSorted(prev, plant, 'desc'));
    showToast(editingPlant ? 'Plant updated!' : 'Plant added to nursery!');
  };

  const handleDeletePlant = async (id: string) => {
    await removePlant(id);
    setSelectedPlantId(null);
    setPlants((prev) => prev.filter((p) => p.id !== id));
    showToast('Plant deleted.');
  };

  const handleConfirmSale = async (updatedPlant: PlantItem) => {
    await savePlant(updatedPlant);
    setPlants((prev) => upsertSorted(prev, updatedPlant, 'desc'));
    triggerCelebration();
    showToast('Sale recorded & profit split updated!');
  };

  const handleUndoSale = async (plant: PlantItem) => {
    const reverted: PlantItem = {
      ...plant,
      status: 'available',
      sale: undefined,
    };
    await savePlant(reverted);
    setPlants((prev) => upsertSorted(prev, reverted, 'desc'));
    showToast('Plant marked as available again.');
  };

  const handleSaveSupply = async (supply: SupplyExpense) => {
    await saveSupply(supply);
    setSupplies((prev) => upsertSorted(prev, supply, 'desc'));
    showToast(editingSupply ? 'Supply updated!' : 'Supply purchase logged!');
  };

  const handleDeleteSupply = async (id: string) => {
    await removeSupply(id);
    setSupplies((prev) => prev.filter((s) => s.id !== id));
    showToast('Supply purchase removed.');
  };

  const handleSaveHelper = async (helper: Helper) => {
    await saveHelper(helper);
    setHelpers((prev) => upsertSorted(prev, helper, 'asc'));
    showToast(editingHelper ? 'Team member updated!' : `${helper.name} added to team!`);
  };

  const handleSavePayout = async (payout: HelperPayout) => {
    await savePayout(payout);
    setPayouts((prev) => upsertSorted(prev, payout, 'desc'));
    triggerCelebration();
    showToast('Helper payout recorded!');
  };

  const handleDeletePayout = async (id: string) => {
    await removePayout(id);
    setPayouts((prev) => prev.filter((p) => p.id !== id));
    showToast('Payout record deleted.');
  };

  const handleSaveSettings = async (newSettings: AppSettings) => {
    await saveSettings(newSettings);
    setSettings(newSettings);
  };

  const handleLoadSampleData = async () => {
    const { createSampleDataset } = await import('./data/sampleData');
    const sample = createSampleDataset();
    await replaceAllData({
      ...sample,
      settings,
    });
    setPlants(sample.plants);
    setSupplies(sample.supplies);
    setPayouts(sample.payouts);
    setHelpers(sample.helpers);
    showToast('Sample nursery data loaded!');
  };

  const handleRestoreBackup = async (payload: {
    plants: PlantItem[];
    supplies: SupplyExpense[];
    payouts: HelperPayout[];
    helpers: Helper[];
    settings: AppSettings;
  }) => {
    await replaceAllData(payload);
    setPlants(payload.plants);
    setSupplies(payload.supplies);
    setPayouts(payload.payouts);
    setHelpers(payload.helpers);
    setSettings(payload.settings);
  };

  const handleClearAll = async () => {
    await clearBusinessRecords();
    setPlants([]);
    setSupplies([]);
    setPayouts([]);
  };

  const selectedPlant = useMemo(
    () => plants.find((p) => p.id === selectedPlantId) ?? null,
    [plants, selectedPlantId],
  );

  const pageTitles: Record<TabId, string> = {
    home: settings.businessName || 'CutePlants Nursery',
    plants: 'My Plants',
    supplies: 'Supplies & Costs',
    profits: 'Profits & Team Split',
    settings: 'Settings & Team',
  };

  if (loading) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center bg-[#F6F4EE] text-[#1F5A3D] gap-3">
        <CuteLogo mood="happy" size={64} className="shadow-lg rounded-2xl" />
        <div className="text-sm font-bold">Loading CutePlants…</div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#F6F4EE] text-[#1A2620] flex flex-col">
      <CelebrationBurst triggerKey={celebrationKey} />

      {/* Top App Bar */}
      <header className="sticky top-0 z-30 pt-safe bg-[#F6F4EE]/92 backdrop-blur-md border-b border-[#E6E2D8]">
        <div className="max-w-lg md:max-w-3xl lg:max-w-5xl mx-auto px-4 md:px-6 h-15 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <CuteLogo
              mood={mascotMood}
              size={40}
              interactive
              onClick={handleMascotTap}
              className="shrink-0 shadow-xs"
            />
            <div className="min-w-0">
              <h1 className="text-base font-extrabold text-[#1A2620] truncate leading-tight">
                {pageTitles[activeTab]}
              </h1>
              {activeTab === 'home' && (
                <p className="text-[11px] text-[#64756C] leading-tight">Offline Nursery Manager</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="px-2.5 py-1.5 rounded-xl bg-[#E7F3EC] text-[#1F5A3D] text-xs font-bold flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> Install
              </button>
            )}

            <button
              type="button"
              onClick={() => navigateTab(activeTab === 'settings' ? 'home' : 'settings')}
              className={`p-2.5 rounded-xl transition ${
                activeTab === 'settings'
                  ? 'bg-[#1F5A3D] text-white'
                  : 'bg-white border border-[#E6E2D8] text-[#45564D]'
              }`}
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-lg md:max-w-3xl lg:max-w-5xl mx-auto px-4 md:px-6 pt-4 md:pt-6 pb-safe">
        {activeTab === 'home' && (
          <HomeTab
            plants={plants}
            supplies={supplies}
            payouts={payouts}
            helpers={helpers}
            settings={settings}
            onCapturePlant={() => {
              setEditingPlant(null);
              setShowPlantForm(true);
            }}
            onAddSupply={() => {
              setEditingSupply(null);
              setShowSupplyForm(true);
            }}
            onNavigate={navigateTab}
            onOpenPlant={(p) => setSelectedPlantId(p.id)}
            onLoadSampleData={handleLoadSampleData}
          />
        )}

        <Suspense fallback={<TabFallback />}>
          {activeTab === 'plants' && (
            <PlantsTab
              plants={plants}
              settings={settings}
              onCapturePlant={() => {
                setEditingPlant(null);
                setShowPlantForm(true);
              }}
              onOpenPlant={(p) => setSelectedPlantId(p.id)}
              onQuickSell={(p) => setSellingPlant(p)}
            />
          )}

          {activeTab === 'supplies' && (
            <SuppliesTab
              supplies={supplies}
              settings={settings}
              onAddSupply={() => {
                setEditingSupply(null);
                setShowSupplyForm(true);
              }}
              onEditSupply={(s) => {
                setEditingSupply(s);
                setShowSupplyForm(true);
              }}
              onDeleteSupply={handleDeleteSupply}
            />
          )}

          {activeTab === 'profits' && (
            <ProfitsTab
              plants={plants}
              supplies={supplies}
              payouts={payouts}
              helpers={helpers}
              settings={settings}
              onRecordPayout={(helperId, helperName, owed) =>
                setPayoutTarget({ helperId, helperName, owed })
              }
              onDeletePayout={handleDeletePayout}
              onAddHelper={() => {
                setEditingHelper(null);
                setShowHelperForm(true);
              }}
              onOpenPlant={(p) => setSelectedPlantId(p.id)}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              settings={settings}
              helpers={helpers}
              plants={plants}
              supplies={supplies}
              payouts={payouts}
              onSaveSettings={handleSaveSettings}
              onAddHelper={() => {
                setEditingHelper(null);
                setShowHelperForm(true);
              }}
              onEditHelper={(h) => {
                setEditingHelper(h);
                setShowHelperForm(true);
              }}
              onRestoreBackup={handleRestoreBackup}
              onLoadSampleData={handleLoadSampleData}
              onClearAllData={handleClearAll}
              onToast={showToast}
            />
          )}
        </Suspense>
      </main>

      {/* Bottom Navigation with Center Capture FAB */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E6E2D8] nav-safe">
        <div className="max-w-lg md:max-w-xl mx-auto px-2 h-16 grid grid-cols-5 items-center">
          <NavButton
            active={activeTab === 'home'}
            label="Home"
            icon={<Home className="w-5 h-5" />}
            onClick={() => navigateTab('home')}
          />
          <NavButton
            active={activeTab === 'plants'}
            label="Plants"
            icon={<Sprout className="w-5 h-5" />}
            onClick={() => navigateTab('plants')}
          />

          {/* Center Camera FAB */}
          <div className="flex justify-center -mt-6">
            <button
              type="button"
              onClick={() => {
                setEditingPlant(null);
                setShowPlantForm(true);
              }}
              className="w-14 h-14 rounded-2xl bg-[#1F5A3D] text-white shadow-lg shadow-[#1F5A3D]/30 flex items-center justify-center border-4 border-[#F6F4EE] hover:scale-105 active:scale-90 transition-transform"
              aria-label="Capture new plant"
            >
              <Camera className="w-6 h-6" />
            </button>
          </div>

          <NavButton
            active={activeTab === 'supplies'}
            label="Supplies"
            icon={<Package className="w-5 h-5" />}
            onClick={() => navigateTab('supplies')}
          />
          <NavButton
            active={activeTab === 'profits'}
            label="Profits"
            icon={<PieChart className="w-5 h-5" />}
            onClick={() => navigateTab('profits')}
          />
        </div>
      </nav>

      {/* Lazy-loaded Modals */}
      <Suspense fallback={null}>
        {showPlantForm && (
          <PlantFormModal
            initialPlant={editingPlant}
            settings={settings}
            helpers={helpers}
            supplies={supplies}
            onSave={handleSavePlant}
            onClose={() => {
              setShowPlantForm(false);
              setEditingPlant(null);
            }}
          />
        )}

        {selectedPlant && (
          <PlantDetailModal
            plant={selectedPlant}
            settings={settings}
            onSellClick={() => setSellingPlant(selectedPlant)}
            onEditClick={() => {
              setEditingPlant(selectedPlant);
              setSelectedPlantId(null);
              setShowPlantForm(true);
            }}
            onUndoSale={() => handleUndoSale(selectedPlant)}
            onDelete={() => handleDeletePlant(selectedPlant.id)}
            onClose={() => setSelectedPlantId(null)}
            onToast={showToast}
          />
        )}

        {sellingPlant && (
          <SellPlantModal
            plant={sellingPlant}
            settings={settings}
            helpers={helpers}
            onConfirmSale={handleConfirmSale}
            onClose={() => setSellingPlant(null)}
          />
        )}

        {showSupplyForm && (
          <SupplyFormModal
            initialSupply={editingSupply}
            settings={settings}
            onSave={handleSaveSupply}
            onClose={() => {
              setShowSupplyForm(false);
              setEditingSupply(null);
            }}
          />
        )}

        {showHelperForm && (
          <HelperFormModal
            initialHelper={editingHelper}
            settings={settings}
            onSave={handleSaveHelper}
            onClose={() => {
              setShowHelperForm(false);
              setEditingHelper(null);
            }}
          />
        )}

        {payoutTarget && (
          <PayoutModal
            helperId={payoutTarget.helperId}
            helperName={payoutTarget.helperName}
            owedBalance={payoutTarget.owed}
            settings={settings}
            onSave={handleSavePayout}
            onClose={() => setPayoutTarget(null)}
          />
        )}
      </Suspense>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#1A2620] text-white text-xs font-semibold shadow-xl whitespace-nowrap max-w-[90vw] truncate">
          {toast}
        </div>
      )}
    </div>
  );
}

interface NavButtonProps {
  active: boolean;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}

const NavButton: React.FC<NavButtonProps> = ({ active, label, icon, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`relative flex flex-col items-center justify-center gap-0.5 py-1 transition active:scale-95 ${
      active ? 'text-[#1F5A3D] font-bold' : 'text-[#76867D] font-medium'
    }`}
  >
    {icon}
    <span className="text-[10px]">{label}</span>
    {active && (
      <span
        aria-hidden="true"
        className="w-4 h-1 rounded-full bg-[#1F5A3D] mt-0.5 animate-cute-pop"
      />
    )}
  </button>
);

export default App;
