import { Check, Crosshair, X } from 'lucide-react';
import { SCOPES, WEAPONS, type ScopeId, type WeaponId } from '../shared/gameData.ts';
import {
  AVAILABLE_PRIMARY_WEAPONS,
  AVAILABLE_SIDEARM_WEAPONS,
  type LoadoutPreset,
} from '../shared/cratesAndPass.ts';
import { getWeaponSkin } from '../shared/weaponSkins.ts';

interface LoadoutPanelProps {
  presets: LoadoutPreset[];
  activePresetId: number;
  equippedSkins: Partial<Record<WeaponId, string>>;
  onSelectPreset: (presetId: number) => void;
  onUpdatePreset: (preset: LoadoutPreset) => void;
  onPreviewWeapon?: (weaponId: WeaponId, skinId?: string) => void;
  onClose: () => void;
}

const MUZZLE_OPTIONS: Array<{ id: LoadoutPreset['muzzle']; labelAr: string }> = [
  { id: 'none', labelAr: 'قياسي' },
  { id: 'suppressor', labelAr: 'كاتم' },
  { id: 'compensator', labelAr: 'معادل' },
  { id: 'flash_hider', labelAr: 'مانع وميض' },
];

const GRIP_OPTIONS: Array<{ id: LoadoutPreset['grip']; labelAr: string }> = [
  { id: 'none', labelAr: 'بدون' },
  { id: 'vertical', labelAr: 'رأسي' },
  { id: 'angled', labelAr: 'مائل' },
];

const MAG_OPTIONS: Array<{ id: LoadoutPreset['mag']; labelAr: string }> = [
  { id: 'standard', labelAr: 'قياسي' },
  { id: 'extended', labelAr: 'موسّع' },
  { id: 'quickdraw', labelAr: 'سريع' },
];

const SCOPE_OPTIONS: ScopeId[] = ['iron', 'red_dot', 'holographic', 'x2', 'x4', 'sniper'];

/**
 * Available Weapons Loadout Picker matching reference _______12__9162ec40.jpeg:
 * - Left translucent weapon cards (Primary + Sidearm) with attachment toggles
 * - Right open live 3D operator holding selected weapon
 * - Bottom preset tabs 1..5
 */
export function LoadoutPanel({
  presets,
  activePresetId,
  equippedSkins,
  onSelectPreset,
  onUpdatePreset,
  onPreviewWeapon,
  onClose,
}: LoadoutPanelProps) {
  const activePreset = presets.find((p) => p.id === activePresetId) ?? presets[0];

  const primaryDef = WEAPONS[activePreset.primaryWeapon];
  const sidearmDef = WEAPONS[activePreset.secondaryWeapon];
  const primarySkin = getWeaponSkin(activePreset.primaryWeapon, equippedSkins[activePreset.primaryWeapon]);
  const sidearmSkin = getWeaponSkin(activePreset.secondaryWeapon, equippedSkins[activePreset.secondaryWeapon]);

  const setPrimaryWeapon = (w: WeaponId) => {
    const allowedScopes = WEAPONS[w].allowedScopes;
    const nextScope = allowedScopes.includes(activePreset.primaryScope)
      ? activePreset.primaryScope
      : allowedScopes[0];
    onUpdatePreset({ ...activePreset, primaryWeapon: w, primaryScope: nextScope });
    onPreviewWeapon?.(w, equippedSkins[w]);
  };

  const setSecondaryWeapon = (w: WeaponId) => {
    onUpdatePreset({ ...activePreset, secondaryWeapon: w, secondaryScope: 'iron' });
    onPreviewWeapon?.(w, equippedSkins[w]);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden select-none pointer-events-none"
      data-ui="true"
      dir="ltr"
    >
      {/* Left gradient tint keeping the right 3D operator completely open */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'linear-gradient(90deg, rgba(10,13,18,0.92) 0%, rgba(10,13,18,0.72) 44%, rgba(10,13,18,0.14) 72%, rgba(10,13,18,0.22) 100%)',
        }}
      />

      {/* Top Header */}
      <div
        className="pointer-events-auto flex items-center justify-between px-3 sm:px-5 h-11 sm:h-12 bg-[#14181f]/85 border-b border-white/15 shrink-0"
        style={{
          paddingTop: 'max(0px, env(safe-area-inset-top, 0px))',
          paddingLeft: 'max(12px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(12px, env(safe-area-inset-right, 0px))',
        }}
      >
        <div className="flex items-center gap-2.5" dir="rtl">
          <Crosshair className="h-4.5 w-4.5 text-amber-400" />
          <span className="text-sm sm:text-base font-extrabold text-white tracking-wide">
            العتاد والأسلحة · LOADOUT
          </span>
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

      {/* Main Split: Left Weapon Cards | Right Open 3D Operator */}
      <div
        className="flex-1 min-h-0 flex items-stretch justify-between gap-4 px-3 sm:px-5 py-2.5 overflow-hidden"
        style={{
          paddingLeft: 'max(12px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(12px, env(safe-area-inset-right, 0px))',
        }}
      >
        <div className="pointer-events-auto w-full sm:w-[390px] md:w-[440px] flex flex-col gap-2.5 overflow-y-auto wc-scroll pr-1">
          {/* Primary Weapon Card */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/25 p-2.5 sm:p-3">
            <div className="flex items-center justify-between mb-1.5" dir="rtl">
              <div>
                <div className="text-[10px] font-bold text-amber-300">السلاح الأساسي</div>
                <div className="text-sm font-black text-white">{primaryDef.name} · {primaryDef.nameAr}</div>
              </div>
              <div className="text-[10px] font-mono-num text-slate-200 text-left" dir="ltr">
                DMG {primaryDef.damage} · RNG {primaryDef.range}
              </div>
            </div>

            {primarySkin && (
              <div className="h-16 sm:h-20 bg-black/35 border border-white/15 flex items-center justify-center p-1.5 mb-2">
                <img
                  src={primarySkin.image}
                  alt={primaryDef.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </div>
            )}

            {/* Primary Weapon Picker */}
            <div className="grid grid-cols-5 gap-1 mb-2">
              {AVAILABLE_PRIMARY_WEAPONS.map((wId) => {
                const active = activePreset.primaryWeapon === wId;
                const s = getWeaponSkin(wId, equippedSkins[wId]);
                return (
                  <button
                    key={wId}
                    type="button"
                    onClick={() => setPrimaryWeapon(wId)}
                    className={`flex flex-col items-center p-1 border transition cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-500/22'
                        : 'border-white/15 bg-black/45 hover:border-white/40'
                    }`}
                  >
                    {s && (
                      <img
                        src={s.image}
                        alt={wId}
                        referrerPolicy="no-referrer"
                        className="h-7 w-full object-contain"
                      />
                    )}
                    <span className="text-[8px] sm:text-[9px] font-bold text-white uppercase mt-0.5">
                      {WEAPONS[wId].name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Scope Selector */}
            <div className="text-[9px] font-bold text-slate-300 mb-1" dir="rtl">المنظار (Optic)</div>
            <div className="grid grid-cols-6 gap-1 mb-2">
              {SCOPE_OPTIONS.filter((s) => primaryDef.allowedScopes.includes(s)).map((scopeId) => {
                const active = activePreset.primaryScope === scopeId;
                return (
                  <button
                    key={scopeId}
                    type="button"
                    onClick={() => onUpdatePreset({ ...activePreset, primaryScope: scopeId })}
                    className={`py-1 px-0.5 text-[9px] font-bold border transition cursor-pointer truncate ${
                      active
                        ? 'border-amber-400 bg-amber-400 text-[#1a1202]'
                        : 'border-white/15 bg-black/45 text-slate-200 hover:border-white/40'
                    }`}
                  >
                    {SCOPES[scopeId].name}
                  </button>
                );
              })}
            </div>

            {/* Attachments: Muzzle / Grip / Mag */}
            <div className="grid grid-cols-3 gap-1.5" dir="rtl">
              <div>
                <div className="text-[8px] text-slate-300 mb-0.5">الفوهة</div>
                <select
                  value={activePreset.muzzle}
                  onChange={(e) =>
                    onUpdatePreset({ ...activePreset, muzzle: e.target.value as LoadoutPreset['muzzle'] })
                  }
                  className="w-full bg-[#11151d] border border-white/25 px-1.5 py-1 text-[10px] font-bold text-white outline-none focus:border-amber-400"
                >
                  {MUZZLE_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>{o.labelAr}</option>
                  ))}
                </select>
              </div>
              <div>
                <div className="text-[8px] text-slate-300 mb-0.5">المقبض</div>
                <select
                  value={activePreset.grip}
                  onChange={(e) =>
                    onUpdatePreset({ ...activePreset, grip: e.target.value as LoadoutPreset['grip'] })
                  }
                  className="w-full bg-[#11151d] border border-white/25 px-1.5 py-1 text-[10px] font-bold text-white outline-none focus:border-amber-400"
                >
                  {GRIP_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>{o.labelAr}</option>
                  ))}
                </select>
              </div>
              <div>
                <div className="text-[8px] text-slate-300 mb-0.5">المخزن</div>
                <select
                  value={activePreset.mag}
                  onChange={(e) =>
                    onUpdatePreset({ ...activePreset, mag: e.target.value as LoadoutPreset['mag'] })
                  }
                  className="w-full bg-[#11151d] border border-white/25 px-1.5 py-1 text-[10px] font-bold text-white outline-none focus:border-amber-400"
                >
                  {MAG_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>{o.labelAr}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Sidearm Card */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/25 p-2.5 sm:p-3">
            <div className="flex items-center justify-between mb-1.5" dir="rtl">
              <div>
                <div className="text-[10px] font-bold text-sky-300">السلاح الثانوي (المسدس)</div>
                <div className="text-sm font-black text-white">{sidearmDef.name} · {sidearmDef.nameAr}</div>
              </div>
              {sidearmSkin && (
                <img
                  src={sidearmSkin.image}
                  alt={sidearmDef.name}
                  referrerPolicy="no-referrer"
                  className="h-9 w-20 object-contain"
                />
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {AVAILABLE_SIDEARM_WEAPONS.map((wId) => {
                const active = activePreset.secondaryWeapon === wId;
                return (
                  <button
                    key={wId}
                    type="button"
                    onClick={() => setSecondaryWeapon(wId)}
                    className={`py-1.5 px-2 text-xs font-extrabold border transition cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                        : 'border-white/15 bg-black/45 text-slate-200 hover:border-white/40'
                    }`}
                  >
                    {WEAPONS[wId].name} · {WEAPONS[wId].nameAr}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Open 3D Operator Space + Preset Tabs 1..5 */}
        <div className="hidden sm:flex flex-col justify-end items-end pb-1 pointer-events-auto">
          <div className="bg-[#12161f]/88 border border-white/20 p-2">
            <div className="flex items-center gap-1.5">
              {presets.map((p) => {
                const active = p.id === activePresetId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSelectPreset(p.id);
                      onPreviewWeapon?.(p.primaryWeapon, equippedSkins[p.primaryWeapon]);
                    }}
                    className={`relative h-9 w-11 font-mono-num text-sm font-black border transition cursor-pointer ${
                      active
                        ? 'bg-[#e8eaed] text-[#111317] border-amber-400'
                        : 'bg-[#1f242f] text-slate-200 border-white/20 hover:border-amber-400/70'
                    }`}
                  >
                    {p.id}
                    {active && (
                      <span className="absolute -top-1.5 -right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 text-slate-950">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold text-slate-300" dir="rtl">
              <span>{activePreset.name}</span>
              <span className="text-amber-300 font-mono-num" dir="ltr">LOADOUT {activePreset.id}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile bottom preset bar */}
      <div
        className="pointer-events-auto sm:hidden flex items-center justify-between gap-2 px-3 py-2 bg-[#12161f]/92 border-t border-white/15 shrink-0"
        style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="flex items-center gap-1">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onSelectPreset(p.id);
                onPreviewWeapon?.(p.primaryWeapon, equippedSkins[p.primaryWeapon]);
              }}
              className={`h-8 w-9 font-mono-num text-xs font-black border ${
                p.id === activePresetId
                  ? 'bg-[#e8eaed] text-[#111317] border-amber-400'
                  : 'bg-[#1f242f] text-slate-200 border-white/20'
              }`}
            >
              {p.id}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-1.5 bg-amber-400 text-[#1a1202] text-xs font-black"
        >
          حفظ والعودة
        </button>
      </div>
    </div>
  );
}
