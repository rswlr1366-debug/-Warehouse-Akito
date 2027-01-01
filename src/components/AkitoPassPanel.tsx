import { useState } from 'react';
import { Check, Crown, Lock, Sparkles, X } from 'lucide-react';
import { RARITIES } from '../shared/gameData.ts';
import {
  AKITO_PASS_LEVEL_COST,
  AKITO_PASS_LEVELS,
  AKITO_PASS_PREMIUM_COST,
  AKITO_PASS_XP_PER_LEVEL,
  type PassRewardDef,
} from '../shared/cratesAndPass.ts';
import { CHARACTER_OUTFIT_MAP } from '../shared/characterSkins.ts';
import { GameConfirmDialog } from './GameConfirmDialog.tsx';
import { CoinBadgeIcon, UcBadgeIcon } from './TacticalIcons.tsx';

interface AkitoPassPanelProps {
  uc: number;
  passXp: number;
  passPremium: boolean;
  claimedFree: number[];
  claimedPremium: number[];
  onUnlockPremium: () => boolean;
  onBuyLevels: (levels: number) => boolean;
  onClaimReward: (level: number, track: 'free' | 'premium') => void;
  onClaimAll: () => number;
  onClose: () => void;
}

/**
 * AKITO PASS cosmic blue/gold horizontal reward track matching reference maxresdefault__3__bf4029b4.jpg.
 * Level 50 featured reward = outfit_akito_tactical.
 */
export function AkitoPassPanel({
  uc,
  passXp,
  passPremium,
  claimedFree,
  claimedPremium,
  onUnlockPremium,
  onBuyLevels,
  onClaimReward,
  onClaimAll,
  onClose,
}: AkitoPassPanelProps) {
  const [confirmUnlock, setConfirmUnlock] = useState(false);
  const [buyMenuOpen, setBuyMenuOpen] = useState(false);
  const [pendingBuyLevels, setPendingBuyLevels] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const currentLevel = Math.min(50, Math.floor(passXp / AKITO_PASS_XP_PER_LEVEL) + 1);
  const levelsRemaining = Math.max(0, 50 - currentLevel);
  const xpInLevel = currentLevel >= 50 ? AKITO_PASS_XP_PER_LEVEL : passXp % AKITO_PASS_XP_PER_LEVEL;
  const xpPct = Math.min(100, Math.round((xpInLevel / AKITO_PASS_XP_PER_LEVEL) * 100));

  const featuredOutfit = CHARACTER_OUTFIT_MAP.outfit_akito_tactical;

  const claimableCount = AKITO_PASS_LEVELS.reduce((acc, row) => {
    if (row.level > currentLevel) return acc;
    let c = acc;
    if (!claimedFree.includes(row.level)) c++;
    if (passPremium && !claimedPremium.includes(row.level)) c++;
    return c;
  }, 0);

  const handleUnlockConfirm = () => {
    setConfirmUnlock(false);
    const ok = onUnlockPremium();
    if (ok) {
      setToast('تم تفعيل AKITO PASS المميز بنجاح!');
    } else {
      setToast(`رصيد AK غير كافٍ (المطلوب ${AKITO_PASS_PREMIUM_COST} AK)`);
    }
    setTimeout(() => setToast(null), 2600);
  };

  const handleBuyLevelsConfirm = () => {
    if (!pendingBuyLevels || pendingBuyLevels <= 0) return;
    const count = pendingBuyLevels;
    const totalCost = count * AKITO_PASS_LEVEL_COST;
    setPendingBuyLevels(null);
    const ok = onBuyLevels(count);
    if (ok) {
      setBuyMenuOpen(false);
      setToast(`تمت ترقية التذكرة بمقدار ${count} مستوى بنجاح!`);
    } else {
      setToast(`رصيد AK غير كافٍ (المطلوب ${totalCost.toLocaleString()} AK)`);
    }
    setTimeout(() => setToast(null), 2600);
  };

  const handleClaimAllClick = () => {
    const count = onClaimAll();
    if (count > 0) {
      setToast(`تم استلام ${count} مكافأة بنجاح!`);
      setTimeout(() => setToast(null), 2400);
    }
  };

  const renderRewardCell = (reward: PassRewardDef, track: 'free' | 'premium') => {
    const unlockedByLevel = reward.level <= currentLevel;
    const lockedByTrack = track === 'premium' && !passPremium;
    const isClaimed =
      track === 'free' ? claimedFree.includes(reward.level) : claimedPremium.includes(reward.level);
    const canClaim = unlockedByLevel && !lockedByTrack && !isClaimed;
    const r = RARITIES[reward.rarity];

    return (
      <button
        key={`${track}_${reward.level}`}
        type="button"
        disabled={!canClaim}
        onClick={() => canClaim && onClaimReward(reward.level, track)}
        className={`relative flex flex-col items-center justify-between w-[84px] sm:w-[96px] h-[94px] sm:h-[104px] p-1.5 border shrink-0 transition ${
          canClaim
            ? 'border-amber-300 bg-gradient-to-b from-amber-500/25 to-[#0f172a] hover:brightness-115 cursor-pointer shadow-[0_0_12px_rgba(251,191,36,0.35)]'
            : isClaimed
              ? 'border-emerald-500/40 bg-[#0b171b]/80 opacity-75'
              : 'border-white/15 bg-[#0e1526]/90 opacity-85'
        }`}
      >
        <div className="flex-1 flex items-center justify-center w-full">
          {reward.kind === 'coins' ? (
            <div className="flex flex-col items-center gap-0.5">
              <CoinBadgeIcon className="h-7 w-7 text-sm" />
              <span className="font-mono-num text-[9px] font-bold text-amber-200">{reward.amount}</span>
            </div>
          ) : reward.kind === 'uc' ? (
            <div className="flex flex-col items-center gap-0.5">
              <UcBadgeIcon className="h-6 w-10 text-[10px]" />
              <span className="font-mono-num text-[9px] font-bold text-amber-300">{reward.amount}</span>
            </div>
          ) : (
            <img
              src={reward.image}
              alt={reward.labelAr}
              referrerPolicy="no-referrer"
              className="h-12 sm:h-14 w-full object-contain"
            />
          )}
        </div>
        <div className="w-full truncate text-center text-[8px] sm:text-[9px] font-bold text-white/95" dir="rtl">
          {reward.labelAr}
        </div>
        <span
          className="absolute top-0 inset-x-0 h-[2px]"
          style={{ backgroundColor: r.color }}
        />
        {isClaimed && (
          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center bg-emerald-500 text-slate-950">
            <Check className="h-2.5 w-2.5" />
          </span>
        )}
        {lockedByTrack && !isClaimed && (
          <span className="absolute top-1 left-1 flex h-4 w-4 items-center justify-center bg-black/80 text-amber-300 border border-amber-400/40">
            <Lock className="h-2.5 w-2.5" />
          </span>
        )}
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col overflow-hidden select-none text-white"
      style={{
        backgroundImage:
          'linear-gradient(155deg, rgba(24,14,8,0.78) 0%, rgba(36,22,12,0.68) 48%, rgba(12,9,7,0.88) 100%), url(/assets/aistudio/image_47eca80b_0b7467b1.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
      data-ui="true"
      dir="ltr"
    >
      {/* Top Bar */}
      <div
        className="flex items-center justify-between gap-2 px-3 sm:px-6 h-12 sm:h-14 border-b border-amber-400/25 bg-[#120c08]/85 shrink-0"
        style={{
          paddingTop: 'max(0px, env(safe-area-inset-top, 0px))',
          paddingLeft: 'max(12px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(12px, env(safe-area-inset-right, 0px))',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 bg-gradient-to-r from-amber-400 to-amber-600 px-3 py-1 text-[#1a1202] font-black text-xs sm:text-sm tracking-wider">
            <Crown className="h-4 w-4" />
            <span>AKITO PASS</span>
          </div>
          <div className="flex flex-col min-w-[110px] sm:min-w-[180px]">
            <div className="flex items-center justify-between text-[10px] sm:text-xs font-mono-num">
              <span className="font-extrabold text-amber-300">LV.{currentLevel}</span>
              <span className="text-sky-200">{xpInLevel}/{AKITO_PASS_XP_PER_LEVEL} XP</span>
            </div>
            <div className="h-1.5 bg-black/70 border border-blue-400/35 mt-0.5">
              <div
                className="h-full bg-gradient-to-r from-sky-400 via-blue-500 to-amber-400"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 bg-[#0e1730] border border-amber-400/40 px-2.5 py-1 font-mono-num text-xs font-bold text-amber-300">
            <UcBadgeIcon className="h-3.5 w-5" />
            <span>{uc.toLocaleString()}</span>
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
      </div>

      {toast && (
        <div className="bg-amber-400/95 text-[#1a1202] text-xs font-extrabold text-center py-1.5 px-4 shrink-0" dir="rtl">
          {toast}
        </div>
      )}

      {/* Body: Left Horizontal Track (Free + Premium) | Right Lv.50 Featured Card */}
      <div
        className="flex-1 min-h-0 flex flex-col sm:flex-row gap-3 p-3 sm:p-5 overflow-hidden"
        style={{
          paddingLeft: 'max(12px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(12px, env(safe-area-inset-right, 0px))',
          paddingBottom: 'max(10px, env(safe-area-inset-bottom, 0px))',
        }}
      >
        {/* Horizontal Reward Track */}
        <div className="flex-1 min-w-0 flex flex-col justify-center bg-[#140e09]/80 border border-amber-400/25 overflow-hidden">
          <div className="overflow-x-auto overflow-y-hidden wc-scroll px-3 py-3 flex-1 flex items-center">
            <div className="flex flex-col gap-2 min-w-max">
              {/* FREE Top Lane */}
              <div className="flex items-center gap-2">
                <div className="w-16 sm:w-20 shrink-0 text-center bg-sky-900/60 border border-sky-400/40 py-2 px-1">
                  <div className="text-[10px] font-black text-sky-300">FREE</div>
                  <div className="text-[9px] text-sky-100/80" dir="rtl">مجاني</div>
                </div>
                {AKITO_PASS_LEVELS.map((row) => renderRewardCell(row.free, 'free'))}
              </div>

              {/* Level Milestone Strip */}
              <div className="flex items-center gap-2">
                <div className="w-16 sm:w-20 shrink-0 text-center text-[9px] font-mono-num font-bold text-slate-400">
                  LEVEL
                </div>
                {AKITO_PASS_LEVELS.map((row) => {
                  const reached = row.level <= currentLevel;
                  return (
                    <div
                      key={`lv_${row.level}`}
                      className={`w-[84px] sm:w-[96px] shrink-0 text-center font-mono-num text-[11px] font-extrabold py-0.5 border ${
                        reached
                          ? 'bg-amber-400 text-[#1a1202] border-amber-200'
                          : 'bg-[#0d1730] text-slate-400 border-white/10'
                      }`}
                    >
                      {row.level}
                    </div>
                  );
                })}
              </div>

              {/* PREMIUM Bottom Lane */}
              <div className="flex items-center gap-2">
                <div className="w-16 sm:w-20 shrink-0 text-center bg-gradient-to-b from-amber-500/40 to-amber-900/50 border border-amber-400/60 py-2 px-1">
                  <div className="text-[10px] font-black text-amber-300">PASS</div>
                  <div className="text-[9px] text-amber-100/90" dir="rtl">مميز</div>
                </div>
                {AKITO_PASS_LEVELS.map((row) => renderRewardCell(row.premium, 'premium'))}
              </div>
            </div>
          </div>

          {/* Track Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 bg-[#120c08]/92 border-t border-amber-400/20 shrink-0">
            <div className="text-[10px] sm:text-xs text-amber-100/85" dir="rtl">
              العب المباريات أو اشترِ مستويات ({AKITO_PASS_LEVEL_COST} AK/مستوى) حتى LV.50 · {claimableCount} جاهزة
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {levelsRemaining > 0 && (
                <button
                  type="button"
                  onClick={() => setBuyMenuOpen(true)}
                  className="px-3.5 py-2 bg-amber-900/60 border border-amber-400/70 text-xs font-extrabold text-amber-200 hover:bg-amber-800/70 cursor-pointer"
                >
                  شراء مستويات · BUY LV
                </button>
              )}
              <button
                type="button"
                disabled={claimableCount === 0}
                onClick={handleClaimAllClick}
                className="px-3.5 py-2 bg-[#231d19] border border-amber-200/35 text-xs font-extrabold text-amber-100 hover:bg-[#332922] disabled:opacity-45 cursor-pointer"
              >
                استلام الكل
              </button>
              {!passPremium ? (
                <button
                  type="button"
                  onClick={() => setConfirmUnlock(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-b from-[#fae04f] via-[#f0bc25] to-[#d08a12] border border-amber-200 text-xs font-black text-[#1a1202] hover:brightness-105 cursor-pointer"
                >
                  <Crown className="h-3.5 w-3.5" />
                  <span>UNLOCK · {AKITO_PASS_PREMIUM_COST} AK</span>
                </button>
              ) : (
                <span className="flex items-center gap-1 px-3 py-2 bg-emerald-500/20 border border-emerald-400/60 text-xs font-extrabold text-emerald-300">
                  <Check className="h-3.5 w-3.5" />
                  مفعّل
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Featured Lv.50 Card (outfit_akito_tactical) */}
        <div className="hidden sm:flex flex-col justify-between w-[210px] lg:w-[250px] shrink-0 border-2 border-amber-400/80 bg-gradient-to-b from-blue-950/90 via-[#0d1936] to-[#1a1306] p-3 shadow-[0_0_32px_rgba(245,158,11,0.28)]">
          <div className="flex items-center justify-between text-[10px] font-black text-amber-300">
            <span className="flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" />
              LEVEL 50
            </span>
            <span className="bg-amber-400 text-[#1a1202] px-1.5 py-0.5">LEGENDARY</span>
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-center py-2">
            <img
              src={featuredOutfit.image}
              alt={featuredOutfit.nameAr}
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full object-contain drop-shadow-[0_0_24px_rgba(59,130,246,0.55)]"
            />
          </div>

          <div className="text-center border-t border-white/15 pt-2" dir="rtl">
            <div className="text-sm font-extrabold text-white">{featuredOutfit.nameAr}</div>
            <div className="text-[10px] text-sky-200/85 mt-0.5">الجائزة الكبرى للتذكرة المميزة</div>
          </div>
        </div>
      </div>

      {/* Buy Levels Picker Modal (+1, +5, +10, Max to Lv.50) */}
      {buyMenuOpen && levelsRemaining > 0 && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4"
          dir="rtl"
          onClick={() => setBuyMenuOpen(false)}
        >
          <div
            className="w-full max-w-[390px] bg-[#d8dadc] text-[#1a1c20] border border-[#6e7278] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between h-10 bg-[#2b2d30] px-4 text-white">
              <span className="text-sm font-extrabold text-[#f8d04a]">شراء مستويات AKITO PASS</span>
              <button
                type="button"
                onClick={() => setBuyMenuOpen(false)}
                className="text-slate-300 hover:text-white cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <div className="p-4 flex flex-col gap-3">
              <div className="text-xs font-bold text-[#2f333a] text-center">
                المستوى الحالي: <span className="font-mono-num text-[#9e6c08]">LV.{currentLevel}</span> · سعر المستوى:{' '}
                <span className="font-mono-num text-[#9e6c08]">{AKITO_PASS_LEVEL_COST} AK</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[1, 5, 10, levelsRemaining]
                  .filter((n, i, arr) => n > 0 && n <= levelsRemaining && arr.indexOf(n) === i)
                  .map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setPendingBuyLevels(n)}
                      className="flex flex-col items-center justify-center gap-1 py-3 px-2 bg-gradient-to-b from-[#f4f5f6] to-[#dcdfe2] border border-[#969aa1] hover:border-[#b45309] cursor-pointer"
                    >
                      <span className="text-sm font-black text-[#1a1c20]">
                        {n === levelsRemaining && n > 10 ? `حتى النهاية (+${n})` : `+${n} مستوى`}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-num text-xs font-extrabold text-[#9e6c08]" dir="ltr">
                        <UcBadgeIcon className="h-3.5 w-5" />
                        {(n * AKITO_PASS_LEVEL_COST).toLocaleString()}
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {pendingBuyLevels !== null && (
        <GameConfirmDialog
          variant="purchase"
          titleAr="تأكيد شراء المستويات"
          messageAr={`هل تريد شراء ${pendingBuyLevels} مستوى والانتقال إلى LV.${Math.min(50, currentLevel + pendingBuyLevels)}؟`}
          costAmount={pendingBuyLevels * AKITO_PASS_LEVEL_COST}
          costCurrency="uc"
          confirmLabel="موافق"
          cancelLabel="إلغاء"
          onConfirm={handleBuyLevelsConfirm}
          onCancel={() => setPendingBuyLevels(null)}
        />
      )}

      {confirmUnlock && (
        <GameConfirmDialog
          variant="purchase"
          titleAr="شراء AKITO PASS"
          messageAr="هل تريد فتح المسار المميز من AKITO PASS والحصول على جميع المكافآت عند التقدم؟"
          costAmount={AKITO_PASS_PREMIUM_COST}
          costCurrency="uc"
          confirmLabel="موافق"
          cancelLabel="إلغاء"
          onConfirm={handleUnlockConfirm}
          onCancel={() => setConfirmUnlock(false)}
        />
      )}
    </div>
  );
}
