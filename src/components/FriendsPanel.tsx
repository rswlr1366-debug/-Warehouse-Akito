import { useState } from 'react';
import { ArrowRight, Check, Copy, Send, Trash2, UserMinus, UserPlus, Users, X } from 'lucide-react';
import type { FriendEntry, FriendRequestEntry, RoomState } from '../shared/gameData.ts';

interface FriendsPanelProps {
  myCode: string;
  friends: FriendEntry[];
  incomingRequests: FriendRequestEntry[];
  room: RoomState | null;
  selfId: string | null;
  statusMsg: { type: 'ok' | 'err'; text: string } | null;
  onSendRequest: (targetCode: string) => void;
  onRespondRequest: (fromCode: string, accept: boolean) => void;
  onInviteFriend: (targetCode: string) => void;
  onRemoveFriend: (targetCode: string) => void;
  onKickMember: (playerId: string) => void;
  onClearStatus: () => void;
  onClose: () => void;
}

const PAGE_BG = '/assets/aistudio/image_356bd9e7_f6f1f1df.jpg';

export function FriendsPanel({
  myCode,
  friends,
  incomingRequests,
  room,
  selfId,
  statusMsg,
  onSendRequest,
  onRespondRequest,
  onInviteFriend,
  onRemoveFriend,
  onKickMember,
  onClearStatus,
  onClose,
}: FriendsPanelProps) {
  const [targetCode, setTargetCode] = useState('');
  const [copied, setCopied] = useState(false);

  const isHost = room ? room.hostId === selfId : false;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(myCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = targetCode.trim().toUpperCase();
    if (cleaned.length < 4) return;
    onSendRequest(cleaned);
    setTargetCode('');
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
          <h1 className="text-base sm:text-lg font-extrabold text-white truncate">الأصدقاء والفريق</h1>
        </div>
        <Users className="h-5 w-5 text-[#f5cb00] shrink-0" />
      </header>

      <div className="flex-1 overflow-y-auto wc-scroll p-4 sm:p-6">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
          {/* My Player Code & Add Friend Form */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-[#f5cb00]/45 bg-[#101620]/90 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-400">كودك الخاص (شاركه مع أصدقائك)</div>
                <div className="font-mono-num text-2xl font-extrabold tracking-[0.22em] text-[#ffe047] mt-1" dir="ltr">
                  {myCode || '------'}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                disabled={!myCode}
                className="flex items-center gap-1.5 border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:border-[#f5cb00] hover:text-[#ffe047] cursor-pointer disabled:opacity-50"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="border border-white/15 bg-[#101620]/90 p-4 flex flex-col gap-2">
              <label className="text-xs text-slate-400">إرسال طلب صداقة بالكود</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={8}
                  value={targetCode}
                  onChange={(e) => {
                    setTargetCode(e.target.value.toUpperCase());
                    if (statusMsg) onClearStatus();
                  }}
                  placeholder="EX: K9P2A7"
                  className="flex-1 border border-white/20 bg-[#0b1017] px-3 py-2 font-mono-num text-sm tracking-widest text-white outline-none focus:border-[#f5cb00]"
                  dir="ltr"
                />
                <button
                  type="submit"
                  disabled={targetCode.trim().length < 4}
                  className="flex items-center gap-1.5 bg-[#f5cb00] px-4 py-2 text-xs font-black text-[#171102] hover:bg-[#ffdf38] disabled:opacity-45 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>إضافة</span>
                </button>
              </div>
            </form>
          </div>

          {statusMsg && (
            <div
              className={`border px-4 py-2.5 text-xs font-semibold flex items-center justify-between ${
                statusMsg.type === 'ok'
                  ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-300'
                  : 'border-red-500/45 bg-red-500/12 text-red-300'
              }`}
            >
              <span>{statusMsg.text}</span>
              <button type="button" onClick={onClearStatus} className="cursor-pointer opacity-75 hover:opacity-100" aria-label="إغلاق">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Incoming Friend Requests */}
          {incomingRequests.length > 0 && (
            <section>
              <h2 className="text-xs font-extrabold text-[#ffe047] mb-2.5">
                طلبات الصداقة الواردة ({incomingRequests.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {incomingRequests.map((req) => (
                  <div
                    key={req.fromCode}
                    className="flex items-center justify-between gap-2 border border-amber-400/45 bg-[#121923]/92 p-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="h-10 w-10 shrink-0 border border-white/20"
                        style={{ background: `linear-gradient(135deg, ${req.fromOutfit.primary} 50%, ${req.fromOutfit.accent} 50%)` }}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">{req.fromName}</div>
                        <div className="text-[11px] font-mono-num text-slate-400" dir="ltr">
                          {req.fromCharacter} · #{req.fromCode}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRespondRequest(req.fromCode, true)}
                        className="bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                      >
                        قبول
                      </button>
                      <button
                        type="button"
                        onClick={() => onRespondRequest(req.fromCode, false)}
                        className="border border-white/20 px-3 py-1.5 text-xs font-bold text-slate-300 hover:border-red-400 hover:text-red-300 cursor-pointer"
                      >
                        رفض
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Current Squad Members */}
          {room && room.players.length > 0 && (
            <section>
              <h2 className="text-xs font-extrabold text-sky-300 mb-2.5">
                أعضاء فريقك الحالي ({room.players.length}/{room.maxPlayers}) · كود الغرفة <span className="font-mono-num" dir="ltr">{room.code}</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {room.players.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 border px-3.5 py-2.5 ${
                      p.team === 'red' ? 'border-red-500/40 bg-red-950/25' : 'border-sky-500/40 bg-sky-950/25'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {p.name} {p.id === selfId ? '(أنت)' : ''}
                        </div>
                        <div className="text-[10px] text-slate-300">
                          {p.character} · {p.team === 'red' ? 'الفريق الأحمر' : 'الفريق الأزرق'}
                        </div>
                      </div>
                    </div>
                    {isHost && p.id !== selfId && (
                      <button
                        type="button"
                        onClick={() => onKickMember(p.id)}
                        className="flex items-center gap-1 border border-red-500/45 px-2.5 py-1 text-[10px] font-bold text-red-300 hover:bg-red-500/15 cursor-pointer shrink-0"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        <span>إخراج</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Friends List */}
          <section>
            <h2 className="text-xs font-extrabold text-slate-300 mb-2.5">قائمة الأصدقاء ({friends.length})</h2>
            {friends.length === 0 ? (
              <div className="border border-dashed border-white/20 bg-[#101620]/70 p-8 text-center text-xs text-slate-400">
                لا يوجد أصدقاء مضافون بعد. شارك كودك أعلاه أو أدخل كود صديقك لإضافته ودعوته للغرفة.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {friends.map((f) => (
                  <div
                    key={f.playerCode}
                    className="flex items-center justify-between gap-2 border border-white/15 bg-[#101620]/90 p-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="h-10 w-10 shrink-0 border border-white/20"
                        style={{ background: `linear-gradient(135deg, ${f.outfit.primary} 50%, ${f.outfit.accent} 50%)` }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{f.name}</div>
                        <div className="text-[10px] font-mono-num text-slate-400" dir="ltr">
                          #{f.playerCode} · {f.online ? 'متصل' : 'غير متصل'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onInviteFriend(f.playerCode)}
                        disabled={!f.online}
                        className="flex items-center gap-1 bg-sky-600 px-3 py-1.5 text-[10px] font-bold text-white hover:bg-sky-500 disabled:opacity-35 cursor-pointer"
                      >
                        <Send className="h-3 w-3" />
                        <span>دعوة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveFriend(f.playerCode)}
                        className="border border-white/15 p-1.5 text-slate-400 hover:border-red-400/60 hover:text-red-300 cursor-pointer"
                        title="إزالة صديق"
                        aria-label="إزالة صديق"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
