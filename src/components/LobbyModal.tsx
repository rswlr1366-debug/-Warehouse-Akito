import { useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Lock,
  LogOut,
  Play,
  Share2,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import type { FriendEntry, PlayerSummary, RoomState, TeamId } from '../shared/gameData.ts';
import { getCharacterAvatar } from '../shared/characterSkins.ts';

interface LobbyModalProps {
  room: RoomState;
  selfId: string | null;
  friends?: FriendEntry[];
  onInviteFriend?: (targetCode: string) => void;
  onToggleReady: () => void;
  onSwitchTeam: (team: TeamId) => void;
  onKickPlayer: (playerId: string) => void;
  onOpenFriends: () => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
  onOpenCharacter: () => void;
}

export function LobbyModal({
  room,
  selfId,
  friends = [],
  onInviteFriend,
  onToggleReady,
  onSwitchTeam,
  onKickPlayer,
  onOpenFriends,
  onStartMatch,
  onLeaveRoom,
  onOpenCharacter,
}: LobbyModalProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [invitedCodes, setInvitedCodes] = useState<string[]>([]);

  const me = room.players.find((p) => p.id === selfId);
  const isHost = me?.isHost ?? false;

  const blueTeam = room.players.filter((p) => p.team === 'blue');
  const redTeam = room.players.filter((p) => p.team === 'red');

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const copyInvite = async () => {
    try {
      const url = `${window.location.origin}${window.location.pathname}?room=${room.code}`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleQuickInvite = (code: string) => {
    onInviteFriend?.(code);
    setInvitedCodes((prev) => (prev.includes(code) ? prev : [...prev, code]));
    setTimeout(() => {
      setInvitedCodes((prev) => prev.filter((c) => c !== code));
    }, 4000);
  };

  const renderSlot = (team: TeamId, player: PlayerSummary | null, idx: number) => {
    const isBlue = team === 'blue';
    const accentBorder = isBlue ? 'border-sky-400/75' : 'border-red-400/75';
    const isMe = player?.id === selfId;

    if (!player) {
      const canJoinTeam = me && me.team !== team && (isBlue ? blueTeam.length < 2 : redTeam.length < 2);
      return (
        <button
          key={`empty-${team}-${idx}`}
          onClick={() => {
            if (canJoinTeam) onSwitchTeam(team);
            else onOpenFriends();
          }}
          className={`group relative h-[108px] sm:h-[132px] w-[108px] sm:w-[132px] flex flex-col items-center justify-center border border-white/15 bg-[#121922]/75 transition-colors cursor-pointer ${
            isBlue ? 'hover:border-sky-400 hover:bg-sky-950/35' : 'hover:border-red-400 hover:bg-red-950/35'
          }`}
        >
          {/* Minimal tactical operator silhouette */}
          <svg
            viewBox="0 0 64 64"
            className="h-12 w-12 sm:h-14 sm:w-14 text-slate-500/70 group-hover:text-slate-300 transition-colors"
            fill="currentColor"
            aria-hidden="true"
          >
            <circle cx="32" cy="19" r="10.5" />
            <path d="M12 56c0-11 9-19 20-19s20 8 20 19v2H12v-2z" />
          </svg>
          <span className="mt-1 text-[9px] sm:text-[10px] font-bold text-slate-400 group-hover:text-white">
            {canJoinTeam ? 'انتقال هنا' : '+ دعوة'}
          </span>
        </button>
      );
    }

    return (
      <div
        key={player.id}
        className={`relative h-[108px] sm:h-[132px] w-[108px] sm:w-[132px] flex flex-col overflow-hidden border-2 ${
          isMe ? 'border-amber-400' : accentBorder
        } bg-[#10161f] shadow-lg`}
      >
        {/* Character Portrait Background */}
        <div
          className="relative flex-1 min-h-0 flex items-end justify-center overflow-hidden"
          style={{
            background: `linear-gradient(160deg, ${player.outfit.primary}aa 0%, #0d131b 85%)`,
          }}
        >
          <img
            src={getCharacterAvatar(player.character, player.outfitSkinId)}
            alt={player.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-contain object-top"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />

          {/* Host Crown */}
          {player.isHost && (
            <span
              className="absolute top-1 left-1 flex h-5 w-5 items-center justify-center bg-black/75 border border-amber-400/70"
              title="قائد الغرفة"
            >
              <Crown className="h-3 w-3 text-amber-400" />
            </span>
          )}

          {/* Kick Button (host only) */}
          {isHost && !isMe && (
            <button
              onClick={() => onKickPlayer(player.id)}
              className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center bg-red-950/90 border border-red-400/70 text-red-300 hover:bg-red-700 hover:text-white cursor-pointer"
              title="إخراج من الغرفة"
            >
              <UserMinus className="h-3 w-3" />
            </button>
          )}

          {/* Ready State */}
          <div
            className={`absolute bottom-1 left-1 px-1.5 py-0.5 text-[8.5px] font-extrabold leading-none ${
              player.ready
                ? 'bg-emerald-600/95 text-white'
                : 'bg-slate-900/85 text-slate-300 border border-white/15'
            }`}
          >
            {player.ready ? 'READY' : 'WAIT'}
          </div>
          {isMe && (
            <div className="absolute bottom-1 right-1 bg-amber-400 px-1 py-0.5 text-[8px] font-extrabold text-slate-950 leading-none">
              أنت
            </div>
          )}
        </div>

        {/* Name Footer */}
        <div
          className={`px-1.5 py-1 border-t ${
            isBlue ? 'bg-sky-950/85 border-sky-400/35' : 'bg-red-950/85 border-red-400/35'
          } text-center`}
        >
          <div className="text-[10px] sm:text-[11px] font-extrabold text-white truncate">{player.name}</div>
          <div className="text-[8.5px] text-slate-300 leading-none mt-0.5 truncate">{player.character}</div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col select-none overflow-hidden text-white"
      style={{
        background:
          'linear-gradient(135deg, #1a2433 0%, #101722 45%, #1d161b 100%)',
      }}
      data-ui="true"
      dir="ltr"
    >
      {/* Subtle diagonal tactical background sheen (matches hqdefault_94c3cf30.jpg) */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, transparent, transparent 48px, rgba(255,255,255,0.03) 49px, rgba(255,255,255,0.03) 50px)',
        }}
      />

      {/* TOP HEADER BAR */}
      <div
        className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-5 h-11 sm:h-12 bg-[#0d121a]/90 border-b border-white/15 shrink-0"
        style={{
          paddingTop: 'max(0px, env(safe-area-inset-top, 0px))',
          paddingLeft: 'max(10px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(10px, env(safe-area-inset-right, 0px))',
        }}
      >
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="flex items-center gap-1.5 text-amber-400 shrink-0">
            <span className="h-5 w-1 bg-amber-400" />
            <span className="text-xs sm:text-sm font-extrabold tracking-wide uppercase text-white truncate">
              {room.name || 'غرفة خاصة'}
            </span>
          </div>
          {room.hasPassword && (
            <span className="flex items-center gap-1 text-[10px] font-bold text-amber-300" title="غرفة بكلمة مرور">
              <Lock className="h-3.5 w-3.5" />
            </span>
          )}
          <span className="hidden sm:inline text-[11px] text-slate-400 font-mono-num">
            · 2v2 ({room.players.length}/{room.maxPlayers})
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Room Code Copy */}
          <button
            onClick={copyCode}
            className="flex items-center gap-1.5 border border-amber-400/50 bg-[#0b0f14] px-2.5 py-1 text-xs font-mono-num font-bold text-amber-300 hover:border-amber-300 cursor-pointer"
            title="نسخ كود الغرفة"
          >
            <span className="text-[10px] text-slate-400 hidden sm:inline">الكود</span>
            <span className="tracking-widest">{room.code}</span>
            {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          </button>

          {/* Share Link */}
          <button
            onClick={copyInvite}
            className="hidden sm:flex items-center gap-1 border border-white/20 bg-[#131922] px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-amber-400 cursor-pointer"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Share2 className="h-3.5 w-3.5 text-amber-400" />}
            <span>{copiedLink ? 'تم النسخ' : 'مشاركة'}</span>
          </button>

          {/* Leave Room */}
          <button
            onClick={onLeaveRoom}
            className="flex items-center gap-1 border border-red-500/45 bg-red-950/50 px-2.5 py-1 text-[11px] font-bold text-red-200 hover:bg-red-700/70 hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">مغادرة</span>
          </button>
        </div>
      </div>

      {/* MAIN BODY: Left Match Specs | Center VS Teams Arena | Right INVITE Rail */}
      <div
        className="relative z-10 flex-1 min-h-0 flex overflow-hidden"
        style={{
          paddingLeft: 'max(0px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(0px, env(safe-area-inset-right, 0px))',
        }}
      >
        {/* LEFT COLUMN: Compact Match Specs (matches hqdefault_94c3cf30.jpg) */}
        <div className="hidden md:flex w-[158px] lg:w-[178px] shrink-0 flex-col justify-between bg-[#0c1118]/75 border-r border-white/10 p-3">
          <div className="flex flex-col gap-2" dir="rtl">
            <div className="bg-slate-200 text-[#111317] font-extrabold text-[11px] px-2.5 py-1.5">
              إعدادات المواجهة
            </div>
            <div className="border-b border-white/10 py-2">
              <div className="text-[10px] text-slate-400">الخريطة</div>
              <div className="text-xs font-bold text-white mt-0.5">المستودع الصناعي</div>
            </div>
            <div className="border-b border-white/10 py-2">
              <div className="text-[10px] text-slate-400">النظام</div>
              <div className="text-xs font-bold text-amber-300 mt-0.5 font-mono-num">2 ضد 2 (TDM)</div>
            </div>
            <div className="border-b border-white/10 py-2">
              <div className="text-[10px] text-slate-400">المنظور</div>
              <div className="text-xs font-bold text-sky-300 mt-0.5">
                {room.cameraMode === 'fps' ? 'شخص أول (FPS)' : 'شخص ثالث (TPS)'}
              </div>
            </div>
            <div className="py-1 text-[10px] text-slate-400 leading-relaxed">
              يمكن بدء اللعب بأي عدد (1v1 أو 1v2 أو 2v2).
            </div>
          </div>

          <button
            onClick={onOpenCharacter}
            className="w-full border border-white/25 bg-[#151c26] py-2 text-[11px] font-bold text-white hover:border-amber-400 hover:text-amber-300 cursor-pointer"
          >
            الشخصية والسلاح
          </button>
        </div>

        {/* CENTER: BLUE vs RED Split Arena (matches hqdefault_94c3cf30.jpg!) */}
        <div className="flex-1 min-w-0 flex flex-col justify-center items-center gap-2 sm:gap-3 px-2 sm:px-6 overflow-y-auto wc-scroll">
          {/* BLUE TEAM ROW */}
          <div className="flex flex-col items-center gap-1.5 w-full max-w-[460px]">
            <div className="w-full flex items-center justify-between px-1">
              <span className="text-[11px] sm:text-xs font-extrabold tracking-widest text-sky-300 uppercase">
                الفريق الأزرق · BLUE
              </span>
              <span className="font-mono-num text-[11px] text-sky-200 font-bold">{blueTeam.length}/2</span>
            </div>
            <div className="flex items-center justify-center gap-2.5 sm:gap-4">
              {renderSlot('blue', blueTeam[0] ?? null, 0)}
              {renderSlot('blue', blueTeam[1] ?? null, 1)}
            </div>
          </div>

          {/* SHARP BLUE-TO-RED DIVIDER WITH HEX VS EMBLEM */}
          <div className="relative flex items-center w-full max-w-[520px] py-1">
            <div className="flex-1 h-[3px] bg-gradient-to-r from-transparent via-sky-400 to-sky-300" />
            <div
              className="mx-3 flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center bg-[#0d1218] border-2 border-white/40 font-extrabold text-sm sm:text-base tracking-wider text-white"
              style={{
                clipPath: 'polygon(25% 5%, 75% 5%, 98% 50%, 75% 95%, 25% 95%, 2% 50%)',
              }}
            >
              VS
            </div>
            <div className="flex-1 h-[3px] bg-gradient-to-l from-transparent via-red-500 to-red-400" />
          </div>

          {/* RED TEAM ROW */}
          <div className="flex flex-col items-center gap-1.5 w-full max-w-[460px]">
            <div className="flex items-center justify-center gap-2.5 sm:gap-4">
              {renderSlot('red', redTeam[0] ?? null, 0)}
              {renderSlot('red', redTeam[1] ?? null, 1)}
            </div>
            <div className="w-full flex items-center justify-between px-1">
              <span className="text-[11px] sm:text-xs font-extrabold tracking-widest text-red-400 uppercase">
                الفريق الأحمر · RED
              </span>
              <span className="font-mono-num text-[11px] text-red-300 font-bold">{redTeam.length}/2</span>
            </div>
          </div>
        </div>

        {/* RIGHT: Compact INVITE Rail (matches hqdefault_94c3cf30.jpg!) */}
        <div className="hidden sm:flex w-[112px] lg:w-[138px] shrink-0 flex-col bg-[#0c1118]/80 border-l border-white/15 p-2 gap-2">
          <button
            onClick={onOpenFriends}
            className="w-full flex items-center justify-center gap-1 bg-amber-400/15 border border-amber-400/55 py-1.5 text-[11px] font-extrabold text-amber-300 hover:bg-amber-400/25 cursor-pointer"
          >
            <Users className="h-3.5 w-3.5" />
            <span>دعوة</span>
          </button>

          <div className="flex-1 overflow-y-auto wc-scroll flex flex-col gap-1.5">
            {friends.length === 0 ? (
              <div className="text-center text-[10px] text-slate-500 py-4 leading-relaxed">
                أضف أصدقاء لدعوتهم مباشرة
              </div>
            ) : (
              friends.slice(0, 6).map((f) => {
                const sent = invitedCodes.includes(f.playerCode);
                return (
                  <button
                    key={f.playerCode}
                    onClick={() => handleQuickInvite(f.playerCode)}
                    disabled={!f.online || sent}
                    className={`w-full border p-1.5 flex flex-col items-center gap-1 text-center transition-colors ${
                      f.online
                        ? 'border-white/20 bg-[#141c27] hover:border-amber-400 cursor-pointer'
                        : 'border-white/5 bg-[#0f141b] opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div
                      className="h-8 w-8 border border-white/20 flex items-center justify-center"
                      style={{ background: `linear-gradient(135deg, ${f.outfit.primary}, ${f.outfit.secondary})` }}
                    >
                      <UserPlus className="h-4 w-4 text-white/90" />
                    </div>
                    <span className="text-[9.5px] font-bold text-white truncate w-full">{f.name}</span>
                    <span
                      className={`w-full py-0.5 text-[8px] font-extrabold leading-none ${
                        sent
                          ? 'bg-emerald-600 text-white'
                          : f.online
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                            : 'bg-slate-900 text-slate-500'
                      }`}
                    >
                      {sent ? 'تمت الدعوة' : f.online ? 'متصل' : 'غير متصل'}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM ACTION BAR (Golden READY / START button on right, matching hqdefault_94c3cf30.jpg!) */}
      <div
        className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-5 h-13 sm:h-14 bg-[#0d121a]/92 border-t border-white/15 shrink-0"
        style={{
          paddingBottom: 'max(0px, env(safe-area-inset-bottom, 0px))',
          paddingLeft: 'max(10px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(10px, env(safe-area-inset-right, 0px))',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onOpenFriends}
            className="sm:hidden flex items-center gap-1 border border-sky-400/50 bg-sky-950/50 px-2.5 py-2 text-[11px] font-bold text-sky-200 cursor-pointer"
          >
            <Users className="h-3.5 w-3.5" />
            <span>دعوة</span>
          </button>
          <button
            onClick={onOpenCharacter}
            className="md:hidden border border-white/25 bg-[#151c26] px-2.5 py-2 text-[11px] font-bold text-white cursor-pointer"
          >
            الشخصية
          </button>
          <div className="hidden md:flex items-center gap-2 text-xs text-slate-300 font-mono-num">
            <span className="text-sky-300 font-bold">{blueTeam.length}</span>
            <span className="text-slate-500">vs</span>
            <span className="text-red-400 font-bold">{redTeam.length}</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300">المستودع الصناعي</span>
          </div>
        </div>

        {/* Bright Golden Yellow READY / START CTA */}
        {isHost ? (
          <button
            onClick={onStartMatch}
            className="flex items-center gap-2 bg-gradient-to-b from-[#fae04f] via-[#f0bc25] to-[#d99313] border border-[#fff2a6] px-6 sm:px-10 py-2.5 text-sm sm:text-base font-extrabold text-[#1c1302] hover:brightness-110 transition cursor-pointer shadow-lg shrink-0 whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-[#1c1302]" />
            <span>ابدأ المباراة</span>
          </button>
        ) : (
          <button
            onClick={onToggleReady}
            className={`flex items-center gap-2 px-6 sm:px-10 py-2.5 text-sm sm:text-base font-extrabold transition cursor-pointer shadow-lg shrink-0 whitespace-nowrap border ${
              me?.ready
                ? 'bg-emerald-600 border-emerald-300 text-white hover:bg-emerald-500'
                : 'bg-gradient-to-b from-[#fae04f] via-[#f0bc25] to-[#d99313] border-[#fff2a6] text-[#1c1302] hover:brightness-110'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{me?.ready ? 'جاهز' : 'استعد'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
