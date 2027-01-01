import { Home, RotateCcw, Trophy } from 'lucide-react';
import type { PlayerSummary, TeamId } from '../shared/gameData.ts';
import { computeRankInfo } from '../shared/cratesAndPass.ts';

interface ResultsScreenProps {
  winnerId: string | null;
  winnerName: string | null;
  winnerTeam?: TeamId | null;
  blueScore?: number;
  redScore?: number;
  players: PlayerSummary[];
  selfId: string | null;
  isHost: boolean;
  rankDelta?: number;
  newRankPoints?: number;
  passXpEarned?: number;
  onRematch: () => void;
  onReturnLobby: () => void;
  onLeave: () => void;
}

export function ResultsScreen({
  winnerId,
  winnerName,
  winnerTeam,
  blueScore = 0,
  redScore = 0,
  players,
  selfId,
  isHost,
  rankDelta,
  newRankPoints,
  passXpEarned,
  onRematch,
  onReturnLobby,
  onLeave,
}: ResultsScreenProps) {
  const me = players.find((p) => p.id === selfId);
  const isWinner = winnerTeam ? me?.team === winnerTeam : winnerId === selfId;
  const rankInfo = typeof newRankPoints === 'number' ? computeRankInfo(newRankPoints) : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 wc-safe-pad" data-ui="true">
      <div className="wc-panel-solid wc-modal-safe w-full max-w-2xl rounded-xl p-4 sm:p-6 overflow-y-auto wc-scroll">
        <div className="text-center border-b border-slate-800 pb-3 mb-3.5">
          <Trophy className={`h-10 w-10 mx-auto mb-2 ${isWinner ? 'text-amber-400' : 'text-slate-400'}`} />
          <h2 className="text-2xl font-bold text-white">
            {isWinner ? 'انتصار لفريقك!' : 'انتهت المباراة'}
          </h2>

          <div className="mt-2 inline-flex items-center overflow-hidden rounded-md border border-white/20 bg-[#0b0e12] text-sm font-bold">
            <span className="bg-sky-600/85 px-3 py-1 text-white">BLUE</span>
            <span className="px-3 py-1 font-mono-num text-white">{blueScore}</span>
            <span className="text-slate-500">:</span>
            <span className="px-3 py-1 font-mono-num text-white">{redScore}</span>
            <span className="bg-red-600/85 px-3 py-1 text-white">RED</span>
          </div>

          {(winnerTeam || winnerName) && (
            <p className="text-xs text-amber-400 mt-1.5">
              الفائز: {winnerTeam === 'blue' ? 'الفريق الأزرق (BLUE)' : winnerTeam === 'red' ? 'الفريق الأحمر (RED)' : winnerName}
            </p>
          )}

          {(typeof rankDelta === 'number' || typeof passXpEarned === 'number') && (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
              {typeof rankDelta === 'number' && (
                <div
                  className={`inline-flex items-center gap-1.5 border px-3 py-1 font-mono-num ${
                    rankDelta >= 0
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                      : 'border-red-500/60 bg-red-500/15 text-red-300'
                  }`}
                >
                  <span>{rankDelta >= 0 ? `+${rankDelta}` : rankDelta} RP</span>
                  {rankInfo && (
                    <span className="text-white/90" dir="rtl">
                      · {rankInfo.tier.nameAr} ({rankInfo.rp})
                    </span>
                  )}
                </div>
              )}
              {typeof passXpEarned === 'number' && passXpEarned > 0 && (
                <div className="inline-flex items-center gap-1.5 border border-sky-400/60 bg-sky-500/15 px-3 py-1 font-mono-num text-sky-200">
                  <span>+{passXpEarned} PASS XP</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="overflow-x-auto mb-5">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-2 px-2">الترتيب</th>
                <th className="py-2 px-2">اللاعب</th>
                <th className="py-2 px-2">الفريق</th>
                <th className="py-2 px-2">القتل</th>
                <th className="py-2 px-2">الوفيات</th>
                <th className="py-2 px-2">الضرر</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p, idx) => (
                <tr
                  key={p.id}
                  className={`border-b border-slate-800/60 ${
                    p.id === selfId ? 'bg-amber-500/10 text-amber-200' : 'text-slate-200'
                  }`}
                >
                  <td className="py-2 px-2 font-mono-num font-bold">#{idx + 1}</td>
                  <td className="py-2 px-2 font-semibold">
                    {p.name} <span className="text-[11px] text-slate-400">({p.character})</span>
                  </td>
                  <td className="py-2 px-2 text-xs font-bold">
                    <span className={p.team === 'red' ? 'text-red-400' : 'text-sky-400'}>
                      {p.team === 'red' ? 'RED' : 'BLUE'}
                    </span>
                  </td>
                  <td className="py-2 px-2 font-mono-num">{p.kills}</td>
                  <td className="py-2 px-2 font-mono-num">{p.deaths}</td>
                  <td className="py-2 px-2 font-mono-num">{p.damage}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onLeave}
            className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:text-white cursor-pointer"
          >
            <Home className="h-4 w-4" />
            <span>القائمة الرئيسية</span>
          </button>

          <div className="flex items-center gap-2">
            {isHost ? (
              <>
                <button
                  onClick={onReturnLobby}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-white hover:border-amber-500/60 cursor-pointer"
                >
                  العودة للوبي
                </button>
                <button
                  onClick={onRematch}
                  className="flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>إعادة اللعب</span>
                </button>
              </>
            ) : (
              <span className="text-xs text-slate-400">بانتظار قرار مضيف الغرفة لإعادة اللعب...</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
