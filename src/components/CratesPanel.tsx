import { useMemo, useState } from 'react';
import { Check, Gift, Sparkles, X } from 'lucide-react';
import { RARITIES, type CharacterId, type WeaponId } from '../shared/gameData.ts';
import {
  CRATES,
  type CrateDef,
  type CrateRewardItem,
  type SpinResultItem,
} from '../shared/cratesAndPass.ts';
import { GameConfirmDialog } from './GameConfirmDialog.tsx';
import { CoinBadgeIcon, UcBadgeIcon } from './TacticalIcons.tsx';

interface CratesPanelProps {
  coins: number;
  uc: number;
  ownedItems: string[];
  cratePulls: Record<string, number>;
  onSpinCrate: (crate: CrateDef, count: 1 | 10) => SpinResultItem[] | null;
  onPreviewCrateItem?: (item: {
    kind: CrateRewardItem['kind'];
    id: string;
    weaponId?: WeaponId;
    character?: CharacterId;
  }) => void;
  onClearPreview?: () => void;
  onClose: () => void;
}

export function CratesPanel({
  coins,
  uc,
  ownedItems,
  cratePulls,
  onSpinCrate,
  onPreviewCrateItem,
  onClearPreview,
  onClose,
}: CratesPanelProps) {
  const [selectedCrateId, setSelectedCrateId] = useState<string>(CRATES[0].id);
  const [selectedReward, setSelectedReward] = useState<CrateRewardItem | null>(null);
  const [pendingSpin, setPendingSpin] = useState<{ crate: CrateDef; count: 1 | 10 } | null>(null);
  const [results, setResults] = useState<SpinResultItem[] | null>(null);
  const [insufficientMsg, setInsufficientMsg] = useState<string | null>(null);

  const crate = useMemo(
    () => CRATES.find((c) => c.id === selectedCrateId) ?? CRATES[0],
    [selectedCrateId],
  );
  const pulls = cratePulls[crate.id] ?? 0;
  const maxMilestone = crate.milestones[crate.milestones.length - 1]?.pulls ?? 100;
  const pityPct = Math.min(100, Math.round((pulls / maxMilestone) * 100));

  const previewReward = selectedReward && crate.rewards.some((r) => r.id === selectedReward.id)
    ? selectedReward
    : crate.rewards[0];

  const handleSelectCrate = (c: CrateDef) => {
    setSelectedCrateId(c.id);
    setSelectedReward(c.rewards[0]);
    setInsufficientMsg(null);
    const first = c.rewards[0];
    onPreviewCrateItem?.({
      kind: first.kind,
      id: first.id,
      weaponId: first.weaponId,
      character: first.character,
    });
  };

  const requestSpin = (count: 1 | 10) => {
    const cost = count === 1 ? crate.singleCost : crate.tenCost;
    const balance = crate.currency === 'uc' ? uc : coins;
    if (balance < cost) {
      setInsufficientMsg(
        crate.currency === 'uc'
          ? `رصيد AK غير كافٍ (المطلوب ${cost} AK)`
          : `رصيد العملات غير كافٍ (المطلوب ${cost.toLocaleString()})`,
      );
      setTimeout(() => setInsufficientMsg(null), 2400);
      return;
    }
    setPendingSpin({ crate, count });
  };

  const confirmSpin = () => {
    if (!pendingSpin) return;
    const { crate: targetCrate, count } = pendingSpin;
    setPendingSpin(null);
    const spun = onSpinCrate(targetCrate, count);
    if (spun && spun.length > 0) {
      setResults(spun);
    } else {
      setInsufficientMsg('تعذر إتمام السحب، تحقق من الرصيد');
      setTimeout(() => setInsufficientMsg(null), 2400);
    }
  };

  const handleClose = () => {
    onClearPreview?.();
    onClose();
  };

  const totalChance = (weight: number) => {
    const sum = crate.rewards.reduce((acc, r) => acc + r.weight, 0);
    return `${((weight / sum) * 100).toFixed(weight < 1 ? 2 : 1)}%`;
  };

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden select-none pointer-events-none"
      data-ui="true"
      dir="ltr"
    >
      {/* Subtle dark vignette on the right side only so left 3D operator stays crystal clear */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'linear-gradient(90deg, rgba(8,10,16,0.12) 0%, rgba(8,10,16,0.34) 42%, rgba(8,10,18,0.88) 68%, rgba(7,9,15,0.96) 100%)',
        }}
      />

      {/* Top Header Bar */}
      <div
        className="pointer-events-auto flex items-center justify-between gap-2 px-3 sm:px-5 h-11 sm:h-12 bg-[#0d1118]/85 border-b border-white/15 shrink-0"
        style={{
          paddingTop: 'max(0px, env(safe-area-inset-top, 0px))',
          paddingLeft: 'max(12px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(12px, env(safe-area-inset-right, 0px))',
        }}
      >
        <div className="flex items-center gap-2.5" dir="rtl">
          <Gift className="h-4.5 w-4.5 text-amber-400" />
          <span className="text-sm sm:text-base font-extrabold text-white tracking-wide">الصناديق · CRATES</span>
          <span className="hidden sm:inline text-[11px] font-bold" style={{ color: crate.accentColor }}>
            {crate.nameAr}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 bg-[#151a22] border border-white/15 px-2.5 py-1 text-xs font-mono-num font-bold text-white">
            <CoinBadgeIcon className="h-3.5 w-3.5" />
            <span>{coins.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-[#151a22] border border-amber-400/35 px-2.5 py-1 text-xs font-mono-num font-bold text-amber-300">
            <UcBadgeIcon className="h-3.5 w-5" />
            <span>{uc.toLocaleString()}</span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-8 w-8 items-center justify-center bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* Main Split Area: Left open 3D showcase + floating info | Right glowing Crate Grid + Crate Rail */}
      <div
        className="flex-1 min-h-0 flex items-stretch justify-between gap-2 px-2.5 sm:px-4 py-2 overflow-hidden"
        style={{
          paddingLeft: 'max(10px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(8px, env(safe-area-inset-right, 0px))',
          paddingBottom: 'max(8px, env(safe-area-inset-bottom, 0px))',
        }}
      >
        {/* LEFT: Open 3D Stage Label (pointer-events-none so user can inspect the operator) */}
        <div className="hidden sm:flex flex-col justify-between flex-1 min-w-0 py-3 pr-2 pointer-events-none">
          <div className="max-w-xs bg-black/55 border border-white/15 px-3 py-2" dir="rtl">
            <div className="text-[11px] font-bold" style={{ color: crate.accentColor }}>
              {crate.nameEn}
            </div>
            <div className="text-sm font-extrabold text-white mt-0.5">{crate.nameAr}</div>
            <div className="text-[11px] text-slate-300 mt-0.5">{crate.subtitleAr}</div>
          </div>

          {previewReward && (
            <div className="max-w-[290px] bg-black/68 border px-3 py-2 flex items-center gap-2.5" style={{ borderColor: `${RARITIES[previewReward.rarity].color}99` }} dir="rtl">
              <div className="h-12 w-12 shrink-0 flex items-center justify-center bg-black/45 border border-white/15 p-1">
                {previewReward.kind === 'coins' ? (
                  <CoinBadgeIcon className="h-8 w-8 text-base" />
                ) : previewReward.kind === 'uc' ? (
                  <UcBadgeIcon className="h-7 w-11 text-xs" />
                ) : (
                  <img
                    src={previewReward.image}
                    alt={previewReward.nameAr}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-extrabold text-white truncate">{previewReward.nameAr}</div>
                <div className="flex items-center justify-between gap-2 mt-0.5 text-[10px] font-bold">
                  <span style={{ color: RARITIES[previewReward.rarity].color }}>
                    {RARITIES[previewReward.rarity].labelAr}
                  </span>
                  <span className="font-mono-num text-slate-300">
                    نسبة {totalChance(previewReward.weight)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Framed 4×3 Glowing Reward Matrix + Pity Bar + OPEN Buttons */}
        <div
          className="pointer-events-auto flex flex-col justify-between w-full sm:w-[400px] md:w-[450px] lg:w-[490px] shrink-0 border-2 p-2.5 sm:p-3 overflow-hidden shadow-2xl"
          style={{
            borderColor: crate.accentColor,
            background: crate.bgGradient,
            boxShadow: `0 0 36px ${crate.accentColor}38`,
          }}
        >
          {/* Toast for insufficient balance */}
          {insufficientMsg && (
            <div className="mb-1.5 bg-red-950/90 border border-red-500 px-3 py-1.5 text-center text-xs font-bold text-red-200" dir="rtl">
              {insufficientMsg}
            </div>
          )}

          {/* 4x3 Reward Grid */}
          <div className="flex-1 min-h-0 overflow-y-auto wc-scroll pr-0.5">
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {crate.rewards.map((reward) => {
                const r = RARITIES[reward.rarity];
                const isSelected = previewReward?.id === reward.id;
                const isCurrency = reward.kind === 'coins' || reward.kind === 'uc';
                const owned = !isCurrency && ownedItems.includes(reward.id);
                return (
                  <button
                    key={reward.id}
                    type="button"
                    onClick={() => {
                      setSelectedReward(reward);
                      onPreviewCrateItem?.({
                        kind: reward.kind,
                        id: reward.id,
                        weaponId: reward.weaponId,
                        character: reward.character,
                      });
                    }}
                    className={`relative aspect-square flex flex-col items-center justify-center p-1 border transition cursor-pointer overflow-hidden ${
                      isSelected ? 'scale-[1.03] z-10' : 'hover:brightness-115'
                    }`}
                    style={{
                      borderColor: isSelected ? '#fde047' : `${r.color}99`,
                      background: `radial-gradient(circle at 50% 35%, ${r.color}33 0%, rgba(12,14,20,0.92) 78%)`,
                      boxShadow: isSelected ? `0 0 12px ${r.color}aa` : undefined,
                    }}
                    title={`${reward.nameAr} (${totalChance(reward.weight)})`}
                  >
                    {reward.kind === 'coins' ? (
                      <div className="flex flex-col items-center gap-0.5">
                        <CoinBadgeIcon className="h-7 w-7 sm:h-8 sm:w-8 text-sm" />
                        <span className="font-mono-num text-[9px] font-extrabold text-amber-200">{reward.amount}</span>
                      </div>
                    ) : reward.kind === 'uc' ? (
                      <div className="flex flex-col items-center gap-0.5">
                        <UcBadgeIcon className="h-6 w-10 sm:h-7 sm:w-11 text-[11px]" />
                        <span className="font-mono-num text-[9px] font-extrabold text-amber-300">{reward.amount}</span>
                      </div>
                    ) : (
                      <img
                        src={reward.image}
                        alt={reward.nameAr}
                        referrerPolicy="no-referrer"
                        className="h-[74%] w-[90%] object-contain"
                      />
                    )}
                    <div className="w-full truncate text-center text-[8px] sm:text-[9px] font-bold text-white/90 leading-tight mt-0.5" dir="rtl">
                      {reward.nameAr}
                    </div>
                    <span
                      className="absolute top-0.5 right-0.5 px-1 text-[7px] font-mono-num font-bold bg-black/75 text-white/85"
                    >
                      {totalChance(reward.weight)}
                    </span>
                    {owned && (
                      <span className="absolute top-0.5 left-0.5 flex h-3.5 w-3.5 items-center justify-center bg-emerald-500 text-slate-950">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pity Milestone Bar (30 / 60 / 100) */}
          <div className="mt-2 pt-2 border-t border-white/15 shrink-0" dir="rtl">
            <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-bold mb-1">
              <span className="text-amber-300 font-mono-num" dir="ltr">
                {pulls} / {maxMilestone}
              </span>
              <span className="text-slate-200 flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-amber-400" />
                ضمان المكافآت النادرة عند السحب 30 · 60 · 100
              </span>
            </div>
            <div className="relative h-2 bg-black/65 border border-white/15">
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${pityPct}%`, backgroundColor: crate.accentColor }}
              />
              {crate.milestones.map((m) => {
                const pos = Math.min(100, (m.pulls / maxMilestone) * 100);
                const reached = pulls >= m.pulls;
                return (
                  <div
                    key={m.pulls}
                    className="absolute -top-1 flex flex-col items-center -translate-x-1/2"
                    style={{ left: `${100 - pos}%` }}
                    title={`${m.pulls}: ${m.labelAr}`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full border text-[7px] font-mono-num font-bold flex items-center justify-center ${
                        reached
                          ? 'bg-amber-400 border-white text-slate-950'
                          : 'bg-[#1a1f28] border-white/40 text-slate-300'
                      }`}
                    >
                      {m.pulls}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1 text-[8px] sm:text-[9px] text-center text-slate-200">
              {crate.milestones.map((m) => (
                <div
                  key={m.pulls}
                  className={`truncate px-1 py-0.5 border ${
                    pulls >= m.pulls
                      ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                      : 'border-white/10 bg-black/35'
                  }`}
                >
                  {m.pulls}: {m.labelAr}
                </div>
              ))}
            </div>
          </div>

          {/* OPEN 1 & OPEN 10+1 Buttons */}
          <div className="mt-2.5 grid grid-cols-2 gap-2 shrink-0">
            <button
              type="button"
              onClick={() => requestSpin(1)}
              className="flex flex-col items-center justify-center py-2 px-2 border border-amber-200/70 bg-gradient-to-b from-[#d97724] via-[#b45309] to-[#7c2d12] hover:brightness-110 active:scale-[0.98] transition cursor-pointer shadow"
            >
              <span className="text-[11px] sm:text-xs font-extrabold text-white">OPEN 1 · فتح مرة</span>
              <span className="mt-0.5 inline-flex items-center gap-1 font-mono-num text-xs font-extrabold text-amber-200">
                {crate.currency === 'uc' ? <UcBadgeIcon className="h-3.5 w-5" /> : <CoinBadgeIcon className="h-3.5 w-3.5" />}
                {crate.singleCost}
              </span>
            </button>
            <button
              type="button"
              onClick={() => requestSpin(10)}
              className="flex flex-col items-center justify-center py-2 px-2 border border-amber-100/90 bg-gradient-to-b from-[#fae04f] via-[#f0bc25] to-[#d08a12] hover:brightness-105 active:scale-[0.98] transition cursor-pointer shadow-lg"
            >
              <span className="text-[11px] sm:text-xs font-extrabold text-[#1a1202]">OPEN 10+1 · سحب مضاعف</span>
              <span className="mt-0.5 inline-flex items-center gap-1 font-mono-num text-xs font-extrabold text-[#1a1202]">
                {crate.currency === 'uc' ? <UcBadgeIcon className="h-3.5 w-5" /> : <CoinBadgeIcon className="h-3.5 w-3.5" />}
                {crate.tenCost}
              </span>
            </button>
          </div>
        </div>

        {/* FAR RIGHT: Vertical Crate Switcher Rail */}
        <div className="pointer-events-auto flex flex-col gap-1.5 w-[76px] sm:w-[116px] md:w-[138px] shrink-0 overflow-y-auto wc-scroll">
          {CRATES.map((c) => {
            const active = c.id === crate.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectCrate(c)}
                className={`relative flex flex-col items-center justify-between p-1.5 sm:p-2 border transition cursor-pointer overflow-hidden min-h-[76px] sm:min-h-[96px] ${
                  active ? 'brightness-115' : 'opacity-70 hover:opacity-100'
                }`}
                style={{
                  borderColor: active ? c.accentColor : 'rgba(255,255,255,0.2)',
                  background: c.bgGradient,
                  boxShadow: active ? `0 0 16px ${c.accentColor}66` : undefined,
                }}
              >
                <img
                  src={c.heroImage}
                  alt={c.nameAr}
                  referrerPolicy="no-referrer"
                  className="h-12 sm:h-16 w-full object-contain"
                />
                <div className="w-full text-center text-[8px] sm:text-[10px] font-extrabold text-white truncate mt-0.5" dir="rtl">
                  {c.nameAr}
                </div>
                {active && (
                  <span
                    className="absolute inset-y-0 right-0 w-1"
                    style={{ backgroundColor: c.accentColor }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Spend Confirmation Dialog (matches reference _______11__2051099f.jpeg) */}
      {pendingSpin && (
        <GameConfirmDialog
          variant="purchase"
          titleAr="شراء"
          messageAr={
            pendingSpin.count === 1
              ? `هل تريد السحب مرة واحدة من ${pendingSpin.crate.nameAr}؟`
              : `السحب 10+1 مرات من ${pendingSpin.crate.nameAr}؟`
          }
          costAmount={pendingSpin.count === 1 ? pendingSpin.crate.singleCost : pendingSpin.crate.tenCost}
          costCurrency={pendingSpin.crate.currency}
          confirmLabel="موافق"
          cancelLabel="إلغاء"
          onConfirm={confirmSpin}
          onCancel={() => setPendingSpin(null)}
        />
      )}

      {/* 5×2 Spin Results Grid Overlay (matches reference _______9__20ac1a0c.jpeg) */}
      {results && (
        <div
          className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-3 sm:p-5"
          data-ui="true"
        >
          <div className="w-full max-w-[780px] max-h-[94dvh] flex flex-col overflow-hidden bg-[#131722] border-2 border-amber-400/70 shadow-[0_0_60px_rgba(245,158,11,0.3)]">
            {/* Banner Header */}
            <div className="bg-gradient-to-r from-[#1a2234] via-[#d8dadc] to-[#1a2234] py-2 text-center border-b border-amber-400/60 shrink-0">
              <div className="text-base sm:text-xl font-black text-[#12141a] tracking-widest uppercase">
                مبروك · CONGRATULATIONS
              </div>
            </div>

            {/* Results Grid (1 item or 5x2 + bonus) */}
            <div className="flex-1 min-h-0 overflow-y-auto wc-scroll p-3 sm:p-5">
              <div
                className={
                  results.length === 1
                    ? 'flex justify-center'
                    : 'grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-2.5'
                }
              >
                {results.map((item, idx) => {
                  const r = RARITIES[item.reward.rarity];
                  const isCurrency = item.reward.kind === 'coins' || item.reward.kind === 'uc';
                  return (
                    <div
                      key={`${item.reward.id}_${idx}`}
                      className={`relative flex flex-col items-center justify-between p-2 border-2 text-center ${
                        results.length === 1 ? 'w-44 h-48' : 'min-h-[104px] sm:min-h-[118px]'
                      }`}
                      style={{
                        borderColor: r.color,
                        background: `radial-gradient(circle at 50% 35%, ${r.color}44 0%, rgba(15,18,26,0.96) 78%)`,
                        boxShadow:
                          item.reward.rarity === 'legendary' || item.reward.rarity === 'epic'
                            ? `0 0 20px ${r.color}66`
                            : undefined,
                      }}
                    >
                      {item.isBonus && (
                        <span className="absolute -top-2 right-1 bg-amber-400 text-[#1a1202] px-1.5 text-[8px] font-black">
                          +1 BONUS
                        </span>
                      )}
                      {item.isDuplicate && (
                        <span className="absolute top-1 left-1 bg-black/80 border border-amber-300/60 text-amber-200 px-1 text-[8px] font-bold">
                          +{item.refundCoins} C
                        </span>
                      )}
                      <div className="flex-1 flex items-center justify-center w-full py-1">
                        {item.reward.kind === 'coins' ? (
                          <div className="flex flex-col items-center gap-1">
                            <CoinBadgeIcon className="h-9 w-9 text-base" />
                            <span className="font-mono-num text-xs font-extrabold text-amber-200">
                              +{item.reward.amount}
                            </span>
                          </div>
                        ) : item.reward.kind === 'uc' ? (
                          <div className="flex flex-col items-center gap-1">
                            <UcBadgeIcon className="h-7 w-12 text-xs" />
                            <span className="font-mono-num text-xs font-extrabold text-amber-300">
                              +{item.reward.amount}
                            </span>
                          </div>
                        ) : (
                          <img
                            src={item.reward.image}
                            alt={item.reward.nameAr}
                            referrerPolicy="no-referrer"
                            className="h-14 sm:h-16 w-full object-contain"
                          />
                        )}
                      </div>
                      <div className="w-full" dir="rtl">
                        <div className="text-[9px] sm:text-[10px] font-extrabold text-white truncate">
                          {item.reward.nameAr}
                        </div>
                        {!isCurrency && (
                          <div className="text-[8px] font-bold" style={{ color: r.color }}>
                            {item.isDuplicate ? 'مكرر · استرداد عملات' : r.labelAr}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Buttons: SPIN 10 + OK */}
            <div className="grid grid-cols-2 gap-3 px-4 sm:px-8 pb-4 pt-2 border-t border-white/10 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setResults(null);
                  requestSpin(10);
                }}
                className="flex items-center justify-center gap-2 h-11 bg-gradient-to-b from-[#fae04f] via-[#f0bc25] to-[#d08a12] border border-[#9e6c08] text-sm font-black text-[#1a1202] hover:brightness-105 cursor-pointer"
              >
                <span>SPIN 10+1</span>
                <span className="inline-flex items-center gap-1 font-mono-num text-xs">
                  {crate.currency === 'uc' ? <UcBadgeIcon className="h-3.5 w-5" /> : <CoinBadgeIcon className="h-3.5 w-3.5" />}
                  {crate.tenCost}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setResults(null)}
                className="h-11 bg-gradient-to-b from-[#f5f6f7] to-[#d5d8dc] border border-[#8e9299] text-sm font-black text-[#14171c] hover:brightness-95 cursor-pointer"
              >
                موافق · OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
