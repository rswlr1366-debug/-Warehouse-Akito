import { useState } from 'react';
import { Award, Check, Lock, Trophy, X } from 'lucide-react';
import { RARITIES, type PlayerProfile } from '../shared/gameData.ts';
import {
  RANK_TIERS,
  computeRankInfo,
  type RankRewardDef,
  type RankTierDef,
} from '../shared/cratesAndPass.ts';
import { CoinBadgeIcon, UcBadgeIcon } from './TacticalIcons.tsx';

interface RankPanelProps {
  profile: PlayerProfile;
  rankPoints: number;
  claimedRankRewards: string[];
  onClaimReward: (reward: RankRewardDef) => void;
  onClose: () => void;
}

/**
 * Crisp metallic SVG crest matching PUBG/tactical shooter tier badges (5 clean tiers: Bronze..Conqueror).
 */
function RankEmblemSvg({ tier, size = 128 }: { tier: RankTierDef; size?: number }) {
  const isConq = tier.id === 'conqueror';
  const isDia = tier.id === 'diamond';
  const isGold = tier.id === 'gold';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className="drop-shadow-[0_12px_28px_rgba(0,0,0,0.75)]"
    >
      {/* Outer Wings / Starburst */}
      <polygon
        points={
          isConq
            ? '60,4 72,22 94,14 90,36 112,42 98,60 112,78 90,84 94,106 72,98 60,116 48,98 26,106 30,84 8,78 22,60 8,42 30,36 26,14 48,22'
            : '60,10 88,24 102,52 90,84 60,110 30,84 18,52 32,24'
        }
        fill={tier.accentHex}
        fillOpacity="0.45"
        stroke={tier.color}
        strokeWidth="2.5"
      />
      {/* Main Shield */}
      <path
        d="M60 18 L92 34 L86 76 L60 98 L34 76 L28 34 Z"
        fill="#16191f"
        stroke={tier.color}
        strokeWidth="4"
      />
      {/* Inner Faceted Core */}
      <path
        d="M60 28 L82 40 L77 70 L60 87 L43 70 L38 40 Z"
        fill={tier.color}
        fillOpacity={isConq ? '0.32' : isDia ? '0.28' : isGold ? '0.25' : '0.18'}
        stroke={tier.color}
        strokeWidth="1.6"
      />
      {/* Crown / Star / Rank Glyph */}
      {isConq ? (
        <path
          d="M42 64 L46 46 L60 56 L74 46 L78 64 Z"
          fill="#fde047"
          stroke="#7c2d12"
          strokeWidth="2"
        />
      ) : (
        <text
          x="60"
          y="67"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="30"
          fontWeight="900"
          fontFamily="sans-serif"
        >
          {tier.emblemLabel}
        </text>
      )}
      <circle cx="60" cy="23" r="3.5" fill={tier.color} />
    </svg>
  );
}

/**
 * Dedicated Ranking / Season Tiers Panel inspired by user references:
 * - Left: Large metallic tier emblem on illuminated pedestal + RP stats
 * - Center: Season Rewards & Final Tier Rewards + horizontal 5-tier timeline bar
 * - Right: Vertical 5-tier selector list (Bronze, Silver, Gold, Diamond, Conqueror)
 */
export function RankPanel({
  profile,
  rankPoints,
  claimedRankRewards,
  onClaimReward,
  onClose,
}: RankPanelProps) {
  const rankInfo = computeRankInfo(rankPoints);
  const [selectedTierId, setSelectedTierId] = useState<string>(rankInfo.tier.id);
  const [toast, setToast] = useState<string | null>(null);

  const selectedTier = RANK_TIERS.find((t) => t.id === selectedTierId) ?? rankInfo.tier;
  const isTierUnlocked = rankPoints >= selectedTier.minRp;
  const currentTierIndex = RANK_TIERS.findIndex((t) => t.id === rankInfo.tier.id);

  const kd = profile.deaths > 0 ? (profile.kills / profile.deaths).toFixed(2) : profile.kills.toFixed(2);
  const winRate = profile.matches > 0 ? Math.round((profile.wins / profile.matches) * 100) : 0;

  const handleClaim = (reward: RankRewardDef) => {
    if (!isTierUnlocked || claimedRankRewards.includes(reward.id)) return;
    onClaimReward(reward);
    setToast(`تم استلام ${reward.labelAr} بنجاح!`);
    setTimeout(() => setToast(null), 2400);
  };

  const renderRewardRow = (reward: RankRewardDef) => {
    const claimed = claimedRankRewards.includes(reward.id);
    const canClaim = isTierUnlocked && !claimed;
    const r = RARITIES[reward.rarity];

    return (
      <div
        key={reward.id}
        className="flex items-center justify-between gap-3 px-3 py-2.5 bg-[#1a1c20]/92 border-r-2"
        style={{ borderRightColor: r.color }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-11 w-11 shrink-0 bg-black/55 border border-white/15 flex items-center justify-center p-1">
            {reward.kind === 'coins' ? (
              <CoinBadgeIcon className="h-7 w-7" />
            ) : reward.kind === 'uc' ? (
              <UcBadgeIcon className="h-6 w-9" />
            ) : (
              <img
                src={reward.image}
                alt={reward.labelAr}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            )}
          </div>
          <div className="min-w-0" dir="rtl">
            <div className="text-xs sm:text-sm font-extrabold text-white truncate">{reward.labelAr}</div>
            <div className="text-[10px] font-bold" style={{ color: r.color }}>
              {r.labelAr}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!canClaim}
          onClick={() => handleClaim(reward)}
          className={`shrink-0 px-3 py-1.5 text-[11px] font-extrabold transition ${
            claimed
              ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300'
              : canClaim
                ? 'bg-gradient-to-b from-[#fae04f] via-[#f0bc25] to-[#d08a12] text-[#1a1202] cursor-pointer hover:brightness-110'
                : 'bg-[#262a31] border border-white/10 text-slate-400'
          }`}
        >
          {claimed ? (
            <span className="inline-flex items-center gap-1">
              <Check className="h-3.5 w-3.5" />
              مستلم
            </span>
          ) : canClaim ? (
            'استلام'
          ) : (
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3 w-3" />
              {selectedTier.minRp} RP
            </span>
          )}
        </button>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col overflow-hidden select-none text-white"
      style={{
        backgroundImage:
          'linear-gradient(125deg, rgba(14,13,12,0.88) 0%, rgba(28,24,18,0.82) 52%, rgba(12,12,14,0.94) 100%), url(/assets/aistudio/image_356bd9e7_f6f1f1df.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
      data-ui="true"
      dir="ltr"
    >
      {/* Top Header */}
      <div
        className="flex items-center justify-between px-4 sm:px-6 h-12 sm:h-14 border-b border-amber-400/20 bg-black/55 shrink-0"
        style={{
          paddingTop: 'max(0px, env(safe-area-inset-top, 0px))',
          paddingLeft: 'max(14px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(14px, env(safe-area-inset-right, 0px))',
        }}
      >
        <div className="flex items-center gap-2.5" dir="rtl">
          <Trophy className="h-5 w-5 text-amber-400" />
          <h2 className="text-sm sm:text-base font-black tracking-wide text-white">
            التقييم والموسم · SEASON RANK
          </h2>
          <span className="hidden sm:inline-block bg-amber-500/20 border border-amber-400/45 px-2 py-0.5 text-[10px] font-bold text-amber-300">
            5 طبقات تنافسية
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

      {toast && (
        <div className="bg-amber-400 text-[#1a1202] text-xs font-extrabold text-center py-1.5 px-4 shrink-0" dir="rtl">
          {toast}
        </div>
      )}

      {/* Main 3-Column Layout matching reference */}
      <div
        className="flex-1 min-h-0 flex flex-col sm:flex-row gap-3 sm:gap-5 p-3 sm:p-5 overflow-hidden"
        style={{
          paddingLeft: 'max(14px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(14px, env(safe-area-inset-right, 0px))',
          paddingBottom: 'max(12px, env(safe-area-inset-bottom, 0px))',
        }}
      >
        {/* LEFT: Pedestal + Tier Emblem + Current Stats */}
        <div className="sm:w-[250px] lg:w-[290px] shrink-0 flex flex-col items-center justify-between gap-3 py-2">
          <div className="flex flex-col items-center justify-center flex-1 w-full">
            <div className="relative flex flex-col items-center">
              <RankEmblemSvg tier={selectedTier} size={136} />
              {/* Metallic Pedestal */}
              <div
                className="mt-1 h-5 w-44 rounded-full border-t border-white/35"
                style={{
                  background: `radial-gradient(ellipse at center, ${selectedTier.color}55 0%, rgba(20,22,26,0.92) 72%)`,
                  boxShadow: `0 6px 24px ${selectedTier.color}33`,
                }}
              />
            </div>

            <div className="mt-2 text-center" dir="rtl">
              <div
                className="text-xl sm:text-2xl font-black tracking-wider uppercase"
                style={{ color: selectedTier.color }}
              >
                {selectedTier.nameAr}
              </div>
              <div className="font-mono-num text-[11px] font-bold text-slate-300 tracking-widest">
                {selectedTier.nameEn} · {selectedTier.minRp}+ RP
              </div>
            </div>

            {/* Active Player RP Progress Bar */}
            <div className="mt-3 w-full max-w-[230px] bg-black/55 border border-white/15 p-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono-num font-bold">
                <span className="text-amber-300">{rankInfo.rp} RP</span>
                <span className="text-slate-300">
                  {rankInfo.nextTier ? `${rankInfo.nextTier.minRp} RP` : 'MAX'}
                </span>
              </div>
              <div className="mt-1.5 h-2 bg-black/75 overflow-hidden border border-white/10">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${rankInfo.progressPct}%`,
                    backgroundColor: rankInfo.tier.color,
                  }}
                />
              </div>
              <div className="mt-1 text-[10px] text-slate-300 text-center" dir="rtl">
                {rankInfo.nextTier
                  ? `متبقي ${Math.max(0, rankInfo.nextTier.minRp - rankInfo.rp)} RP للوصول إلى ${rankInfo.nextTier.nameAr}`
                  : 'وصلت إلى أعلى طبقة في الموسم!'}
              </div>
            </div>
          </div>

          {/* Match Stats Feeding RP */}
          <div className="grid grid-cols-4 gap-1.5 w-full bg-black/55 border border-white/15 p-2 text-center">
            <div>
              <div className="font-mono-num text-xs font-black text-white">{profile.matches}</div>
              <div className="text-[9px] text-slate-400">مباريات</div>
            </div>
            <div>
              <div className="font-mono-num text-xs font-black text-emerald-400">{winRate}%</div>
              <div className="text-[9px] text-slate-400">فوز</div>
            </div>
            <div>
              <div className="font-mono-num text-xs font-black text-amber-300">{kd}</div>
              <div className="text-[9px] text-slate-400">K/D</div>
            </div>
            <div>
              <div className="font-mono-num text-xs font-black text-sky-300">{profile.headshots}</div>
              <div className="text-[9px] text-slate-400">رأس</div>
            </div>
          </div>
        </div>

        {/* CENTER: Season Rewards + Final Tier Rewards + Horizontal 5-Tier Timeline */}
        <div className="flex-1 min-w-0 flex flex-col justify-between gap-3 overflow-y-auto wc-scroll pr-1">
          <div className="flex flex-col gap-3">
            {/* Horizontal 5-Tier Progress Timeline */}
            <div className="bg-black/50 border border-white/15 p-3">
              <div className="flex items-center justify-between text-[10px] font-bold text-amber-200 mb-2" dir="rtl">
                <span className="inline-flex items-center gap-1">
                  <Award className="h-3.5 w-3.5 text-amber-400" />
                  مسار التقدم التنافسي (يرتفع من المباريات والإحصائيات)
                </span>
                <span className="font-mono-num text-white" dir="ltr">
                  {rankInfo.rp} RP
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5 items-center">
                {RANK_TIERS.map((t, idx) => {
                  const active = t.id === rankInfo.tier.id;
                  const passed = idx <= currentTierIndex;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTierId(t.id)}
                      className={`flex flex-col items-center gap-1 py-1.5 px-1 border transition cursor-pointer ${
                        selectedTier.id === t.id
                          ? 'bg-white/12 border-amber-300'
                          : passed
                            ? 'bg-white/5 border-white/25'
                            : 'bg-black/40 border-white/10 opacity-65'
                      }`}
                    >
                      <RankEmblemSvg tier={t} size={34} />
                      <span
                        className="text-[9px] font-extrabold truncate max-w-full"
                        style={{ color: active ? t.color : '#e2e8f0' }}
                      >
                        {t.nameAr}
                      </span>
                      <span className="font-mono-num text-[8px] text-slate-400">{t.minRp}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Season Rewards Card */}
            <div className="bg-[#121417]/88 border border-white/15 overflow-hidden">
              <div className="bg-[#23262b] px-4 py-2 text-center border-b border-white/10">
                <div className="text-xs sm:text-sm font-black tracking-wider text-white">
                  مكافآت الموسم · SEASON REWARDS
                </div>
              </div>
              <div className="flex flex-col gap-1.5 p-2.5">
                {selectedTier.seasonRewards.map(renderRewardRow)}
              </div>
            </div>

            {/* Final Tier Rewards Card */}
            <div className="bg-[#121417]/88 border border-white/15 overflow-hidden">
              <div className="bg-[#23262b] px-4 py-2 text-center border-b border-white/10">
                <div className="text-xs sm:text-sm font-black tracking-wider text-amber-300">
                  مكافآت الطبقة النهائية · FINAL TIER REWARDS
                </div>
              </div>
              <div className="flex flex-col gap-1.5 p-2.5">
                {selectedTier.finalRewards.map(renderRewardRow)}
              </div>
            </div>
          </div>

          <div className="text-[10px] text-slate-400 text-center pb-1" dir="rtl">
            كل مباراة تمنحك نقاط تقييم (RP) بناءً على الفوز والقتلات وإصابات الرأس والضرر.
          </div>
        </div>

        {/* RIGHT: Vertical 5-Tier Selector List */}
        <div className="sm:w-[168px] lg:w-[196px] shrink-0 flex sm:flex-col gap-1.5 overflow-x-auto sm:overflow-y-auto wc-scroll">
          {RANK_TIERS.map((tier) => {
            const isSelected = tier.id === selectedTier.id;
            const isCurrent = tier.id === rankInfo.tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => setSelectedTierId(tier.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 border transition cursor-pointer shrink-0 sm:shrink text-left ${
                  isSelected
                    ? 'bg-[#2a2722]/95 border-l-4 border-white/25'
                    : 'bg-[#121418]/82 border-white/10 hover:bg-[#1e2128]'
                }`}
                style={{
                  borderLeftColor: isSelected ? tier.color : undefined,
                }}
              >
                <RankEmblemSvg tier={tier} size={38} />
                <div className="min-w-0 flex-1" dir="rtl">
                  <div
                    className="text-xs font-extrabold truncate"
                    style={{ color: isSelected ? tier.color : '#f1f5f9' }}
                  >
                    {tier.nameAr}
                  </div>
                  <div className="font-mono-num text-[9px] text-slate-400" dir="ltr">
                    {isCurrent ? 'طبقتك الحالية' : `${tier.minRp}+ RP`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
