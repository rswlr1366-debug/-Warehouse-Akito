import { useEffect, useMemo, useState } from 'react';
import {
  Backpack,
  Ban,
  Box,
  Check,
  Crosshair,
  HardHat,
  HeartPulse,
  RotateCw,
  Search,
  Shield,
  Shirt,
  Trash2,
  X,
} from 'lucide-react';
import {
  ARMOR_LEVELS,
  BACKPACK_LEVELS,
  GRENADES,
  HEALS,
  HELMET_LEVELS,
  RARITIES,
  SCOPES,
  WEAPONS,
  computeInventoryWeight,
  type CharacterId,
  type GrenadeId,
  type HealId,
  type InventoryState,
  type LootKind,
  type OutfitColors,
  type Rarity,
  type ScopeId,
  type WeaponId,
  type WeaponSlotState,
} from '../shared/gameData.ts';
import { CHARACTER_OUTFITS, DEFAULT_CHARACTER_OUTFITS } from '../shared/characterSkins.ts';
import { SHOP_IMAGES, SHOP_ITEMS } from '../shared/shopCatalog.ts';
import { ARMOR_VEST_IMAGES, BACKPACK_SKINS, HELMET_SKINS } from '../shared/gearSkins.ts';
import { DEFAULT_EQUIPPED_SKINS, WEAPON_SKINS } from '../shared/weaponSkins.ts';
import { CoinBadgeIcon, LootItemThumb, UcBadgeIcon } from './TacticalIcons.tsx';

interface InventoryPanelProps {
  inv: InventoryState;
  inMatch: boolean;
  hp?: number;
  armor?: number;
  coins?: number;
  uc?: number;
  ownedItems?: string[];
  equippedSkins?: Partial<Record<WeaponId, string>>;
  equippedHelmetSkin?: string;
  equippedBackpackSkin?: string;
  equippedOutfitSkin?: string;
  activeCharacter?: CharacterId;
  activeOutfit?: OutfitColors;
  onSelectSlot: (slot: 'primary' | 'secondary' | 'pistol') => void;
  onAttachScope: (slot: 'primary' | 'secondary' | 'pistol', scope: ScopeId) => void;
  onSelectGrenade: (gid: GrenadeId) => void;
  onUseHeal: (hid: HealId) => void;
  onDropWeapon: (slot: 'primary' | 'secondary' | 'pistol') => void;
  onDropScope: (scope: ScopeId) => void;
  onDropGrenade: (gid: GrenadeId) => void;
  onDropHeal: (hid: HealId) => void;
  onDropAmmo?: (ammoType: keyof InventoryState['ammo']) => void;
  onEquipAppearance?: (character: CharacterId, outfit: OutfitColors, outfitSkinId?: string) => void;
  onEquipWeaponSkin?: (weaponId: WeaponId, skinId: string) => void;
  onEquipHelmetSkin?: (skinId: string) => void;
  onEquipBackpackSkin?: (skinId: string) => void;
  onPreviewCharacter?: (preview: {
    kind: 'character';
    weaponId?: WeaponId;
    skinId?: string | null;
    helmetSkinId?: string | null;
    backpackSkinId?: string | null;
    outfitSkinId?: string | null;
    outfit?: OutfitColors;
    character?: CharacterId;
    focusBack?: boolean;
  } | null) => void;
  onClose: () => void;
}

type BagTab = 'all' | 'ammo' | 'items' | 'scopes';
type LobbyTab = 'outfits' | 'helmets' | 'weapons' | 'backpacks' | 'gear';

interface LobbyGridItem {
  id: string;
  name: string;
  nameAr: string;
  category: LobbyTab;
  rarity: Rarity;
  descAr: string;
  qty: number;
  kind?: LootKind;
  itemId?: string;
  image?: string;
  isCutout?: boolean;
  weaponId?: WeaponId;
  skinId?: string;
  helmetSkinId?: string;
  backpackSkinId?: string;
  outfitSkinId?: string;
  character?: CharacterId;
  outfit?: OutfitColors;
  owned: boolean;
}

const WEAPON_RAIL_ORDER: WeaponId[] = ['m4a1', 'akm', 'awm', 'm870', 'mp5', 'glock17', 'deagle'];

const RARITY_BG: Record<Rarity, string> = {
  legendary: 'linear-gradient(155deg, rgba(168, 85, 247, 0.62) 0%, rgba(124, 58, 237, 0.36) 55%, rgba(28, 22, 42, 0.96) 100%)',
  epic: 'linear-gradient(155deg, rgba(147, 51, 234, 0.54) 0%, rgba(88, 28, 135, 0.38) 60%, rgba(22, 20, 34, 0.96) 100%)',
  rare: 'linear-gradient(155deg, rgba(59, 130, 246, 0.5) 0%, rgba(30, 64, 175, 0.34) 60%, rgba(16, 24, 38, 0.96) 100%)',
  uncommon: 'linear-gradient(155deg, rgba(34, 197, 94, 0.42) 0%, rgba(21, 128, 61, 0.28) 60%, rgba(16, 28, 24, 0.96) 100%)',
  common: 'linear-gradient(155deg, rgba(100, 116, 139, 0.38) 0%, rgba(51, 65, 85, 0.32) 60%, rgba(18, 22, 28, 0.96) 100%)',
};

const RARITY_ORDER: Record<Rarity, number> = {
  legendary: 5,
  epic: 4,
  rare: 3,
  uncommon: 2,
  common: 1,
};

export function InventoryPanel({
  inv,
  inMatch,
  armor = 0,
  coins = 0,
  uc = 0,
  ownedItems = [],
  equippedSkins = DEFAULT_EQUIPPED_SKINS,
  equippedHelmetSkin = 'helmet_default',
  equippedBackpackSkin = 'backpack_black',
  equippedOutfitSkin = DEFAULT_CHARACTER_OUTFITS.Tariq,
  onSelectSlot,
  onAttachScope,
  onSelectGrenade,
  onUseHeal,
  onDropWeapon,
  onDropScope,
  onDropGrenade,
  onDropHeal,
  onDropAmmo,
  onEquipAppearance,
  onEquipWeaponSkin,
  onEquipHelmetSkin,
  onEquipBackpackSkin,
  onPreviewCharacter,
  onClose,
}: InventoryPanelProps) {
  const [bagTab, setBagTab] = useState<BagTab>('all');
  const [lobbyTab, setLobbyTab] = useState<LobbyTab>('weapons');
  const [activeWeaponTab, setActiveWeaponTab] = useState<WeaponId>('m4a1');
  const [turnBack, setTurnBack] = useState(false);
  const [search, setSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState<'all' | Rarity>('all');
  const [selectedLobbyId, setSelectedLobbyId] = useState<string | null>(null);

  const cap = BACKPACK_LEVELS[inv.backpackLevel].capacity;
  const weight = computeInventoryWeight(inv);
  const pct = Math.min(100, Math.round((weight / cap) * 100));

  // Build lobby catalog (owned shop items + built-in character outfits + starting weapons/gear)
  const lobbyItems = useMemo<LobbyGridItem[]>(() => {
    const list: LobbyGridItem[] = [];

    // Shop items owned (skip weapon, helmet, backpack, & outfit skins since they are added cleanly below from their registries)
    for (const s of SHOP_ITEMS) {
      if (s.skinId || s.helmetSkinId || s.backpackSkinId || s.outfitSkinId) continue;
      const owned = ownedItems.includes(s.id);
      if (!owned) continue;
      list.push({
        id: s.id,
        name: s.name,
        nameAr: s.nameAr,
        category: s.category === 'weapon' ? 'weapons' : s.category === 'gear' ? 'gear' : 'outfits',
        rarity: s.rarity,
        descAr: s.descriptionAr,
        qty: 1,
        image: s.image,
        character: s.character,
        outfit: s.outfit,
        owned: true,
      });
    }

    // Batch 1 weapon skins (default skins always owned + purchased premium skins)
    for (const skin of WEAPON_SKINS) {
      const owned = Boolean(skin.isDefault) || ownedItems.includes(skin.id);
      if (!owned) continue;
      list.push({
        id: `skin_${skin.id}`,
        name: skin.name,
        nameAr: skin.nameAr,
        category: 'weapons',
        rarity: skin.rarity,
        descAr: skin.descriptionAr,
        qty: 1,
        kind: 'weapon',
        itemId: skin.weaponId,
        image: skin.image,
        isCutout: true,
        weaponId: skin.weaponId,
        skinId: skin.id,
        owned: true,
      });
    }

    // Batch 1 characters & outfits ONLY (old Adam / Soldier / Operator outfits removed)
    for (const o of CHARACTER_OUTFITS) {
      const owned = Boolean(o.isDefault) || ownedItems.includes(o.id);
      if (!owned) continue;
      list.push({
        id: o.id,
        name: o.name,
        nameAr: o.nameAr,
        category: 'outfits',
        rarity: o.rarity,
        descAr: o.descriptionAr,
        qty: 1,
        image: o.image,
        isCutout: true,
        outfitSkinId: o.id,
        character: o.character,
        outfit: o.colors,
        owned: true,
      });
    }

    // Core weapons without full skin packs yet
    const weaponImgMap: Partial<Record<string, string>> = {
      akm: SHOP_IMAGES.akm,
    };
    (['akm', 'deagle'] as const).forEach((wId) => {
      const w = WEAPONS[wId];
      list.push({
        id: `wpn_${wId}`,
        name: w.name,
        nameAr: w.nameAr,
        category: 'weapons',
        rarity: w.rarity,
        descAr: `ضرر ${w.damage} · مدى ${w.range}م · سعة المخزن ${w.magSize} (${w.ammoType})`,
        qty: 1,
        kind: 'weapon',
        itemId: wId,
        image: weaponImgMap[wId],
        isCutout: false,
        weaponId: wId,
        owned: true,
      });
    });

    // Owned & default Helmet Skins (dedicated Helmets tab matching screenshot 4e0aa6bd.jpg!)
    for (const hs of HELMET_SKINS) {
      const owned = Boolean(hs.isDefault) || ownedItems.includes(hs.id);
      if (!owned) continue;
      list.push({
        id: `hskin_${hs.id}`,
        name: hs.name,
        nameAr: hs.nameAr,
        category: 'helmets',
        rarity: hs.rarity,
        descAr: hs.descriptionAr,
        qty: 1,
        kind: 'helmet',
        itemId: hs.id,
        image: hs.image,
        isCutout: true,
        helmetSkinId: hs.id,
        owned: true,
      });
    }

    // Owned & default Backpack Skins (dedicated Backpacks tab!)
    for (const bs of BACKPACK_SKINS) {
      const owned = Boolean(bs.isDefault) || ownedItems.includes(bs.id);
      if (!owned) continue;
      list.push({
        id: `bskin_${bs.id}`,
        name: bs.name,
        nameAr: bs.nameAr,
        category: 'backpacks',
        rarity: bs.rarity,
        descAr: bs.descriptionAr,
        qty: 1,
        kind: 'backpack',
        itemId: bs.id,
        image: bs.image,
        isCutout: true,
        backpackSkinId: bs.id,
        owned: true,
      });
    }

    // Armor Vests Lv.1 / Lv.2 / Lv.3 (exact user-supplied PNG cutouts!)
    ([1, 2, 3] as const).forEach((lv) => {
      list.push({
        id: `gear_armor_lv${lv}`,
        name: `Armor Vest Lv.${lv}`,
        nameAr: `درع باليستي Lv.${lv}`,
        category: 'gear',
        rarity: ARMOR_LEVELS[lv].rarity,
        descAr: `يقلل الضرر بنسبة ${Math.round(ARMOR_LEVELS[lv].reduction * 100)}% (متانة ${ARMOR_LEVELS[lv].maxArmor}).`,
        qty: 1,
        kind: 'armor',
        itemId: `lv${lv}`,
        image: ARMOR_VEST_IMAGES[lv],
        isCutout: true,
        owned: true,
      });
    });

    // Scopes & tactical gear stock
    (['red_dot', 'holographic', 'x2', 'x4', 'sniper'] as ScopeId[]).forEach((sid) => {
      const sc = SCOPES[sid];
      list.push({
        id: `scp_${sid}`,
        name: sc.name,
        nameAr: sc.nameAr,
        category: 'gear',
        rarity: sc.rarity,
        descAr: `منظار تقريب ${sc.zoom}x مع حساسية مستقلة في الإعدادات.`,
        qty: Math.max(1, inv.scopes[sid]),
        kind: 'scope',
        itemId: sid,
        owned: true,
      });
    });

    (['medkit', 'bandage'] as HealId[]).forEach((hid) => {
      const h = HEALS[hid];
      list.push({
        id: `hl_${hid}`,
        name: h.name,
        nameAr: h.nameAr,
        category: 'gear',
        rarity: h.rarity,
        descAr: `يستعيد ${h.healAmount} نقطة صحة خلال ${h.castTime} ثانية.`,
        qty: Math.max(1, inv.heals[hid]),
        kind: 'heal',
        itemId: hid,
        owned: true,
      });
    });

    (['frag', 'smoke', 'flash'] as GrenadeId[]).forEach((gid) => {
      const g = GRENADES[gid];
      list.push({
        id: `gr_${gid}`,
        name: g.name,
        nameAr: g.nameAr,
        category: 'gear',
        rarity: g.rarity,
        descAr: `نصف قطر التأثير ${g.radius}م · مؤقت ${g.fuse} ثانية.`,
        qty: Math.max(1, inv.grenades[gid]),
        kind: 'grenade',
        itemId: gid,
        owned: true,
      });
    });

    return list.sort((a, b) => RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity]);
  }, [ownedItems, inv.scopes, inv.heals, inv.grenades]);

  const weaponCounts = useMemo(() => {
    const counts: Partial<Record<WeaponId, number>> = {};
    for (const item of lobbyItems) {
      if (item.category === 'weapons' && item.weaponId) {
        counts[item.weaponId] = (counts[item.weaponId] ?? 0) + 1;
      }
    }
    return counts;
  }, [lobbyItems]);

  const weaponThumbMap = useMemo(() => {
    const thumbs: Partial<Record<WeaponId, string>> = {};
    for (const wId of WEAPON_RAIL_ORDER) {
      const eqSkinId = equippedSkins[wId] ?? `${wId}_default`;
      const eqItem = lobbyItems.find((i) => i.weaponId === wId && i.skinId === eqSkinId && i.image);
      const anyItem = lobbyItems.find((i) => i.weaponId === wId && i.image);
      thumbs[wId] = eqItem?.image ?? anyItem?.image;
    }
    return thumbs;
  }, [lobbyItems, equippedSkins]);

  const filteredLobbyItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lobbyItems.filter((item) => {
      if (item.category !== lobbyTab) return false;
      if (lobbyTab === 'weapons' && item.weaponId !== activeWeaponTab) return false;
      if (rarityFilter !== 'all' && item.rarity !== rarityFilter) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.nameAr.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [lobbyItems, lobbyTab, activeWeaponTab, rarityFilter, search]);

  const selectedLobbyItem =
    filteredLobbyItems.find((i) => i.id === selectedLobbyId) ?? filteredLobbyItems[0] ?? null;

  const isItemEquipped = (item: LobbyGridItem): boolean => {
    if (item.weaponId && item.skinId) {
      return (equippedSkins[item.weaponId] ?? `${item.weaponId}_default`) === item.skinId;
    }
    if (item.helmetSkinId) return equippedHelmetSkin === item.helmetSkinId;
    if (item.backpackSkinId) return equippedBackpackSkin === item.backpackSkinId;
    if (item.outfitSkinId) return equippedOutfitSkin === item.outfitSkinId;
    return false;
  };

  // Keep live 3D soldier synchronized with selected Inventory item (always stays visible on left!)
  useEffect(() => {
    if (inMatch || !onPreviewCharacter) return;
    if (!selectedLobbyItem) {
      onPreviewCharacter(null);
      return;
    }
    if (selectedLobbyItem.weaponId) {
      onPreviewCharacter({
        kind: 'character',
        weaponId: selectedLobbyItem.weaponId,
        skinId: selectedLobbyItem.skinId ?? null,
        focusBack: false,
      });
    } else if (selectedLobbyItem.helmetSkinId) {
      onPreviewCharacter({
        kind: 'character',
        helmetSkinId: selectedLobbyItem.helmetSkinId,
        focusBack: turnBack,
      });
    } else if (selectedLobbyItem.backpackSkinId) {
      onPreviewCharacter({
        kind: 'character',
        backpackSkinId: selectedLobbyItem.backpackSkinId,
        focusBack: !turnBack,
      });
    } else if (selectedLobbyItem.character && selectedLobbyItem.outfit) {
      onPreviewCharacter({
        kind: 'character',
        character: selectedLobbyItem.character,
        outfit: selectedLobbyItem.outfit,
        outfitSkinId: selectedLobbyItem.outfitSkinId ?? null,
        focusBack: turnBack,
      });
    } else {
      onPreviewCharacter(null);
    }
  }, [inMatch, selectedLobbyItem, turnBack, onPreviewCharacter]);

  useEffect(() => {
    return () => {
      onPreviewCharacter?.(null);
    };
  }, [onPreviewCharacter]);

  // =========================================================================
  // 1. IN-GAME BACKPACK MODE (Matches Screenshot_...6da6c5a4.jpg)
  // =========================================================================
  if (inMatch) {
    const usedAmmoTypes = new Set<string>();
    if (inv.primary) usedAmmoTypes.add(WEAPONS[inv.primary.weaponId].ammoType);
    if (inv.secondary) usedAmmoTypes.add(WEAPONS[inv.secondary.weaponId].ammoType);
    if (inv.pistol) usedAmmoTypes.add(WEAPONS[inv.pistol.weaponId].ammoType);

    const renderWeaponCard = (slotKey: 'primary' | 'secondary', slot: WeaponSlotState | null, numLabel: string) => {
      const def = slot ? WEAPONS[slot.weaponId] : null;
      const isActive = inv.activeSlot === slotKey;
      const rColor = def ? RARITIES[def.rarity].color : '#64748b';
      const reserve = def ? inv.ammo[def.ammoType] : 0;

      return (
        <div
          className={`flex flex-col justify-between rounded border px-2.5 py-2 transition-colors ${
            isActive ? 'border-amber-400/90 bg-[#1c2128]/92' : 'border-white/15 bg-[#12161b]/88'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-mono-num text-[10px] font-bold text-amber-400 bg-black/50 px-1 rounded">{numLabel}</span>
              <span className="text-xs sm:text-sm font-bold text-white truncate" style={{ color: rColor }}>
                {def ? def.name : 'فارغ'}
              </span>
            </div>
            {slot && def && (
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono-num text-[11px] font-bold text-white" dir="ltr">
                  {slot.mag}<span className="text-slate-400">/{reserve}</span>
                </span>
                <span className="text-[10px] font-mono-num text-amber-300/90">{def.ammoType}</span>
                <button
                  onClick={() => onDropWeapon(slotKey)}
                  className="text-slate-400 hover:text-red-400 cursor-pointer"
                  title="إسقاط السلاح"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {slot && def ? (
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <button
                onClick={() => onSelectSlot(slotKey)}
                className="flex-1 flex items-center justify-center h-11 sm:h-14 rounded bg-black/35 px-2 cursor-pointer hover:bg-black/50"
              >
                <LootItemThumb
                  kind="weapon"
                  itemId={slot.weaponId}
                  equippedSkins={equippedSkins}
                  className="h-10 sm:h-12 w-full max-w-[170px]"
                />
              </button>

              {/* Scope attachment box */}
              <div className="flex flex-col items-center gap-1 shrink-0 w-20">
                <div className="h-9 w-12 rounded border border-white/25 bg-[#0b0e12] flex items-center justify-center p-1">
                  <LootItemThumb kind="scope" itemId={slot.scope === 'iron' ? 'red_dot' : slot.scope} className="h-full w-full" />
                </div>
                <select
                  value={slot.scope}
                  onChange={(e) => onAttachScope(slotKey, e.target.value as ScopeId)}
                  className="w-full rounded border border-slate-700 bg-[#0b0e12] px-1 py-0.5 text-[9px] text-white outline-none"
                >
                  {def.allowedScopes.map((sc) => {
                    const avail = sc === 'iron' || sc === slot.scope || inv.scopes[sc] > 0;
                    if (!avail) return null;
                    return (
                      <option key={sc} value={sc}>
                        {SCOPES[sc].name}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
          ) : (
            <div className="h-12 flex items-center justify-center text-[11px] text-slate-500">خانة سلاح فارغة</div>
          )}
        </div>
      );
    };

    const showAmmo = bagTab === 'all' || bagTab === 'ammo';
    const showScopes = bagTab === 'all' || bagTab === 'scopes';
    const showItems = bagTab === 'all' || bagTab === 'items';

    return (
      <div className="fixed inset-0 z-30 flex justify-end pointer-events-none select-none" data-ui="true" dir="ltr">
        {/* Tap left open world to close quickly */}
        <button
          onClick={onClose}
          className="pointer-events-auto flex-1 h-full bg-black/25 cursor-pointer"
          aria-label="إغلاق الحقيبة"
        />

        {/* Right-side translucent tactical backpack overlay (keeps left battle visible!) */}
        <div
          className="pointer-events-auto h-full flex bg-[#0c1015]/90 border-l border-white/15 shadow-2xl"
          style={{
            width: 'min(92vw, 720px)',
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
            paddingRight: 'env(safe-area-inset-right, 0px)',
          }}
        >
          {/* Left Column inside overlay: Equipped Armor / Helmet / Backpack Stack */}
          <div className="w-[62px] sm:w-[76px] shrink-0 flex flex-col items-center justify-center gap-2 border-r border-white/10 bg-[#090c10]/70 px-1.5 py-2">
            <div className="flex flex-col items-center rounded border border-white/20 bg-[#14191f] p-1 w-full">
              <LootItemThumb kind="helmet" level={inv.helmetLevel} itemId={`lv${inv.helmetLevel}`} helmetSkinId={equippedHelmetSkin} className="h-8 w-8 sm:h-10 sm:w-10" />
              <span className="font-mono-num text-[9px] font-bold text-slate-200 leading-none mt-0.5">
                {HELMET_LEVELS[inv.helmetLevel].maxDurability}
              </span>
            </div>
            <div className="flex flex-col items-center rounded border border-white/20 bg-[#14191f] p-1 w-full">
              <LootItemThumb kind="armor" level={inv.armorLevel} itemId={`lv${inv.armorLevel}`} className="h-8 w-8 sm:h-10 sm:w-10" />
              <span className="font-mono-num text-[9px] font-bold text-sky-300 leading-none mt-0.5">
                {Math.round(armor || ARMOR_LEVELS[inv.armorLevel].maxArmor)}
              </span>
            </div>
            <div className="flex flex-col items-center rounded border border-amber-400/40 bg-[#14191f] p-1 w-full">
              <LootItemThumb kind="backpack" level={inv.backpackLevel} itemId={`lv${inv.backpackLevel}`} backpackSkinId={equippedBackpackSkin} className="h-8 w-8 sm:h-10 sm:w-10" />
              <span className="font-mono-num text-[9px] font-bold text-amber-300 leading-none mt-0.5">
                Lv.{inv.backpackLevel}
              </span>
            </div>
          </div>

          {/* Center-Left: 2 Large Weapon Cards + Pistol Bar */}
          <div className="flex-1 min-w-0 flex flex-col gap-1.5 p-2 sm:p-2.5 overflow-y-auto wc-scroll border-r border-white/10">
            <div className="flex items-center justify-between text-[10px] text-slate-300 px-0.5">
              <span className="font-bold text-white">الأسلحة المجهزة</span>
              <span className="font-mono-num text-amber-300">
                {weight}/{cap} ({pct}%)
              </span>
            </div>
            {renderWeaponCard('primary', inv.primary, '1')}
            {renderWeaponCard('secondary', inv.secondary, '2')}

            {/* Compact Pistol Slot */}
            <div
              className={`flex items-center justify-between gap-2 rounded border px-2.5 py-1.5 ${
                inv.activeSlot === 'pistol' ? 'border-amber-400/80 bg-[#1c2128]/90' : 'border-white/15 bg-[#12161b]/85'
              }`}
            >
              <button
                onClick={() => inv.pistol && onSelectSlot('pistol')}
                className="flex items-center gap-2 min-w-0 cursor-pointer"
              >
                <span className="font-mono-num text-[10px] font-bold text-amber-400 bg-black/50 px-1 rounded">3</span>
                {inv.pistol ? (
                  <>
                    <LootItemThumb kind="weapon" itemId={inv.pistol.weaponId} equippedSkins={equippedSkins} className="h-6 w-12" />
                    <span className="text-xs font-bold text-slate-100 truncate">{WEAPONS[inv.pistol.weaponId].name}</span>
                  </>
                ) : (
                  <span className="text-xs text-slate-500">بدون مسدس</span>
                )}
              </button>
              {inv.pistol && (
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-[10px] text-slate-300">
                    {inv.pistol.mag}/{inv.ammo[WEAPONS[inv.pistol.weaponId].ammoType]}
                  </span>
                  <button
                    onClick={() => onDropWeapon('pistol')}
                    className="text-slate-400 hover:text-red-400 cursor-pointer"
                    title="إسقاط المسدس"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Center-Right: Scrollable Backpack Items List (matches screenshot!) */}
          <div className="w-[148px] sm:w-[196px] shrink-0 flex flex-col bg-[#0e1217]/85">
            <div className="flex items-center justify-between px-2 py-1.5 border-b border-white/15">
              <span className="text-[10px] font-bold text-white">حقيبة الظهر</span>
              <span className="font-mono-num text-[10px] font-bold text-amber-300">
                {weight}/{cap}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto wc-scroll p-1.5 flex flex-col gap-1">
              {/* Ammo entries */}
              {showAmmo && (Object.keys(inv.ammo) as Array<keyof InventoryState['ammo']>).map((ammoKey) => {
                const count = inv.ammo[ammoKey];
                if (count <= 0) return null;
                const unused = !usedAmmoTypes.has(ammoKey);
                return (
                  <div
                    key={ammoKey}
                    className="relative flex items-center gap-1.5 rounded border border-white/15 bg-[#e5e7eb]/12 px-1.5 py-1 hover:bg-white/15"
                  >
                    <div className="relative h-9 w-9 shrink-0 flex items-center justify-center rounded bg-[#d1d5db]/18 p-0.5">
                      <LootItemThumb kind="ammo" itemId={ammoKey} className="h-full w-full" />
                      {unused && (
                        <span className="absolute -top-1 -left-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-white" title="لا يوجد سلاح يستخدم هذه الذخيرة">
                          <Ban className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-bold text-white leading-tight truncate">{ammoKey} مم</div>
                      <div className="font-mono-num text-[11px] font-bold text-amber-300 leading-tight">{count}</div>
                    </div>
                    {onDropAmmo && (
                      <button
                        onClick={() => onDropAmmo(ammoKey)}
                        className="text-slate-400 hover:text-red-400 p-0.5 cursor-pointer"
                        title="إسقاط"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}

              {/* Heals entries */}
              {showItems && (['medkit', 'bandage'] as HealId[]).map((hid) => {
                const count = inv.heals[hid];
                if (count <= 0) return null;
                return (
                  <div
                    key={hid}
                    className="flex items-center gap-1.5 rounded border border-emerald-400/35 bg-[#121c18]/85 px-1.5 py-1"
                  >
                    <button
                      onClick={() => onUseHeal(hid)}
                      className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                      title="استخدام العلاج"
                    >
                      <div className="h-9 w-9 shrink-0 flex items-center justify-center rounded bg-black/40 p-0.5">
                        <LootItemThumb kind="heal" itemId={hid} className="h-full w-full" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-bold text-emerald-200 leading-tight truncate">{HEALS[hid].name}</div>
                        <div className="font-mono-num text-[11px] font-bold text-white leading-tight">{count}</div>
                      </div>
                    </button>
                    <button onClick={() => onDropHeal(hid)} className="text-slate-400 hover:text-red-400 p-0.5 cursor-pointer">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}

              {/* Grenades entries */}
              {showItems && (['frag', 'smoke', 'flash'] as GrenadeId[]).map((gid) => {
                const count = inv.grenades[gid];
                if (count <= 0) return null;
                return (
                  <div
                    key={gid}
                    className={`flex items-center gap-1.5 rounded border px-1.5 py-1 ${
                      inv.activeGrenade === gid ? 'border-amber-400/80 bg-amber-500/12' : 'border-white/15 bg-[#14191f]/85'
                    }`}
                  >
                    <button
                      onClick={() => onSelectGrenade(gid)}
                      className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="h-9 w-9 shrink-0 flex items-center justify-center rounded bg-black/40 p-0.5">
                        <LootItemThumb kind="grenade" itemId={gid} className="h-full w-full" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-bold text-white leading-tight truncate">{GRENADES[gid].name}</div>
                        <div className="font-mono-num text-[11px] font-bold text-amber-300 leading-tight">{count}</div>
                      </div>
                    </button>
                    <button onClick={() => onDropGrenade(gid)} className="text-slate-400 hover:text-red-400 p-0.5 cursor-pointer">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}

              {/* Scopes entries */}
              {showScopes && (['red_dot', 'holographic', 'x2', 'x4', 'sniper'] as ScopeId[]).map((sid) => {
                const count = inv.scopes[sid];
                if (count <= 0) return null;
                return (
                  <div
                    key={sid}
                    className="flex items-center gap-1.5 rounded border border-white/15 bg-[#14191f]/85 px-1.5 py-1"
                  >
                    <div className="h-9 w-9 shrink-0 flex items-center justify-center rounded bg-black/40 p-0.5">
                      <LootItemThumb kind="scope" itemId={sid} className="h-full w-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-bold truncate" style={{ color: RARITIES[SCOPES[sid].rarity].color }}>
                        {SCOPES[sid].name}
                      </div>
                      <div className="font-mono-num text-[11px] font-bold text-white leading-tight">{count}</div>
                    </div>
                    <button onClick={() => onDropScope(sid)} className="text-slate-400 hover:text-red-400 p-0.5 cursor-pointer">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Far-Right Vertical Icon Tab Rail (matches screenshot 6da6c5a4.jpg) */}
          <div className="w-[40px] sm:w-[44px] shrink-0 flex flex-col items-center border-l border-white/15 bg-[#080b0f]">
            <button
              onClick={onClose}
              className="flex h-11 w-full items-center justify-center border-b border-white/15 text-slate-200 hover:bg-red-500/20 hover:text-red-300 cursor-pointer"
              title="إغلاق"
            >
              <X className="h-5 w-5" />
            </button>
            {([
              { id: 'all', icon: Box, title: 'الكل' },
              { id: 'ammo', icon: Crosshair, title: 'الذخيرة' },
              { id: 'scopes', icon: Shield, title: 'المناظير' },
              { id: 'items', icon: HeartPulse, title: 'العلاج والقنابل' },
            ] as const).map((t) => {
              const Icon = t.icon;
              const active = bagTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setBagTab(t.id)}
                  title={t.title}
                  className={`flex h-12 w-full items-center justify-center border-b border-white/10 transition-colors cursor-pointer ${
                    active ? 'bg-white text-slate-950' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </button>
              );
            })}
            <div className="mt-auto flex h-12 w-full items-center justify-center text-slate-500" title="حذف العناصر من القائمة">
              <Trash2 className="h-4 w-4" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. LOBBY INVENTORY MODE (Matches PUBG Mobile 6b4fe82b, a6bc2ad3, 4e0aa6bd!)
  // =========================================================================
  const tabDefs: Array<{ id: LobbyTab; icon: typeof Shirt; title: string }> = [
    { id: 'outfits', icon: Shirt, title: 'أزياء' },
    { id: 'helmets', icon: HardHat, title: 'خوذ' },
    { id: 'weapons', icon: Crosshair, title: 'أسلحة' },
    { id: 'backpacks', icon: Backpack, title: 'حقائب' },
    { id: 'gear', icon: Shield, title: 'معدات' },
  ];

  const handleEquipSelected = (item: LobbyGridItem) => {
    if (item.weaponId && item.skinId && onEquipWeaponSkin) {
      onEquipWeaponSkin(item.weaponId, item.skinId);
    } else if (item.helmetSkinId && onEquipHelmetSkin) {
      onEquipHelmetSkin(item.helmetSkinId);
    } else if (item.backpackSkinId && onEquipBackpackSkin) {
      onEquipBackpackSkin(item.backpackSkinId);
    } else if (item.character && item.outfit && onEquipAppearance) {
      onEquipAppearance(item.character, item.outfit, item.outfitSkinId);
    }
  };

  const canRotateSoldier = lobbyTab !== 'weapons';

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col pointer-events-none select-none overflow-hidden"
      style={{
        background:
          'linear-gradient(90deg, rgba(10,14,20,0.28) 0%, rgba(12,16,22,0.06) 44%, rgba(8,11,16,0.72) 100%)',
      }}
      data-ui="true"
      dir="ltr"
    >
      {/* Top Bar: Currencies + Close X (matches PUBG Inventory header!) */}
      <div
        className="pointer-events-auto flex items-center justify-end gap-2 sm:gap-3 px-3 sm:px-5 h-10 sm:h-11 bg-[#0d1117]/75 border-b border-white/10 shrink-0"
        style={{
          paddingTop: 'max(0px, env(safe-area-inset-top, 0px))',
          paddingLeft: 'max(10px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(10px, env(safe-area-inset-right, 0px))',
        }}
      >
        {canRotateSoldier && (
          <button
            onClick={() => setTurnBack((b) => !b)}
            className="mr-auto flex items-center gap-1 border border-white/20 bg-[#141a22] px-2.5 py-1 text-[10px] font-bold text-slate-200 hover:border-amber-400 cursor-pointer"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">تدوير</span>
          </button>
        )}
        {!canRotateSoldier && (
          <div className="mr-auto text-xs sm:text-sm font-extrabold text-white pl-1" dir="rtl">
            {WEAPONS[activeWeaponTab].name} — المخزون
          </div>
        )}

        <div className="flex items-center gap-1.5 bg-[#0a0d12]/90 border border-white/15 px-2.5 py-0.5 font-mono-num text-xs font-bold text-white">
          <CoinBadgeIcon className="h-3.5 w-3.5" />
          <span>{coins.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-1.5 bg-[#0a0d12]/90 border border-amber-400/40 px-2.5 py-0.5 font-mono-num text-xs font-bold text-amber-300">
          <UcBadgeIcon className="h-3.5 w-5" />
          <span>{uc.toLocaleString()}</span>
        </div>
        <button
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center bg-[#141a22] border border-white/20 text-white hover:border-red-400 hover:text-red-300 cursor-pointer"
          aria-label="إغلاق"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Main Content Area: Open Left 3D Soldier | Grid Drawer | Weapon Selector Rail (weapons tab) | Far-Right Icon Rail */}
      <div className="flex-1 min-h-0 flex justify-end overflow-hidden">
        {/* Open Left Stage showing live 3D soldier */}
        <div className="hidden sm:flex flex-1 min-w-[120px] pointer-events-none" />

        {/* Right Grid Panel */}
        <div
          className="pointer-events-auto h-full flex flex-col bg-[#14181e]/92 border-l border-white/15"
          style={{
            width: lobbyTab === 'weapons'
              ? 'min(calc(100vw - 116px), 310px)'
              : 'min(calc(100vw - 48px), 340px)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          {/* Header Label Bar (matches "مظهر" / "أزياء" tab bar in screenshots) */}
          <div className="flex items-center justify-between px-2.5 h-9 border-b border-white/15 bg-[#1b2028] shrink-0" dir="rtl">
            <div className="text-xs font-extrabold text-white border-b-2 border-[#2563eb] h-full flex items-center px-2">
              {tabDefs.find((t) => t.id === lobbyTab)?.title}
            </div>
            <span className="font-mono-num text-[10px] text-slate-400">{filteredLobbyItems.length}</span>
          </div>

          {/* Search + Quality Filter Row */}
          <div className="flex items-center gap-1.5 p-2 border-b border-white/10 bg-[#11151b] shrink-0">
            <div className="flex-1 flex items-center gap-1.5 border border-white/15 bg-[#0a0d12] px-2 py-1">
              <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث"
                className="w-full bg-transparent text-xs text-white placeholder-slate-500 outline-none text-right"
                dir="rtl"
              />
            </div>
            <select
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value as 'all' | Rarity)}
              className="border border-white/15 bg-[#0a0d12] px-2 py-1 text-[10.5px] font-bold text-slate-200 outline-none"
            >
              <option value="all">حسب الجودة</option>
              <option value="legendary">أسطوري</option>
              <option value="epic">ملحمي</option>
              <option value="rare">نادر</option>
              <option value="uncommon">غير شائع</option>
              <option value="common">شائع</option>
            </select>
          </div>

          {/* Cards Grid (Weapons = wide sleek cards like 6b4fe82b/a6bc2ad3; Others = 3-col squares like 4e0aa6bd!) */}
          <div
            className={`flex-1 min-h-0 overflow-y-auto wc-scroll p-2 content-start ${
              lobbyTab === 'weapons' ? 'flex flex-col gap-2' : 'grid grid-cols-3 gap-2'
            }`}
          >
            {filteredLobbyItems.length === 0 ? (
              <div className="col-span-3 py-10 text-center text-xs text-slate-400">
                لا توجد عناصر مطابقة للبحث
              </div>
            ) : (
              filteredLobbyItems.map((item) => {
                const r = RARITIES[item.rarity];
                const isSel = selectedLobbyItem?.id === item.id;
                const eq = isItemEquipped(item);

                if (lobbyTab === 'weapons') {
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setSelectedLobbyId(item.id);
                        if (item.weaponId && item.skinId && onEquipWeaponSkin) {
                          onEquipWeaponSkin(item.weaponId, item.skinId);
                        }
                      }}
                      className={`relative h-[86px] sm:h-[98px] w-full flex items-center justify-center overflow-hidden border-2 transition-all cursor-pointer shrink-0 ${
                        isSel || eq
                          ? 'border-[#f5b93a]'
                          : 'border-white/20 hover:border-white/55'
                      }`}
                      style={{ background: RARITY_BG[item.rarity] }}
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.nameAr}
                          referrerPolicy="no-referrer"
                          className={`h-[82%] w-[86%] ${item.isCutout ? 'object-contain' : 'object-cover'}`}
                        />
                      ) : item.kind && item.itemId ? (
                        <LootItemThumb kind={item.kind} itemId={item.itemId} equippedSkins={equippedSkins} className="h-[72%] w-[78%]" />
                      ) : null}

                      {/* Orange top-left equipped checkmark (exact match to PUBG screenshots!) */}
                      {eq && (
                        <span className="absolute top-0 left-0 flex h-5 w-5 items-center justify-center bg-[#f5b93a] text-[#141004]">
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </span>
                      )}

                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-2 py-1 flex items-end justify-between gap-2">
                        <span className="text-[10.5px] font-bold text-white truncate">{item.nameAr}</span>
                        <span className="font-mono-num text-[10px] font-extrabold text-white/90 shrink-0">{item.qty}</span>
                      </div>
                    </button>
                  );
                }

                // 3-Column Square Grid for Outfits, Helmets, Backpacks, Gear
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setSelectedLobbyId(item.id);
                      if (item.helmetSkinId && onEquipHelmetSkin) {
                        onEquipHelmetSkin(item.helmetSkinId);
                      } else if (item.backpackSkinId && onEquipBackpackSkin) {
                        onEquipBackpackSkin(item.backpackSkinId);
                      } else if (item.character && item.outfit && onEquipAppearance) {
                        onEquipAppearance(item.character, item.outfit, item.outfitSkinId);
                      }
                    }}
                    className={`relative aspect-square overflow-hidden border-2 flex items-center justify-center transition-all cursor-pointer ${
                      isSel || eq
                        ? 'border-[#f5b93a]'
                        : 'border-white/20 hover:border-white/60'
                    }`}
                    style={{ background: RARITY_BG[item.rarity] }}
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.nameAr}
                        referrerPolicy="no-referrer"
                        className={`h-full w-full ${item.isCutout ? 'object-contain p-1.5' : 'object-cover'}`}
                      />
                    ) : item.kind && item.itemId ? (
                      <LootItemThumb kind={item.kind} itemId={item.itemId} equippedSkins={equippedSkins} className="h-[78%] w-[78%]" />
                    ) : null}

                    {eq && (
                      <span className="absolute top-0 left-0 flex h-4.5 w-4.5 items-center justify-center bg-[#f5b93a] text-[#141004]">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    )}

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-1 pt-2 pb-0.5 flex items-end justify-between">
                      <span className="text-[8.5px] font-bold text-slate-100 truncate" style={{ color: r.color === '#e5e7eb' ? '#fff' : '#f8fafc' }}>
                        {item.nameAr}
                      </span>
                      <span className="font-mono-num text-[9.5px] font-extrabold text-white/90 shrink-0">{item.qty}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Selected Item Compact Action Footer */}
          {selectedLobbyItem && (
            <div className="border-t border-white/15 bg-[#10141a] px-2.5 py-2 flex items-center justify-between gap-2 shrink-0" dir="rtl">
              <div className="min-w-0">
                <div className="text-[11px] font-extrabold text-white truncate">{selectedLobbyItem.nameAr}</div>
                <div className="text-[9.5px] font-bold" style={{ color: RARITIES[selectedLobbyItem.rarity].color }}>
                  {RARITIES[selectedLobbyItem.rarity].labelAr}
                </div>
              </div>
              {(selectedLobbyItem.weaponId && selectedLobbyItem.skinId) ||
              selectedLobbyItem.helmetSkinId ||
              selectedLobbyItem.backpackSkinId ||
              (selectedLobbyItem.character && selectedLobbyItem.outfit) ? (
                isItemEquipped(selectedLobbyItem) ? (
                  <span className="shrink-0 bg-[#f5b93a]/20 border border-[#f5b93a]/70 px-3 py-1 text-[10px] font-extrabold text-[#f5b93a]">
                    مجهّز
                  </span>
                ) : (
                  <button
                    onClick={() => handleEquipSelected(selectedLobbyItem)}
                    className="shrink-0 bg-gradient-to-b from-[#fae04f] to-[#d99313] px-3.5 py-1 text-[10px] font-extrabold text-[#1a1102] hover:brightness-110 cursor-pointer"
                  >
                    تجهيز
                  </button>
                )
              ) : null}
            </div>
          )}
        </div>

        {/* SECONDARY WEAPON SELECTOR RAIL (shown on Weapons tab — matches 6b4fe82b & a6bc2ad3!) */}
        {lobbyTab === 'weapons' && (
          <div className="pointer-events-auto w-[68px] sm:w-[78px] shrink-0 flex flex-col overflow-y-auto wc-scroll bg-[#10141a]/92 border-l border-white/15">
            {WEAPON_RAIL_ORDER.map((wId) => {
              const active = activeWeaponTab === wId;
              const count = weaponCounts[wId] ?? 0;
              if (count === 0) return null;
              const thumb = weaponThumbMap[wId];
              return (
                <button
                  key={wId}
                  onClick={() => {
                    setActiveWeaponTab(wId);
                    setSelectedLobbyId(null);
                  }}
                  className={`relative flex flex-col items-center justify-center gap-0.5 px-1 py-2 border-b border-white/10 transition-colors cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#2a2f36] border-2 border-[#f5b93a]'
                      : 'hover:bg-white/5 border-2 border-transparent'
                  }`}
                >
                  {active && (
                    <span className="absolute top-0 left-0 flex h-3.5 w-3.5 items-center justify-center bg-[#f5b93a] text-[#141004]">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                  <div className="h-8 w-full flex items-center justify-center">
                    {thumb ? (
                      <img src={thumb} alt={WEAPONS[wId].name} referrerPolicy="no-referrer" className="h-full w-full object-contain" />
                    ) : (
                      <LootItemThumb kind="weapon" itemId={wId} equippedSkins={equippedSkins} className="h-7 w-full" />
                    )}
                  </div>
                  <div className="flex items-center justify-between w-full px-0.5">
                    <span className="text-[8.5px] font-bold text-slate-200 truncate">{WEAPONS[wId].name}</span>
                    <span className="font-mono-num text-[8.5px] text-amber-300 font-bold">{count}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* FAR-RIGHT PRIMARY CATEGORY RAIL (matches PUBG Mobile right icon strip!) */}
        <div
          className="pointer-events-auto w-[46px] sm:w-[52px] shrink-0 flex flex-col items-center bg-[#181c22]/96 border-l border-white/15"
          style={{ paddingRight: 'env(safe-area-inset-right, 0px)' }}
        >
          {tabDefs.map((t) => {
            const Icon = t.icon;
            const active = lobbyTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setLobbyTab(t.id);
                  setSelectedLobbyId(null);
                  setTurnBack(false);
                }}
                title={t.title}
                className={`relative flex flex-col h-13 sm:h-14 w-full items-center justify-center gap-0.5 border-b border-white/10 transition-colors cursor-pointer ${
                  active ? 'bg-[#d4d6d9] text-[#111317]' : 'text-slate-400 hover:bg-white/10 hover:text-white'
                }`}
              >
                {active && <span className="absolute right-0 top-0 bottom-0 w-[4px] bg-[#2563eb]" />}
                <Icon className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                <span className="text-[8px] font-extrabold leading-none">{t.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
