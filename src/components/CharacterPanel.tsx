import { useState } from 'react';
import { Check, Lock, Sparkles, X } from 'lucide-react';
import {
  CHARACTERS,
  RARITIES,
  type CharacterId,
  type OutfitColors,
  type WeaponId,
} from '../shared/gameData.ts';
import {
  CHARACTER_OUTFITS,
  DEFAULT_CHARACTER_OUTFITS,
  getCharacterAvatar,
} from '../shared/characterSkins.ts';
import { WEAPON_SKINS } from '../shared/weaponSkins.ts';

interface CharacterPanelProps {
  character: CharacterId;
  outfit: OutfitColors;
  equippedOutfitSkin?: string;
  ownedItems?: string[];
  equippedSkins?: Partial<Record<WeaponId, string>>;
  onChangeCharacter: (id: CharacterId) => void;
  onChangeOutfit: (outfit: OutfitColors) => void;
  onEquipOutfitSkin?: (outfitSkinId: string, character: CharacterId, colors: OutfitColors) => void;
  onEquipWeaponSkin?: (weaponId: WeaponId, skinId: string) => void;
  onPreviewWeapon?: (weaponId: WeaponId, skinId: string) => void;
  onClose: () => void;
}

const CHARACTER_IDS: CharacterId[] = ['Tariq', 'Rashed', 'Karim'];

/**
 * Futuristic "DRESSING ROOM" matching reference d1U8rxRoS3BU6DoGzUBJuDqlDC1JGxJg_8e89f130.jpg:
 * - 3 illuminated white vertical capsule bays side-by-side displaying Tariq, Rashed, Karim
 * - Outfit selector drawer (base + Batch 1 & Batch 2 outfits, owned & locked tags)
 * - Optional Weapon Skins drawer toggle
 */
export function CharacterPanel({
  character,
  outfit,
  equippedOutfitSkin,
  ownedItems = [],
  equippedSkins = {},
  onChangeCharacter,
  onChangeOutfit,
  onEquipOutfitSkin,
  onEquipWeaponSkin,
  onPreviewWeapon,
  onClose,
}: CharacterPanelProps) {
  const [drawerTab, setDrawerTab] = useState<'outfits' | 'weapons' | 'colors'>('outfits');

  const activeOutfitId = equippedOutfitSkin || DEFAULT_CHARACTER_OUTFITS[character];

  const handleSelectBay = (id: CharacterId) => {
    const defId = DEFAULT_CHARACTER_OUTFITS[id];
    const defSkin = CHARACTER_OUTFITS.find((o) => o.id === defId);
    onChangeCharacter(id);
    if (defSkin) {
      onEquipOutfitSkin?.(defSkin.id, id, { ...defSkin.colors });
    } else {
      onChangeOutfit({ ...CHARACTERS[id].presets[0].colors });
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col justify-between overflow-hidden select-none text-white"
      style={{
        backgroundImage:
          'linear-gradient(180deg, rgba(8,12,20,0.68) 0%, rgba(10,14,24,0.52) 48%, rgba(7,10,18,0.82) 100%), url(/assets/aistudio/image_356bd9e7_f6f1f1df.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
      data-ui="true"
      dir="ltr"
    >
      {/* Top Bar */}
      <div
        className="flex items-center justify-between px-3 sm:px-6 h-11 sm:h-12 bg-[#0d1118]/85 border-b border-white/15 shrink-0"
        style={{
          paddingTop: 'max(0px, env(safe-area-inset-top, 0px))',
          paddingLeft: 'max(12px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(12px, env(safe-area-inset-right, 0px))',
        }}
      >
        <div className="flex items-center gap-2.5" dir="rtl">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm sm:text-base font-black tracking-wide text-white">
            غرفة تبديل الملابس · DRESSING ROOM
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          aria-label="إغلاق"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Main Split: 3 White Capsule Bays | Right Outfit/Weapon Drawer */}
      <div
        className="flex-1 min-h-0 flex flex-col sm:flex-row gap-3 p-3 sm:p-5 overflow-hidden"
        style={{
          paddingLeft: 'max(12px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(12px, env(safe-area-inset-right, 0px))',
          paddingBottom: 'max(10px, env(safe-area-inset-bottom, 0px))',
        }}
      >
        {/* 3 Futuristic White Illuminated Capsule Bays */}
        <div className="flex-1 min-w-0 grid grid-cols-3 gap-2.5 sm:gap-4 items-stretch min-h-[180px] sm:min-h-0">
          {CHARACTER_IDS.map((id) => {
            const c = CHARACTERS[id];
            const active = id === character;
            const currentSkinForBay =
              active && activeOutfitId
                ? CHARACTER_OUTFITS.find((o) => o.id === activeOutfitId)?.image
                : undefined;
            const bayImg = currentSkinForBay || getCharacterAvatar(id);

            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectBay(id)}
                className={`group relative flex flex-col items-center justify-between p-2 sm:p-3 overflow-hidden border-2 transition cursor-pointer ${
                  active
                    ? 'border-amber-400 shadow-[0_0_32px_rgba(251,191,36,0.38)]'
                    : 'border-white/30 hover:border-sky-300/80 opacity-85 hover:opacity-100'
                }`}
                style={{
                  background: active
                    ? 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 38%, #cbd5e1 78%, #94a3b8 100%)'
                    : 'linear-gradient(180deg, #cbd5e1 0%, #94a3b8 42%, #64748b 82%, #334155 100%)',
                }}
              >
                {/* Vertical Side Light Tubes */}
                <span
                  className={`pointer-events-none absolute inset-y-4 left-1.5 w-[3px] rounded-full ${
                    active ? 'bg-amber-300 shadow-[0_0_10px_#fbbf24]' : 'bg-white/60'
                  }`}
                />
                <span
                  className={`pointer-events-none absolute inset-y-4 right-1.5 w-[3px] rounded-full ${
                    active ? 'bg-amber-300 shadow-[0_0_10px_#fbbf24]' : 'bg-white/60'
                  }`}
                />

                {/* Top Bay Status */}
                <div className="relative z-10 w-full flex items-center justify-between px-1">
                  <span
                    className={`text-[9px] sm:text-[10px] font-black px-1.5 py-0.5 uppercase ${
                      active ? 'bg-amber-400 text-[#1a1202]' : 'bg-slate-900/75 text-white'
                    }`}
                  >
                    {active ? 'مجهّز' : id}
                  </span>
                  {active && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-slate-950 shadow">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>

                {/* Cutout Character Full-Body Render */}
                <div className="relative z-10 flex-1 min-h-0 w-full flex items-end justify-center py-1">
                  <img
                    src={bayImg}
                    alt={c.nameAr}
                    referrerPolicy="no-referrer"
                    className={`max-h-full max-w-full object-contain object-bottom drop-shadow-[0_14px_18px_rgba(0,0,0,0.45)] transition-transform duration-200 ${
                      active ? 'scale-[1.04]' : 'group-hover:scale-[1.03]'
                    }`}
                  />
                </div>

                {/* Glowing Capsule Floor Pedestal */}
                <div className="relative z-10 w-full pt-1.5 border-t border-slate-700/40 text-center" dir="rtl">
                  <div className="text-xs sm:text-sm font-black text-[#0f172a] leading-tight">{c.nameAr}</div>
                  <div className="text-[9px] sm:text-[10px] font-bold text-[#334155] truncate">{c.roleAr}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Selector Drawer: Outfits / Weapon Skins / Colors */}
        <div className="w-full sm:w-[290px] lg:w-[340px] shrink-0 bg-[#10151f]/92 border border-white/15 flex flex-col overflow-hidden max-h-[45vh] sm:max-h-none">
          {/* Tabs */}
          <div className="grid grid-cols-3 border-b border-white/15 text-[11px] font-extrabold shrink-0" dir="rtl">
            <button
              type="button"
              onClick={() => setDrawerTab('outfits')}
              className={`py-2.5 cursor-pointer transition-colors ${
                drawerTab === 'outfits'
                  ? 'bg-amber-400 text-[#1a1202]'
                  : 'bg-transparent text-slate-300 hover:text-white'
              }`}
            >
              البدلات ({CHARACTER_OUTFITS.length})
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('weapons')}
              className={`py-2.5 cursor-pointer transition-colors ${
                drawerTab === 'weapons'
                  ? 'bg-amber-400 text-[#1a1202]'
                  : 'bg-transparent text-slate-300 hover:text-white'
              }`}
            >
              الأسلحة
            </button>
            <button
              type="button"
              onClick={() => setDrawerTab('colors')}
              className={`py-2.5 cursor-pointer transition-colors ${
                drawerTab === 'colors'
                  ? 'bg-amber-400 text-[#1a1202]'
                  : 'bg-transparent text-slate-300 hover:text-white'
              }`}
            >
              الألوان
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto wc-scroll p-2.5">
            {drawerTab === 'outfits' && (
              <div className="grid grid-cols-2 gap-2" dir="rtl">
                {CHARACTER_OUTFITS.map((o) => {
                  const unlocked = Boolean(o.isDefault) || ownedItems.includes(o.id);
                  const isEquipped = activeOutfitId === o.id;
                  const r = RARITIES[o.rarity];
                  const lockLabel =
                    o.id === 'outfit_akito_tactical'
                      ? 'PASS LV.50'
                      : o.shopExcluded
                        ? 'فعالية'
                        : 'المتجر/صناديق';
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => {
                        if (!unlocked) return;
                        onChangeCharacter(o.character);
                        onEquipOutfitSkin?.(o.id, o.character, { ...o.colors });
                      }}
                      className={`relative flex flex-col p-1.5 border text-right transition ${
                        isEquipped
                          ? 'border-amber-400 bg-amber-500/18 cursor-pointer'
                          : unlocked
                            ? 'border-white/15 bg-[#0a0e15] hover:border-amber-400/70 cursor-pointer'
                            : 'border-white/10 bg-[#0a0e15]/60 opacity-68 cursor-not-allowed'
                      }`}
                    >
                      <div
                        className="relative h-20 w-full flex items-center justify-center bg-gradient-to-b from-[#1e2636] to-[#0d1118] border p-1"
                        style={{ borderColor: isEquipped ? '#fbbf24' : `${r.color}66` }}
                      >
                        <img
                          src={o.image}
                          alt={o.nameAr}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain"
                        />
                        {isEquipped && (
                          <span className="absolute top-1 left-1 flex h-4 w-4 items-center justify-center bg-amber-400 text-[#1a1202]">
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        )}
                        {!unlocked && (
                          <span className="absolute top-1 left-1 flex h-4 w-4 items-center justify-center bg-black/85 text-slate-300 border border-white/20">
                            <Lock className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-[10px] font-extrabold text-white truncate">{o.nameAr}</div>
                      <div className="flex items-center justify-between text-[9px] font-bold">
                        <span style={{ color: r.color }}>{unlocked ? r.labelAr : lockLabel}</span>
                        {isEquipped && <span className="text-amber-300">مجهّز</span>}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {drawerTab === 'weapons' && (
              <div className="grid grid-cols-2 gap-2" dir="rtl">
                {WEAPON_SKINS.map((skin) => {
                  const unlocked = Boolean(skin.isDefault) || ownedItems.includes(skin.id);
                  const activeId =
                    equippedSkins[skin.weaponId] ?? (skin.weaponId === 'glock17' ? '' : `${skin.weaponId}_default`);
                  const isEquipped = activeId === skin.id;
                  const r = RARITIES[skin.rarity];
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      onClick={() => {
                        if (unlocked) onEquipWeaponSkin?.(skin.weaponId, skin.id);
                        onPreviewWeapon?.(skin.weaponId, skin.id);
                      }}
                      className={`relative flex flex-col p-1.5 border text-right transition cursor-pointer ${
                        isEquipped
                          ? 'border-amber-400 bg-amber-500/18'
                          : unlocked
                            ? 'border-white/15 bg-[#0a0e15] hover:border-amber-400/70'
                            : 'border-white/10 bg-[#0a0e15]/60 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div
                        className="relative h-14 w-full flex items-center justify-center bg-gradient-to-b from-[#1a222d] to-[#0f141b] border p-1"
                        style={{ borderColor: isEquipped ? '#fbbf24' : `${r.color}55` }}
                      >
                        <img
                          src={skin.image}
                          alt={skin.nameAr}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain"
                        />
                        {isEquipped && (
                          <span className="absolute top-1 left-1 flex h-4 w-4 items-center justify-center bg-amber-400 text-[#1a1202]">
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        )}
                        {!unlocked && (
                          <span className="absolute top-1 left-1 flex h-4 w-4 items-center justify-center bg-black/85 text-slate-300 border border-white/20">
                            <Lock className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-[9px] font-extrabold text-white truncate">{skin.name}</div>
                      <div className="text-[8px] font-bold" style={{ color: r.color }}>
                        {unlocked ? (isEquipped ? 'مجهّز' : r.labelAr) : 'المتجر/صناديق'}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {drawerTab === 'colors' && (
              <div className="flex flex-col gap-2.5" dir="rtl">
                {([
                  { key: 'primary', label: 'لون السترة / الملابس الأساسية' },
                  { key: 'secondary', label: 'لون البنطال والتجهيز الثانوي' },
                  { key: 'accent', label: 'لون اللمسات والكتف / القناع' },
                ] as const).map((field) => (
                  <label
                    key={field.key}
                    className="flex items-center justify-between border border-white/15 bg-[#0a0e15] px-3 py-2.5 text-xs text-slate-200"
                  >
                    <span>{field.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-[11px] text-slate-400" dir="ltr">
                        {outfit[field.key]}
                      </span>
                      <input
                        type="color"
                        value={outfit[field.key]}
                        onChange={(e) => onChangeOutfit({ ...outfit, [field.key]: e.target.value })}
                        className="h-7 w-9 cursor-pointer border-0 bg-transparent"
                      />
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="m-2.5 py-2.5 bg-gradient-to-b from-[#fae04f] via-[#f0bc25] to-[#d08a12] text-xs sm:text-sm font-black text-[#1a1202] hover:brightness-105 cursor-pointer shrink-0"
          >
            حفظ والعودة
          </button>
        </div>
      </div>
    </div>
  );
}
