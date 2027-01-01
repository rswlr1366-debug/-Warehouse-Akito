import { useEffect, useMemo, useState } from 'react';
import {
  Backpack,
  Check,
  ChevronDown,
  Crosshair,
  Flame,
  HardHat,
  LayoutGrid,
  Lock,
  RotateCw,
  Shield,
  Shirt,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react';
import {
  RARITIES,
  type CharacterId,
  type OutfitColors,
  type Rarity,
  type WeaponId,
} from '../shared/gameData.ts';
import {
  SHOP_ITEMS,
  type GearSubtype,
  type ShopItem,
  type WeaponSubtype,
} from '../shared/shopCatalog.ts';
import { CoinBadgeIcon, UcBadgeIcon } from './TacticalIcons.tsx';

export interface ShopPreviewPayload {
  kind: 'weapon' | 'character';
  weaponId?: WeaponId;
  skinId?: string | null;
  helmetSkinId?: string | null;
  backpackSkinId?: string | null;
  outfitSkinId?: string | null;
  outfit?: OutfitColors;
  character?: CharacterId;
  focusBack?: boolean;
}

interface ShopPanelProps {
  coins: number;
  uc: number;
  ownedItems: string[];
  equippedSkins?: Partial<Record<WeaponId, string>>;
  equippedHelmetSkin?: string;
  equippedBackpackSkin?: string;
  equippedOutfitSkin?: string;
  signedIn: boolean;
  onSignIn: () => void;
  onBuyItem: (item: ShopItem) => Promise<void>;
  onEquipAppearance: (character: CharacterId, outfit: OutfitColors, outfitSkinId?: string) => void;
  onEquipWeaponSkin?: (weaponId: WeaponId, skinId: string) => void;
  onEquipHelmetSkin?: (skinId: string) => void;
  onEquipBackpackSkin?: (skinId: string) => void;
  onPreviewItem?: (preview: ShopPreviewPayload | null) => void;
  onClose: () => void;
}

type MainTab = 'featured' | 'appearance' | 'weapons';
type SortMode = 'default' | 'price_asc' | 'price_desc' | 'rarity';

const RARITY_RANK: Record<Rarity, number> = {
  legendary: 5,
  epic: 4,
  rare: 3,
  uncommon: 2,
  common: 1,
};

const RARITY_BG: Record<Rarity, string> = {
  legendary: 'linear-gradient(155deg, rgba(168, 85, 247, 0.58) 0%, rgba(124, 58, 237, 0.35) 55%, rgba(28, 22, 42, 0.96) 100%)',
  epic: 'linear-gradient(155deg, rgba(147, 51, 234, 0.52) 0%, rgba(88, 28, 135, 0.38) 60%, rgba(22, 20, 34, 0.96) 100%)',
  rare: 'linear-gradient(155deg, rgba(59, 130, 246, 0.48) 0%, rgba(30, 64, 175, 0.34) 60%, rgba(16, 24, 38, 0.96) 100%)',
  uncommon: 'linear-gradient(155deg, rgba(34, 197, 94, 0.4) 0%, rgba(21, 128, 61, 0.28) 60%, rgba(16, 28, 24, 0.96) 100%)',
  common: 'linear-gradient(155deg, rgba(100, 116, 139, 0.38) 0%, rgba(51, 65, 85, 0.32) 60%, rgba(18, 22, 28, 0.96) 100%)',
};

const WEAPON_SUBTABS: Array<{ id: 'all' | WeaponSubtype; labelAr: string; icon: typeof LayoutGrid }> = [
  { id: 'all', labelAr: 'الكل', icon: LayoutGrid },
  { id: 'rifle', labelAr: 'بنادق', icon: Crosshair },
  { id: 'sniper', labelAr: 'قنص', icon: Target },
  { id: 'shotgun', labelAr: 'شوتجن', icon: Flame },
  { id: 'smg', labelAr: 'رشاش', icon: Zap },
  { id: 'pistol', labelAr: 'مسدس', icon: Shield },
];

const GEAR_SUBTABS: Array<{ id: 'all' | GearSubtype; labelAr: string; icon: typeof LayoutGrid }> = [
  { id: 'all', labelAr: 'الكل', icon: LayoutGrid },
  { id: 'outfit', labelAr: 'بدلات', icon: Shirt },
  { id: 'helmet', labelAr: 'خوذات', icon: HardHat },
  { id: 'backpack', labelAr: 'حقائب', icon: Backpack },
];

export function ShopPanel({
  coins,
  uc,
  ownedItems,
  equippedSkins,
  equippedHelmetSkin = 'helmet_default',
  equippedBackpackSkin = 'backpack_black',
  equippedOutfitSkin = 'char_tariq_base',
  onBuyItem,
  onEquipAppearance,
  onEquipWeaponSkin,
  onEquipHelmetSkin,
  onEquipBackpackSkin,
  onPreviewItem,
  onClose,
}: ShopPanelProps) {
  const [mainTab, setMainTab] = useState<MainTab>('weapons');
  const [weaponSub, setWeaponSub] = useState<'all' | WeaponSubtype>('all');
  const [gearSub, setGearSub] = useState<'all' | GearSubtype>('all');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [selectedId, setSelectedId] = useState<string>(SHOP_ITEMS[0]?.id ?? '');
  const [turnBack, setTurnBack] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const visibleItems = useMemo(() => {
    let list = SHOP_ITEMS.filter((item) => {
      if (mainTab === 'featured') return Boolean(item.featured);
      if (mainTab === 'weapons') {
        if (item.category !== 'weapon') return false;
        return weaponSub === 'all' || item.weaponSubtype === weaponSub;
      }
      // appearance
      if (item.category === 'weapon') return false;
      return gearSub === 'all' || item.gearType === gearSub;
    });

    if (sortMode !== 'default') {
      list = [...list].sort((a, b) => {
        if (sortMode === 'price_asc') return a.price - b.price;
        if (sortMode === 'price_desc') return b.price - a.price;
        return RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity] || b.price - a.price;
      });
    }
    return list;
  }, [mainTab, weaponSub, gearSub, sortMode]);

  const selectedItem = useMemo(
    () => visibleItems.find((i) => i.id === selectedId) ?? visibleItems[0] ?? null,
    [visibleItems, selectedId],
  );

  // Sync live 3D showcase preview whenever player switches item/tab
  useEffect(() => {
    if (!onPreviewItem) return;
    if (!selectedItem) {
      onPreviewItem(null);
      return;
    }
    if (selectedItem.category === 'weapon' && selectedItem.weaponId) {
      onPreviewItem({
        kind: 'weapon',
        weaponId: selectedItem.weaponId,
        skinId: selectedItem.skinId ?? null,
      });
    } else {
      onPreviewItem({
        kind: 'character',
        character: selectedItem.character,
        outfit: selectedItem.outfit,
        outfitSkinId: selectedItem.outfitSkinId ?? null,
        helmetSkinId: selectedItem.helmetSkinId ?? null,
        backpackSkinId: selectedItem.backpackSkinId ?? null,
        focusBack: selectedItem.gearType === 'backpack' || turnBack,
      });
    }
  }, [selectedItem, turnBack, onPreviewItem]);

  useEffect(() => {
    return () => {
      onPreviewItem?.(null);
    };
  }, [onPreviewItem]);

  const isItemEquipped = (item: ShopItem): boolean => {
    if (item.weaponId && item.skinId) {
      return equippedSkins?.[item.weaponId] === item.skinId;
    }
    if (item.helmetSkinId) {
      return equippedHelmetSkin === item.helmetSkinId;
    }
    if (item.backpackSkinId) {
      return equippedBackpackSkin === item.backpackSkinId;
    }
    if (item.outfitSkinId) {
      return equippedOutfitSkin === item.outfitSkinId;
    }
    return false;
  };

  const handleBuy = async (item: ShopItem) => {
    setBusyId(item.id);
    setMsg(null);
    try {
      await onBuyItem(item);
      setMsg({ type: 'ok', text: `تم شراء ${item.nameAr} بنجاح!` });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'تعذر إتمام عملية الشراء.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleEquip = (item: ShopItem) => {
    if (item.weaponId && item.skinId && onEquipWeaponSkin) {
      onEquipWeaponSkin(item.weaponId, item.skinId);
      setMsg({ type: 'ok', text: `تم تجهيز ${item.nameAr}` });
    } else if (item.helmetSkinId && onEquipHelmetSkin) {
      onEquipHelmetSkin(item.helmetSkinId);
      setMsg({ type: 'ok', text: `تم تجهيز ${item.nameAr}` });
    } else if (item.backpackSkinId && onEquipBackpackSkin) {
      onEquipBackpackSkin(item.backpackSkinId);
      setMsg({ type: 'ok', text: `تم تجهيز ${item.nameAr}` });
    } else if (item.character && item.outfit) {
      onEquipAppearance(item.character, item.outfit, item.outfitSkinId);
      setMsg({ type: 'ok', text: `تم تجهيز ${item.nameAr}` });
    }
  };

  const isWeaponList = mainTab === 'weapons';
  const showTurnButton = selectedItem && selectedItem.category !== 'weapon';

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col pointer-events-none select-none overflow-hidden"
      style={{
        background:
          'linear-gradient(90deg, rgba(10,14,20,0.48) 0%, rgba(12,16,22,0.12) 48%, rgba(8,11,16,0.72) 100%)',
      }}
      data-ui="true"
      dir="ltr"
    >
      {/* Top Bar: Currencies + Shop Title + Close X (matches PUBG Mobile RTL header) */}
      <div
        className="pointer-events-auto flex items-center justify-end gap-2 sm:gap-3 px-3 sm:px-5 py-1.5 sm:py-2 border-b border-white/10 bg-[#10151d]/75 shrink-0"
        style={{
          paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
          paddingLeft: 'max(10px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(10px, env(safe-area-inset-right, 0px))',
        }}
      >
        <div className="mr-auto flex items-center gap-2">
          {showTurnButton && (
            <button
              onClick={() => setTurnBack((b) => !b)}
              className="flex items-center gap-1 rounded border border-white/20 bg-[#121720] px-2 py-1 text-[10px] font-bold text-slate-200 hover:border-amber-400 hover:text-white cursor-pointer"
              title="تدوير الشخصية"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{turnBack ? 'الأمام' : 'الخلف'}</span>
            </button>
          )}
        </div>

        {/* Coins C */}
        <div className="flex items-center gap-1.5 rounded bg-[#0a0d12]/90 border border-white/15 px-2.5 py-1 font-mono-num text-xs sm:text-sm font-bold text-white">
          <CoinBadgeIcon className="h-4 w-4" />
          <span>{coins.toLocaleString()}</span>
        </div>

        {/* AK Currency */}
        <div className="flex items-center gap-1.5 rounded bg-[#0a0d12]/90 border border-amber-400/45 px-2.5 py-1 font-mono-num text-xs sm:text-sm font-bold text-amber-300">
          <UcBadgeIcon className="h-4 w-6" />
          <span>{uc.toLocaleString()}</span>
        </div>

        <div className="hidden sm:block text-sm sm:text-base font-extrabold text-white pl-1 pr-1" dir="rtl">
          المتجر
        </div>

        <button
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded border border-white/20 bg-[#141a22] text-white hover:border-red-400 hover:text-red-300 cursor-pointer"
          aria-label="إغلاق"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Main Split Workspace: Open Live 3D Showcase (left) + Catalog Drawer (right) + Primary Rail (far right) */}
      <div className="flex-1 min-h-0 flex justify-between overflow-hidden">
        {/* LEFT: Open 3D Preview Stage + Bottom-Left Item Info & Golden Buy Button */}
        <div
          className="flex-1 min-w-0 relative flex flex-col justify-end pointer-events-none"
          style={{
            paddingBottom: 'max(10px, env(safe-area-inset-bottom, 0px))',
            paddingLeft: 'max(12px, env(safe-area-inset-left, 0px))',
          }}
        >
          {/* Floating selected item artwork fallback badge only on ultra-narrow viewports */}
          {selectedItem && (
            <div className="pointer-events-auto flex flex-col items-start gap-1.5 pb-1 pr-2 max-w-[235px] sm:max-w-[265px]" dir="rtl">
              {msg && (
                <div
                  className={`w-full rounded px-2.5 py-1 text-[10px] sm:text-xs font-bold border ${
                    msg.type === 'ok'
                      ? 'bg-emerald-950/90 border-emerald-500/60 text-emerald-300'
                      : 'bg-red-950/90 border-red-500/60 text-red-300'
                  }`}
                >
                  {msg.text}
                </div>
              )}

              {/* Item Name with Rarity Accent Bar (matches PUBG screenshot!) */}
              <div
                className="w-full px-2.5 py-1 rounded-sm"
                style={{
                  background: `linear-gradient(270deg, ${RARITIES[selectedItem.rarity].color}66 0%, rgba(12,16,22,0.82) 100%)`,
                  borderRight: `3px solid ${RARITIES[selectedItem.rarity].color}`,
                }}
              >
                <div className="text-xs sm:text-sm font-extrabold text-white leading-tight truncate">
                  {selectedItem.nameAr}
                </div>
              </div>

              {/* Price Strip + Golden Buy / Equip Button */}
              {(() => {
                const owned = ownedItems.includes(selectedItem.id);
                const equipped = isItemEquipped(selectedItem);
                const canAfford =
                  selectedItem.currency === 'coins'
                    ? coins >= selectedItem.price
                    : uc >= selectedItem.price;
                const isBusy = busyId === selectedItem.id;

                return (
                  <div className="w-full flex flex-col overflow-hidden rounded-sm border border-white/25 shadow-2xl">
                    {!owned && (
                      <div className="flex items-center justify-center gap-1.5 bg-[#d9dde2]/95 px-3 py-1 text-[#11151b]">
                        {selectedItem.currency === 'coins' ? (
                          <CoinBadgeIcon className="h-4 w-4" />
                        ) : (
                          <UcBadgeIcon className="h-4 w-6" />
                        )}
                        <span className="font-mono-num text-xs sm:text-sm font-extrabold">
                          {selectedItem.price.toLocaleString()}
                        </span>
                      </div>
                    )}

                    {owned ? (
                      equipped ? (
                        <div className="w-full flex items-center justify-center gap-1.5 bg-[#1e2630]/95 py-2 text-xs sm:text-sm font-extrabold text-amber-300 border-t border-amber-400/40">
                          <Check className="h-4 w-4" />
                          <span>مجهّز</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleEquip(selectedItem)}
                          className="w-full flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 py-2 text-xs sm:text-sm font-extrabold text-slate-950 transition-colors cursor-pointer"
                        >
                          <Check className="h-4 w-4" />
                          <span>تجهيز</span>
                        </button>
                      )
                    ) : (
                      <button
                        onClick={() => void handleBuy(selectedItem)}
                        disabled={isBusy}
                        className={`w-full flex items-center justify-center gap-1.5 py-2 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer disabled:opacity-60 ${
                          canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-[#191306]'
                            : 'bg-slate-600/95 hover:bg-slate-500 text-slate-100'
                        }`}
                      >
                        {!canAfford && <Lock className="h-3.5 w-3.5" />}
                        <span>{isBusy ? 'جارٍ الشراء...' : canAfford ? 'شراء' : 'رصيد غير كافٍ'}</span>
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* RIGHT: Catalog Pane + Sub-category Icon Rail + Primary Category Rail */}
        <div
          className="pointer-events-auto flex h-full shrink-0 bg-[#12161c]/82 border-l border-white/15"
          style={{
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
            paddingRight: 'env(safe-area-inset-right, 0px)',
          }}
        >
          {/* Catalog List / Grid */}
          <div className="w-[218px] sm:w-[272px] lg:w-[304px] h-full flex flex-col border-r border-white/15 bg-[#9ca3af]/18">
            {/* Sort Dropdown Header (matches "افتراضي v" in screenshot) */}
            <div className="px-2 py-1.5 border-b border-white/15 shrink-0">
              <div className="relative">
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="w-full appearance-none rounded-sm border border-white/30 bg-[#e5e7eb]/85 py-1 pl-6 pr-2 text-center text-[11px] font-bold text-[#14181f] outline-none cursor-pointer"
                  dir="rtl"
                >
                  <option value="default">افتراضي</option>
                  <option value="rarity">حسب الجودة</option>
                  <option value="price_desc">الأعلى سعراً</option>
                  <option value="price_asc">الأقل سعراً</option>
                </select>
                <ChevronDown className="pointer-events-none h-3.5 w-3.5 text-[#14181f] absolute left-2 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Scrollable Items */}
            {visibleItems.length === 0 ? (
              <div className="flex-1 flex items-center justify-center p-4 text-center text-xs text-slate-300" dir="rtl">
                لا توجد عناصر في هذا القسم حالياً
              </div>
            ) : isWeaponList ? (
              /* WEAPONS TAB: Wide horizontal cards stacked vertically (matches 1768ba93.jpg) */
              <div className="flex-1 overflow-y-auto wc-scroll p-1.5 flex flex-col gap-1.5">
                {visibleItems.map((item) => {
                  const active = selectedItem?.id === item.id;
                  const owned = ownedItems.includes(item.id);
                  const equipped = isItemEquipped(item);
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setSelectedId(item.id);
                        setMsg(null);
                      }}
                      className={`group relative w-full rounded-sm overflow-hidden flex flex-col transition-all cursor-pointer shrink-0 ${
                        active
                          ? 'ring-2 ring-orange-500 border border-orange-400'
                          : 'border border-white/15 hover:border-amber-300/60'
                      }`}
                    >
                      <div
                        className="relative w-full h-[76px] sm:h-[88px] flex items-center justify-center px-2 py-1"
                        style={{ background: RARITY_BG[item.rarity] }}
                      >
                        <img
                          src={item.image}
                          alt={item.nameAr}
                          referrerPolicy="no-referrer"
                          className={`h-full w-full transition-transform duration-200 group-hover:scale-105 ${
                            item.isCutout ? 'object-contain' : 'object-cover rounded-sm'
                          }`}
                        />
                        {owned && (
                          <span
                            className={`absolute top-1 left-1 rounded px-1.5 py-0.5 text-[8px] font-extrabold leading-none ${
                              equipped
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-emerald-500 text-slate-950'
                            }`}
                          >
                            {equipped ? 'مجهّز' : 'مملوك'}
                          </span>
                        )}
                      </div>

                      {/* Bottom white strip matching PUBG Mobile weapon card */}
                      <div className="w-full flex items-center justify-between gap-1 bg-[#f1f5f9] px-1.5 py-1 text-[#11151b]">
                        <div className="flex items-center gap-1 shrink-0">
                          {item.currency === 'coins' ? (
                            <CoinBadgeIcon className="h-3.5 w-3.5" />
                          ) : (
                            <UcBadgeIcon className="h-3.5 w-5" />
                          )}
                          <span className="font-mono-num text-[10px] font-extrabold">
                            {owned ? '—' : item.price.toLocaleString()}
                          </span>
                        </div>
                        <span className="text-[10px] sm:text-[11px] font-extrabold truncate text-right" dir="rtl">
                          {item.name}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* APPEARANCE & FEATURED TABS: 3-column square grid (matches 68b62a61.jpg) */
              <div className="flex-1 overflow-y-auto wc-scroll p-1.5 grid grid-cols-3 gap-1.5 content-start">
                {visibleItems.map((item) => {
                  const active = selectedItem?.id === item.id;
                  const owned = ownedItems.includes(item.id);
                  const equipped = isItemEquipped(item);
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setSelectedId(item.id);
                        setTurnBack(item.gearType === 'backpack');
                        setMsg(null);
                      }}
                      className={`group flex flex-col rounded-sm overflow-hidden transition-all cursor-pointer ${
                        active
                          ? 'ring-2 ring-orange-500 border border-orange-400'
                          : 'border border-white/15 hover:border-amber-300/60'
                      }`}
                    >
                      <div
                        className="relative aspect-square w-full flex items-center justify-center p-1 overflow-hidden"
                        style={{ background: RARITY_BG[item.rarity] }}
                      >
                        <img
                          src={item.image}
                          alt={item.nameAr}
                          referrerPolicy="no-referrer"
                          className={`h-full w-full transition-transform duration-200 group-hover:scale-105 ${
                            item.isCutout ? 'object-contain' : 'object-cover object-top'
                          }`}
                        />
                        {owned && (
                          <span
                            className={`absolute top-0.5 left-0.5 rounded px-1 py-0.5 text-[7.5px] font-extrabold leading-none ${
                              equipped
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-emerald-500 text-slate-950'
                            }`}
                          >
                            {equipped ? 'مجهّز' : 'مملوك'}
                          </span>
                        )}
                      </div>
                      <div
                        className={`w-full flex items-center justify-center gap-0.5 py-0.5 px-0.5 ${
                          active ? 'bg-[#f8fafc] text-[#11151b]' : 'bg-[#1a1f28]/95 text-white'
                        }`}
                      >
                        {owned ? (
                          <span className="text-[8.5px] font-extrabold text-emerald-500">مملوك</span>
                        ) : (
                          <>
                            {item.currency === 'coins' ? (
                              <CoinBadgeIcon className="h-3 w-3 shrink-0" />
                            ) : (
                              <UcBadgeIcon className="h-3 w-4.5 shrink-0 !text-[7.5px] !px-1" />
                            )}
                            <span className="font-mono-num text-[9px] font-extrabold truncate">
                              {item.price.toLocaleString()}
                            </span>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sub-Category Vertical Icon Rail (only on Weapons & Appearance) */}
          {mainTab !== 'featured' && (
            <div className="w-[38px] sm:w-[44px] h-full flex flex-col items-center bg-[#181e27]/95 border-r border-white/15 shrink-0 overflow-y-auto wc-scroll">
              {(mainTab === 'weapons' ? WEAPON_SUBTABS : GEAR_SUBTABS).map((st) => {
                const Icon = st.icon;
                const active = mainTab === 'weapons' ? weaponSub === st.id : gearSub === st.id;
                return (
                  <button
                    key={st.id}
                    onClick={() => {
                      if (mainTab === 'weapons') {
                        setWeaponSub(st.id as 'all' | WeaponSubtype);
                      } else {
                        setGearSub(st.id as 'all' | GearSubtype);
                        if (st.id === 'backpack') setTurnBack(true);
                        else if (st.id === 'helmet' || st.id === 'outfit') setTurnBack(false);
                      }
                      setMsg(null);
                    }}
                    title={st.labelAr}
                    className={`relative flex h-11 sm:h-12 w-full items-center justify-center border-b border-white/10 transition-colors cursor-pointer shrink-0 ${
                      active ? 'bg-white/12 text-white' : 'text-slate-400 hover:bg-white/8 hover:text-slate-100'
                    }`}
                  >
                    {active && <span className="absolute right-0 top-1 bottom-1 w-0.5 bg-blue-500" />}
                    <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                  </button>
                );
              })}
            </div>
          )}

          {/* Far-Right Primary Category Rail (strictly existing features only!) */}
          <div className="w-[74px] sm:w-[92px] h-full flex flex-col bg-[#c6cbd2]/88 text-[#1e242c] shrink-0" dir="rtl">
            {([
              { id: 'featured', labelAr: 'الموصى به', icon: Sparkles },
              { id: 'appearance', labelAr: 'الهيئة', icon: Shirt },
              { id: 'weapons', labelAr: 'الأسلحة', icon: Crosshair },
            ] as const).map((tab) => {
              const Icon = tab.icon;
              const active = mainTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setMainTab(tab.id);
                    setMsg(null);
                    if (tab.id === 'appearance') setTurnBack(false);
                  }}
                  className={`relative flex items-center justify-center gap-1 h-12 sm:h-14 w-full px-1.5 text-[11px] sm:text-xs font-extrabold border-b border-black/15 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2a313a] text-white'
                      : 'text-[#1b2028] hover:bg-black/10'
                  }`}
                >
                  {active && <span className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500" />}
                  <Icon className="h-3.5 w-3.5 shrink-0 hidden sm:block" />
                  <span className="truncate">{tab.labelAr}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
