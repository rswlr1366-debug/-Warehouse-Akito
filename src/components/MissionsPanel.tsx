import { useState } from 'react';
import { ArrowRight, CheckCircle2, ClipboardList } from 'lucide-react';
import type { PlayerProfile } from '../shared/gameData.ts';
import { MISSIONS, type MissionDef } from '../shared/shopCatalog.ts';
import { CoinBadgeIcon, UcBadgeIcon } from './TacticalIcons.tsx';

interface MissionsPanelProps {
  profile: PlayerProfile;
  claimedMissionIds: string[];
  signedIn: boolean;
  onSignIn: () => void;
  onClaimMission: (mission: MissionDef) => Promise<void>;
  onClose: () => void;
}

const PAGE_BG = '/assets/aistudio/image_356bd9e7_f6f1f1df.jpg';

export function MissionsPanel({
  profile,
  claimedMissionIds,
  signedIn,
  onSignIn,
  onClaimMission,
  onClose,
}: MissionsPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleClaim = async (m: MissionDef) => {
    setBusyId(m.id);
    setError(null);
    try {
      await onClaimMission(m);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر استلام المكافأة.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col overflow-hidden text-white select-none"
      data-ui="true"
      dir="rtl"
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(10,14,20,0.88) 0%, rgba(10,14,20,0.8) 50%, rgba(10,14,20,0.92) 100%), url(${PAGE_BG})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Dedicated Full-Page Header */}
      <header className="flex items-center justify-between gap-4 border-b border-white/15 bg-black/60 px-4 sm:px-8 h-14 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:border-[#f5cb00] hover:text-[#ffe047] cursor-pointer shrink-0"
          >
            <ArrowRight className="h-4 w-4" />
            <span>عودة</span>
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-extrabold text-white truncate">المهام والفعاليات</h1>
          </div>
        </div>
        <ClipboardList className="h-5 w-5 text-[#f5cb00] shrink-0" />
      </header>

      <div className="flex-1 overflow-y-auto wc-scroll p-4 sm:p-6">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-3">
          {!signedIn && (
            <div className="flex flex-wrap items-center justify-between gap-3 border border-amber-400/45 bg-amber-950/35 px-4 py-2.5 text-xs text-amber-200">
              <span>يمكنك استلام المكافآت الآن محلياً، أو تسجيل الدخول بحساب Google لمزامنتها.</span>
              <button
                type="button"
                onClick={onSignIn}
                className="bg-white px-3 py-1 font-bold text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                تسجيل الدخول
              </button>
            </div>
          )}

          {error && (
            <div className="border border-red-500/50 bg-red-950/55 px-4 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {MISSIONS.map((m) => {
              const current = m.alwaysClaimable ? m.target : (profile[m.statKey] ?? 0);
              const pct = m.alwaysClaimable ? 100 : Math.min(100, Math.round((current / m.target) * 100));
              const done = Boolean(m.alwaysClaimable) || current >= m.target;
              const claimed = claimedMissionIds.includes(m.id);

              return (
                <div
                  key={m.id}
                  className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-4 bg-[#101620]/90 border p-3.5 ${
                    m.alwaysClaimable ? 'border-[#f5cb00]/70' : 'border-white/15'
                  }`}
                >
                  <div className="h-20 w-full sm:w-28 shrink-0 overflow-hidden bg-[#161e2b] flex items-center justify-center p-1 border border-white/10">
                    <img
                      src={m.image}
                      alt={m.titleAr}
                      referrerPolicy="no-referrer"
                      className={`h-full w-full ${m.alwaysClaimable ? 'object-contain' : 'object-cover'}`}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-white leading-tight">{m.titleAr}</h3>
                      <div className="flex items-center gap-2 text-xs font-mono-num text-[#ffe047] shrink-0" dir="ltr">
                        {m.rewardUc && m.rewardUc > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <UcBadgeIcon className="h-3.5 w-5" />
                            <span>+{m.rewardUc.toLocaleString()}</span>
                          </span>
                        )}
                        {m.rewardCoins > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <CoinBadgeIcon className="h-4 w-4" />
                            <span>+{m.rewardCoins.toLocaleString()}</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{m.descAr}</p>

                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="h-2 flex-1 bg-slate-800 overflow-hidden">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: claimed ? '#22c55e' : '#f5cb00',
                          }}
                        />
                      </div>
                      <span className="font-mono-num text-[11px] text-slate-300 whitespace-nowrap" dir="ltr">
                        {Math.min(current, m.target)} / {m.target}
                      </span>
                    </div>

                    <div className="mt-3">
                      {claimed ? (
                        <span className="flex w-full items-center justify-center gap-1.5 border border-emerald-500/45 bg-emerald-950/55 py-1.5 text-xs font-bold text-emerald-300">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>تم الاستلام</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleClaim(m)}
                          disabled={!done || busyId === m.id}
                          className={`w-full py-1.5 text-xs font-black transition-colors cursor-pointer disabled:opacity-45 ${
                            done
                              ? 'bg-[#f5cb00] text-[#171102] hover:bg-[#ffdf38]'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {busyId === m.id ? 'جارٍ الاستلام...' : done ? 'استلام المكافأة' : 'قيد التقدم'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
