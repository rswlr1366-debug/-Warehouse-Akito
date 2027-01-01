import { useState } from 'react';
import { Check, Copy, Save, Shield, X } from 'lucide-react';
import { CHARACTERS, WEAPONS, type PlayerProfile } from '../shared/gameData.ts';
import { getCharacterAvatar } from '../shared/characterSkins.ts';
import { SHOP_IMAGES } from '../shared/shopCatalog.ts';
import { WEAPON_SKIN_MAP } from '../shared/weaponSkins.ts';
import { computeRankInfo } from '../shared/cratesAndPass.ts';

interface ProfilePanelProps {
  profile: PlayerProfile;
  level?: number;
  xp?: number;
  rankPoints?: number;
  playerCode?: string;
  userPhotoUrl?: string | null;
  onSaveName: (name: string) => void;
  onClose: () => void;
}

export function ProfilePanel({
  profile,
  level = 1,
  xp = 0,
  rankPoints = 1000,
  playerCode = '',
  userPhotoUrl = null,
  onSaveName,
  onClose,
}: ProfilePanelProps) {
  const rankInfo = computeRankInfo(rankPoints);
  const [name, setName] = useState(profile.name);
  const [savedToast, setSavedToast] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const kd = profile.deaths > 0 ? (profile.kills / profile.deaths).toFixed(2) : profile.kills.toFixed(2);
  const winRate = profile.matches > 0 ? Math.round((profile.wins / profile.matches) * 100) : 0;
  const hsRate = profile.kills > 0 ? Math.round((profile.headshots / profile.kills) * 100) : 0;
  const xpInLevel = xp % 500;
  const xpPct = Math.min(100, Math.round((xpInLevel / 500) * 100));

  const favWeapon = WEAPONS[profile.favoriteWeapon] ?? WEAPONS.m4a1;
  const favWeaponImg =
    (profile.equippedSkins?.[favWeapon.id] && WEAPON_SKIN_MAP[profile.equippedSkins[favWeapon.id]!]?.image) ||
    WEAPON_SKIN_MAP[`${favWeapon.id}_default`]?.image ||
    SHOP_IMAGES.m4a1;

  const handleSave = () => {
    const clean = name.trim() || profile.name;
    onSaveName(clean);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1600);
  };

  const copyCode = async () => {
    if (!playerCode) return;
    try {
      await navigator.clipboard.writeText(playerCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col bg-[#1b1c1f] text-[#e5e7eb] select-none overflow-hidden"
      data-ui="true"
      dir="ltr"
    >
      {/* Top Bar */}
      <div
        className="flex items-center justify-between px-3 sm:px-6 h-11 sm:h-12 bg-[#232528] border-b border-white/15 shrink-0"
        style={{
          paddingTop: 'max(0px, env(safe-area-inset-top, 0px))',
          paddingLeft: 'max(12px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(12px, env(safe-area-inset-right, 0px))',
        }}
        dir="rtl"
      >
        <div className="flex items-center gap-2.5">
          <div className="bg-[#d4d6d9] text-[#111317] font-extrabold text-xs sm:text-sm px-4 py-1 border-b-[3px] border-[#2563eb]">
            الملف الشخصي
          </div>
          <span className="text-xs text-slate-400 hidden sm:inline">إحصائيات القتال والهوية</span>
        </div>
        <button
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center text-white hover:text-amber-300 cursor-pointer"
          aria-label="إغلاق"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Split Workspace */}
      <div
        className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-y-auto sm:overflow-hidden"
        style={{
          paddingBottom: 'max(0px, env(safe-area-inset-bottom, 0px))',
          paddingLeft: 'max(0px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(0px, env(safe-area-inset-right, 0px))',
        }}
        dir="rtl"
      >
        {/* Identity Card Column */}
        <div className="w-full sm:w-[270px] lg:w-[320px] shrink-0 bg-[#232528]/95 border-b sm:border-b-0 sm:border-l border-white/15 p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-4">
            {/* Avatar + Name + Level */}
            <div className="flex items-center gap-3">
              <div className="relative h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden border-2 border-amber-400/80 bg-[#141518]">
                <img
                  src={userPhotoUrl || getCharacterAvatar(profile.character, profile.equippedOutfitSkin)}
                  alt={profile.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-base sm:text-lg font-extrabold text-white truncate">{profile.name}</div>
                <div className="mt-1 flex items-center gap-1.5 text-xs font-mono-num text-amber-300 font-bold">
                  <Shield className="h-3.5 w-3.5 text-amber-400" />
                  <span>LVL {level}</span>
                </div>
                {playerCode && (
                  <button
                    onClick={copyCode}
                    className="mt-1 flex items-center gap-1 text-[11px] font-mono-num text-slate-300 hover:text-amber-300 cursor-pointer"
                    dir="ltr"
                  >
                    <span>ID #{playerCode}</span>
                    {copiedCode ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  </button>
                )}
              </div>
            </div>

            {/* Rank Tier & RP Card */}
            <div
              className="border p-2.5 flex items-center gap-3"
              style={{
                background: rankInfo.tier.bgGradient,
                borderColor: `${rankInfo.tier.color}aa`,
              }}
            >
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 text-lg font-black text-white shadow"
                style={{ borderColor: rankInfo.tier.color, backgroundColor: 'rgba(0,0,0,0.45)' }}
              >
                {rankInfo.tier.emblemLabel}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span style={{ color: rankInfo.tier.color }}>
                    {rankInfo.tier.nameAr} · {rankInfo.tier.nameEn}
                  </span>
                  <span className="font-mono-num text-white">{rankInfo.rp} RP</span>
                </div>
                <div className="mt-1.5 h-1.5 bg-black/55 border border-white/15">
                  <div
                    className="h-full"
                    style={{ width: `${rankInfo.progressPct}%`, backgroundColor: rankInfo.tier.color }}
                  />
                </div>
                <div className="mt-0.5 text-[9px] text-white/75 font-mono-num">
                  {rankInfo.nextTier
                    ? `التالي: ${rankInfo.nextTier.nameAr} (${rankInfo.nextTier.minRp} RP)`
                    : 'أعلى رتبة تنافسية'}
                </div>
              </div>
            </div>

            {/* XP Bar */}
            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1 font-mono-num">
                <span>التقدم للمستوى التالي</span>
                <span>{xpInLevel}/500 XP</span>
              </div>
              <div className="h-2 w-full bg-[#111214] overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-l from-amber-400 to-[#2563eb]"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>

            {/* Active Character & Outfit Swatch */}
            <div className="border-t border-white/10 pt-3 flex items-center justify-between text-xs">
              <div>
                <div className="text-slate-400">الشخصية المجهزة</div>
                <div className="text-sm font-bold text-white mt-0.5">{CHARACTERS[profile.character]?.nameAr ?? profile.character}</div>
              </div>
              <div
                className="h-9 w-9 border border-white/25"
                style={{ background: `linear-gradient(135deg, ${profile.outfit.primary} 50%, ${profile.outfit.accent} 50%)` }}
              />
            </div>

            {/* Name Editor */}
            <div className="border-t border-white/10 pt-3">
              <label className="block text-xs text-slate-300 mb-1.5 font-bold">تعديل اسم اللاعب</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={18}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="flex-1 min-w-0 bg-[#111214] border border-white/20 px-3 py-2 text-xs sm:text-sm text-white outline-none focus:border-[#2563eb]"
                />
                <button
                  onClick={handleSave}
                  className="shrink-0 flex items-center gap-1 bg-gradient-to-b from-[#f3be4e] to-[#d08e1c] px-3.5 py-2 text-xs font-extrabold text-[#1a1102] hover:brightness-110 cursor-pointer"
                >
                  {savedToast ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                  <span>{savedToast ? 'تم' : 'حفظ'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 border-t border-white/10 pt-2.5">
            تُحفظ الإحصائيات تلقائياً في حسابك أو على جهازك.
          </div>
        </div>

        {/* Stats Workspace Column */}
        <div className="flex-1 min-w-0 sm:overflow-y-auto wc-scroll p-4 sm:p-6 flex flex-col gap-5">
          {/* Primary Combat KPIs */}
          <div>
            <div className="text-xs font-extrabold text-slate-300 mb-2.5 pb-1.5 border-b border-white/10">
              ملخص الإحصائيات القتالية
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
              {[
                { label: 'المباريات', value: profile.matches, accent: 'text-white' },
                { label: 'الانتصارات', value: profile.wins, accent: 'text-amber-300' },
                { label: 'نسبة الفوز', value: `${winRate}%`, accent: 'text-sky-300' },
                { label: 'نسبة K/D', value: kd, accent: 'text-emerald-400' },
                { label: 'القتل (Kills)', value: profile.kills, accent: 'text-white' },
                { label: 'الوفيات', value: profile.deaths, accent: 'text-slate-300' },
                { label: 'إصابات الرأس', value: `${profile.headshots} (${hsRate}%)`, accent: 'text-red-300' },
                { label: 'إجمالي الضرر', value: profile.damage.toLocaleString(), accent: 'text-amber-200' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-[#232528] border border-white/10 px-3.5 py-3 flex flex-col justify-between"
                >
                  <div className="text-[11px] text-slate-400">{stat.label}</div>
                  <div className={`mt-1 font-mono-num text-xl sm:text-2xl font-extrabold ${stat.accent}`}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Favorite Weapon Showcase */}
          <div>
            <div className="text-xs font-extrabold text-slate-300 mb-2.5 pb-1.5 border-b border-white/10">
              السلاح المفضل
            </div>
            <div className="bg-[#232528] border border-white/15 p-3 sm:p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-base sm:text-lg font-extrabold text-white">{favWeapon.name}</div>
                <div className="text-xs text-slate-400 mt-0.5">{favWeapon.nameAr}</div>
                <div className="mt-2 flex items-center gap-3 text-[11px] font-mono-num text-slate-300">
                  <span>ضرر {favWeapon.damage}</span>
                  <span className="text-slate-600">·</span>
                  <span>مدى {favWeapon.range}م</span>
                  <span className="text-slate-600">·</span>
                  <span>مخزن {favWeapon.magSize}</span>
                </div>
              </div>
              <div className="h-20 sm:h-24 w-40 sm:w-52 shrink-0 flex items-center justify-center bg-[#141619] border border-white/10 p-2">
                <img
                  src={favWeaponImg}
                  alt={favWeapon.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
