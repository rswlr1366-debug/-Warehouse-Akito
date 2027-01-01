import { useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  ChevronLeft,
  ClipboardList,
  Cloud,
  Crosshair,
  Crown,
  Gift,
  KeyRound,
  Lock,
  LockOpen,
  LogOut,
  Plus,
  Settings,
  Shield,
  ShoppingCart,
  Trophy,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import type { CameraMode, PlayerProfile } from '../shared/gameData.ts';
import { getCharacterAvatar } from '../shared/characterSkins.ts';
import { computeRankInfo } from '../shared/cratesAndPass.ts';
import {
  CoinBadgeIcon,
  UcBadgeIcon,
} from './TacticalIcons.tsx';

export type MainMenuPanel =
  | 'character'
  | 'inventory'
  | 'settings'
  | 'profile'
  | 'shop'
  | 'missions'
  | 'drive'
  | 'friends'
  | 'crates'
  | 'pass'
  | 'loadout'
  | 'rank';

interface MainMenuProps {
  profile: PlayerProfile;
  connected: boolean;
  coins: number;
  uc: number;
  level: number;
  rankPoints?: number;
  passLevel?: number;
  signedIn: boolean;
  userPhotoUrl: string | null;
  pendingRequestsCount: number;
  error: string | null;
  onQuickPlay: () => void;
  onCreateRoom: (opts?: { roomName?: string; cameraMode?: CameraMode; password?: string }) => void;
  onJoinRoom: (code: string, password?: string) => void;
  onOpenPanel: (panel: MainMenuPanel) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onClearError: () => void;
}

const ARMORY_BG = '/assets/aistudio/image_356bd9e7_f6f1f1df.jpg';
const PASS_CARD_BG = '/assets/aistudio/image_47eca80b_0b7467b1.jpg';
const WAREHOUSE_BG = '/assets/aistudio/_______6__f633e8ec.jpeg';

/**
 * Main Menu matching the user's attached reference lobby layout:
 * - Top-Left: Profile badge + vertical Squad/Friends & Cloud stack
 * - Top-Right: Economy bar (Coins + AK) + Featured Golden AKITO PASS / Crates / Shop card + Events/Missions card
 * - Bottom-Left: Mode selector card + bright yellow انطلاق button
 * - Bottom-Right: Sleek horizontal navigation dock
 * - Center: Wide open showcase of the photorealistic character in the snowy hangar
 * - Zero emojis; only existing app features; Create/Join Room open as full dedicated pages.
 */
export function MainMenu({
  profile,
  connected,
  coins,
  uc,
  level,
  rankPoints = 1000,
  passLevel = 1,
  signedIn,
  userPhotoUrl,
  pendingRequestsCount,
  error,
  onQuickPlay,
  onCreateRoom,
  onJoinRoom,
  onOpenPanel,
  onSignIn,
  onSignOut,
  onClearError,
}: MainMenuProps) {
  const [roomPage, setRoomPage] = useState<'none' | 'select' | 'create' | 'join'>('none');
  const [joinCode, setJoinCode] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [roomNameDraft, setRoomNameDraft] = useState('');
  const [roomCameraDraft, setRoomCameraDraft] = useState<CameraMode>('tps');
  const [roomLocked, setRoomLocked] = useState(false);
  const [roomPasswordDraft, setRoomPasswordDraft] = useState('');

  const rankInfo = computeRankInfo(rankPoints);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length < 4) return;
    setRoomPage('none');
    onJoinRoom(cleaned, joinPassword.trim() || undefined);
    setJoinPassword('');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRoomPage('none');
    onCreateRoom({
      roomName: roomNameDraft.trim() || `غرفة ${profile.name}`,
      cameraMode: roomCameraDraft,
      password: roomLocked ? roomPasswordDraft.trim() : '',
    });
    setRoomPasswordDraft('');
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between wc-safe-pad sm:p-3 [@media(max-height:500px)]:py-2 [@media(max-height:500px)]:px-3 select-none"
      data-ui="true"
      dir="ltr"
    >
      {/* Top Row: Left Profile Card + Right Currencies & Google Auth */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Profile Card + Vertical Squad/Utility Column */}
        <div className="flex flex-col gap-2 items-start">
          <button
            type="button"
            onClick={() => onOpenPanel('profile')}
            className="pointer-events-auto flex items-center gap-2 border border-white/25 bg-[#0c121a]/82 px-2 py-1.5 text-left hover:border-amber-300 transition-colors cursor-pointer min-w-[162px] sm:min-w-[208px]"
          >
            <div className="relative h-9 w-9 sm:h-11 sm:w-11 [@media(max-height:500px)]:h-8 [@media(max-height:500px)]:w-8 shrink-0 overflow-hidden border border-[#f5cb00] bg-[#161c26]">
              <img
                src={userPhotoUrl || getCharacterAvatar(profile.character, profile.equippedOutfitSkin)}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-top"
              />
              <span className="absolute bottom-0 right-0 bg-black/80 px-1 font-mono-num text-[8px] font-bold text-white leading-tight">
                {level}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs sm:text-sm font-extrabold text-white leading-tight">
                {profile.name}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-mono-num leading-none">
                <span style={{ color: rankInfo.tier.color }} dir="rtl">{rankInfo.tier.nameAr}</span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-200">{rankInfo.rp} RP</span>
              </div>
            </div>
          </button>

          {/* Left Vertical Column matching reference squad bar (only real features!) */}
          <div className="pointer-events-auto flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => onOpenPanel('friends')}
              className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center border border-white/25 bg-[#0c121a]/78 text-slate-100 hover:border-[#f5cb00] hover:text-[#f5cb00] transition-colors cursor-pointer"
              title="الأصدقاء والفريق"
              aria-label="الأصدقاء والفريق"
            >
              <Users className="h-4.5 w-4.5" />
              {pendingRequestsCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center bg-red-600 px-1 font-mono-num text-[9px] font-bold text-white">
                  {pendingRequestsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setRoomPage('select')}
              className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center border border-amber-400/55 bg-[#f5cb00]/90 text-[#1b1202] hover:brightness-110 transition cursor-pointer"
              title="إنشاء أو دخول غرفة"
              aria-label="إنشاء أو دخول غرفة"
            >
              <KeyRound className="h-4.5 w-4.5" />
            </button>

            <button
              type="button"
              onClick={() => onOpenPanel('drive')}
              className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center border border-white/25 bg-[#0c121a]/78 text-sky-300 hover:border-sky-400 transition-colors cursor-pointer"
              title="مخزن Google Drive"
              aria-label="مخزن Google Drive"
            >
              <Cloud className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Top-Right: Economy Bar + Featured Golden AKITO PASS Card + Events/Missions Card */}
        <div className="flex flex-col items-end gap-2">
          {/* Currency & Account Row */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            <div className="flex items-center gap-2 sm:gap-3 border border-white/25 bg-[#0c121a]/82 px-2.5 sm:px-3 py-1 sm:py-1.5">
              <div className="flex items-center gap-1 font-mono-num text-xs sm:text-sm font-bold text-white">
                <CoinBadgeIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span>{coins.toLocaleString()}</span>
              </div>
              <span className="h-3.5 w-[1px] bg-white/20" />
              <div className="flex items-center gap-1 font-mono-num text-xs sm:text-sm font-bold text-[#ffe047]">
                <UcBadgeIcon className="h-3.5 w-5 sm:h-4 sm:w-6" />
                <span>{uc.toLocaleString()}</span>
              </div>
              <button
                type="button"
                onClick={() => onOpenPanel('shop')}
                className="flex h-5 w-5 items-center justify-center border border-white/30 bg-white/10 text-white hover:border-[#f5cb00] hover:text-[#f5cb00] cursor-pointer"
                title="المتجر"
                aria-label="فتح المتجر"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            {signedIn ? (
              <button
                type="button"
                onClick={onSignOut}
                className="flex h-8 sm:h-9 items-center gap-1 border border-white/25 bg-[#0c121a]/82 px-2 text-[10px] sm:text-xs font-bold text-slate-200 hover:border-red-400 hover:text-red-300 transition-colors cursor-pointer whitespace-nowrap"
                title="تسجيل الخروج"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">خروج</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="flex h-8 sm:h-9 items-center border border-white/70 bg-white px-2.5 text-[10px] sm:text-xs font-extrabold text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                دخول Google
              </button>
            )}
          </div>

          {/* Right Featured Golden Block (Exact PUBG Mobile Reference: Banner + Yellow Crates/Shop Bar) */}
          <div className="pointer-events-auto flex flex-col w-[142px] sm:w-[178px] shadow-2xl border border-[#f5cb00]/80 overflow-hidden bg-[#111419]">
            <button
              type="button"
              onClick={() => onOpenPanel('pass')}
              className="relative h-[74px] sm:h-[96px] [@media(max-height:500px)]:h-[60px] w-full overflow-hidden text-right cursor-pointer group"
            >
              <img
                src={PASS_CARD_BG}
                alt="AKITO PASS"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/25" />
              <div className="relative z-10 flex h-full flex-col justify-between p-2">
                <div className="flex items-center justify-between">
                  <Crown className="h-4 w-4 text-[#ffe047]" />
                  <span className="font-mono-num text-[9px] font-bold text-[#ffe047]">
                    LV.{passLevel}/50
                  </span>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <ChevronLeft className="h-3.5 w-3.5 text-[#ffe047]" />
                  <span className="text-[11px] sm:text-xs font-black tracking-wide text-white">
                    AKITO PASS
                  </span>
                </div>
              </div>
            </button>

            {/* Bright Yellow Crates | Shop Split Action Strip */}
            <div className="grid grid-cols-2 divide-x divide-[#8f6c00]/45 bg-[#f5cb00] text-[#171102]">
              <button
                type="button"
                onClick={() => onOpenPanel('crates')}
                className="flex flex-col items-center justify-center gap-0.5 py-2 [@media(max-height:500px)]:py-1.5 hover:bg-[#ffdf38] transition-colors cursor-pointer"
                title="الصناديق"
                aria-label="الصناديق"
              >
                <Gift className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                <span className="text-[9px] sm:text-[10px] font-black leading-none">الصناديق</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenPanel('shop')}
                className="flex flex-col items-center justify-center gap-0.5 py-2 [@media(max-height:500px)]:py-1.5 hover:bg-[#ffdf38] transition-colors cursor-pointer"
                title="المتجر"
                aria-label="المتجر"
              >
                <ShoppingCart className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                <span className="text-[9px] sm:text-[10px] font-black leading-none">المتجر</span>
              </button>
            </div>
          </div>

          {/* Crisp Secondary Events / Missions Card matching reference white "الفعاليات" box */}
          <button
            type="button"
            onClick={() => onOpenPanel('missions')}
            className="pointer-events-auto flex items-center justify-between gap-2 w-[142px] sm:w-[178px] border border-white/75 bg-white/92 px-3 py-2 [@media(max-height:500px)]:py-1.5 text-[#14171c] hover:bg-white transition-colors cursor-pointer shadow-lg"
            dir="rtl"
          >
            <div className="flex items-center gap-2 min-w-0">
              <ClipboardList className="h-4 w-4 text-[#b45309] shrink-0" />
              <span className="text-xs sm:text-sm font-extrabold truncate">المهام والفعاليات</span>
            </div>
          </button>
        </div>
      </div>

      {/* Bottom Row: Left Mode Selector + Bright Yellow انطلاق | Right Horizontal Nav Dock */}
      <div className="flex items-end justify-between gap-2">
        {/* Bottom-Left: Error Notice + Mode Card + Iconic Bright Yellow انطلاق */}
        <div className="pointer-events-auto flex flex-col gap-1.5 w-[166px] sm:w-[218px] lg:w-[242px] shrink-0">
          {error && (
            <div className="flex items-center justify-between gap-2 border border-red-500/70 bg-[#1a0d0f]/92 px-2.5 py-1.5 text-[10px] sm:text-xs text-red-200" dir="rtl">
              <span className="truncate">{error}</span>
              <button type="button" onClick={onClearError} className="text-red-300 hover:text-white cursor-pointer shrink-0" aria-label="إغلاق">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Compact Mode Card (clicking opens full-screen Room Select / Create / Join page) */}
          <button
            type="button"
            onClick={() => setRoomPage('select')}
            className="relative flex flex-col justify-end overflow-hidden border border-white/35 bg-[#101620] h-[54px] sm:h-[68px] [@media(max-height:500px)]:h-[46px] px-2.5 py-1.5 text-right hover:border-[#f5cb00] transition-colors cursor-pointer"
          >
            <img
              src={WAREHOUSE_BG}
              alt="المستودع الصناعي"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/20" />
            <div className="relative z-10 flex items-end justify-between gap-1" dir="rtl">
              <div className="min-w-0">
                <div className="text-[11px] sm:text-xs font-extrabold text-white truncate">
                  المستودع · مصنّف 2 ضد 2
                </div>
                <div className="text-[9px] font-mono-num text-[#ffe047]" dir="ltr">
                  {connected ? 'ONLINE · TPS / FPS' : 'CONNECTING...'}
                </div>
              </div>
              <ChevronLeft className="h-4 w-4 text-white/90 shrink-0" />
            </div>
          </button>

          {/* Iconic Bright Yellow انطلاق Start Button */}
          <button
            type="button"
            onClick={onQuickPlay}
            disabled={!connected}
            className="flex w-full items-center justify-center border border-[#fff2a0] bg-gradient-to-b from-[#ffe426] via-[#f5cb00] to-[#d9a400] py-2 sm:py-3 [@media(max-height:500px)]:py-1.5 text-[#181102] hover:brightness-110 disabled:opacity-50 transition cursor-pointer shadow-xl"
          >
            <span className="text-xl sm:text-2xl [@media(max-height:500px)]:text-lg font-black tracking-wide leading-none">
              انطلاق
            </span>
          </button>
        </div>

        {/* Bottom-Right: Sleek Horizontal Navigation Dock matching reference screenshot */}
        <div
          className="pointer-events-auto flex items-center divide-x divide-x-reverse divide-white/15 overflow-x-auto max-w-[calc(100vw-192px)] sm:max-w-none border border-white/25 bg-[#0c121a]/86"
          dir="rtl"
        >
          <button
            type="button"
            onClick={() => onOpenPanel('inventory')}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 sm:py-2.5 [@media(max-height:500px)]:py-1.5 text-[10px] sm:text-xs font-extrabold text-white hover:bg-[#f5cb00]/20 hover:text-[#ffe047] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Briefcase className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-200" />
            <span>المخزون</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('loadout')}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 sm:py-2.5 [@media(max-height:500px)]:py-1.5 text-[10px] sm:text-xs font-extrabold text-white hover:bg-[#f5cb00]/20 hover:text-[#ffe047] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Crosshair className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-sky-300" />
            <span>العتاد</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('character')}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 sm:py-2.5 [@media(max-height:500px)]:py-1.5 text-[10px] sm:text-xs font-extrabold text-white hover:bg-[#f5cb00]/20 hover:text-[#ffe047] transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-300" />
            <span>الشخصيات</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('rank')}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 sm:py-2.5 [@media(max-height:500px)]:py-1.5 text-[10px] sm:text-xs font-extrabold text-white hover:bg-[#f5cb00]/20 hover:text-[#ffe047] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4" style={{ color: rankInfo.tier.color }} />
            <span>الموسم</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('missions')}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 sm:py-2.5 [@media(max-height:500px)]:py-1.5 text-[10px] sm:text-xs font-extrabold text-white hover:bg-[#f5cb00]/20 hover:text-[#ffe047] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ClipboardList className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-300" />
            <span>المهام</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenPanel('settings')}
            className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 sm:py-2.5 [@media(max-height:500px)]:py-1.5 text-[10px] sm:text-xs font-extrabold text-white hover:bg-[#f5cb00]/20 hover:text-[#ffe047] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Settings className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-200" />
            <span>الإعدادات</span>
          </button>
        </div>
      </div>

      {/* Dedicated Full-Screen Room Selection Page */}
      {roomPage === 'select' && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex flex-col overflow-hidden text-white"
          dir="rtl"
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(10,14,20,0.88) 0%, rgba(10,14,20,0.78) 50%, rgba(10,14,20,0.92) 100%), url(${ARMORY_BG})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <header className="flex items-center justify-between gap-4 border-b border-white/15 bg-black/55 px-4 sm:px-8 h-14 shrink-0">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setRoomPage('none')}
                className="flex items-center gap-1.5 border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:border-[#f5cb00] hover:text-[#ffe047] cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
                <span>عودة</span>
              </button>
              <h1 className="text-base sm:text-lg font-extrabold text-white">الغرف والمباريات الخاصة</h1>
            </div>
            <Shield className="h-5 w-5 text-[#f5cb00]" />
          </header>

          <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex items-center justify-center">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-5xl">
              <button
                type="button"
                onClick={() => {
                  setRoomPage('none');
                  onQuickPlay();
                }}
                disabled={!connected}
                className="group relative flex flex-col justify-between overflow-hidden border border-[#f5cb00]/75 bg-[#111722]/90 p-5 text-right min-h-[200px] hover:border-[#ffe047] transition cursor-pointer disabled:opacity-50"
              >
                <img
                  src={WAREHOUSE_BG}
                  alt="مباراة سريعة"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover opacity-35 group-hover:opacity-45 transition-opacity"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/30" />
                <div className="relative z-10 text-xs font-bold text-[#ffe047]">مصنّف 2 ضد 2</div>
                <div className="relative z-10">
                  <div className="text-2xl font-black text-white">انطلاق سريع</div>
                  <p className="mt-1 text-xs text-slate-300">دخول فوري إلى مواجهة المستودع الصناعي مع لاعبين حقيقيين</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRoomNameDraft(`غرفة ${profile.name}`);
                  setRoomPage('create');
                }}
                disabled={!connected}
                className="flex flex-col justify-between border border-white/25 bg-[#111722]/90 p-5 text-right min-h-[200px] hover:border-[#f5cb00] transition cursor-pointer disabled:opacity-50"
              >
                <Shield className="h-8 w-8 text-[#f5cb00]" />
                <div>
                  <div className="text-xl font-black text-white">إنشاء غرفة خاصة</div>
                  <p className="mt-1 text-xs text-slate-300">تحكم باسم الغرفة والمنظور (TPS أو FPS) وكلمة المرور لدعوة أصدقائك</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRoomPage('join')}
                disabled={!connected}
                className="flex flex-col justify-between border border-white/25 bg-[#111722]/90 p-5 text-right min-h-[200px] hover:border-[#f5cb00] transition cursor-pointer disabled:opacity-50"
              >
                <KeyRound className="h-8 w-8 text-sky-400" />
                <div>
                  <div className="text-xl font-black text-white">انضمام بكود الغرفة</div>
                  <p className="mt-1 text-xs text-slate-300">أدخل كود الغرفة المرسل من صديقك وانضم مباشرة للفريق</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Full-Screen Create Room Page */}
      {roomPage === 'create' && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex flex-col overflow-hidden text-white"
          dir="rtl"
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(10,14,20,0.9) 0%, rgba(10,14,20,0.82) 100%), url(${ARMORY_BG})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <header className="flex items-center justify-between gap-4 border-b border-white/15 bg-black/55 px-4 sm:px-8 h-14 shrink-0">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setRoomPage('select')}
                className="flex items-center gap-1.5 border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:border-[#f5cb00] hover:text-[#ffe047] cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
                <span>عودة</span>
              </button>
              <h1 className="text-base sm:text-lg font-extrabold text-white">إنشاء غرفة خاصة</h1>
            </div>
          </header>

          <form onSubmit={handleCreateSubmit} className="flex-1 overflow-y-auto p-4 sm:p-8 flex items-center justify-center">
            <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-6 w-full max-w-4xl border border-white/20 bg-[#121822]/92 p-5 sm:p-7">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-300">اسم الغرفة</label>
                  <input
                    type="text"
                    maxLength={24}
                    value={roomNameDraft}
                    onChange={(e) => setRoomNameDraft(e.target.value)}
                    placeholder={`غرفة ${profile.name}`}
                    className="bg-[#0b1017] border border-white/25 px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-[#f5cb00]"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-slate-300">منظور الكاميرا</span>
                  <div className="grid grid-cols-2 border border-white/25 bg-[#0b1017]">
                    <button
                      type="button"
                      onClick={() => setRoomCameraDraft('tps')}
                      className={`py-2.5 text-xs font-extrabold cursor-pointer transition-colors ${
                        roomCameraDraft === 'tps' ? 'bg-[#f5cb00] text-[#171102]' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      الشخص الثالث (TPS)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoomCameraDraft('fps')}
                      className={`py-2.5 text-xs font-extrabold cursor-pointer transition-colors ${
                        roomCameraDraft === 'fps' ? 'bg-[#f5cb00] text-[#171102]' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      الشخص الأول (FPS)
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-slate-300">كلمة المرور</span>
                  <div className="flex items-center gap-2">
                    <div className="grid grid-cols-2 border border-white/25 bg-[#0b1017] shrink-0">
                      <button
                        type="button"
                        onClick={() => setRoomLocked(false)}
                        className={`px-3 py-2.5 cursor-pointer ${!roomLocked ? 'bg-[#f5cb00] text-[#171102]' : 'text-slate-300'}`}
                        title="بدون كلمة مرور"
                      >
                        <LockOpen className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRoomLocked(true)}
                        className={`px-3 py-2.5 cursor-pointer ${roomLocked ? 'bg-[#f5cb00] text-[#171102]' : 'text-slate-300'}`}
                        title="تفعيل كلمة المرور"
                      >
                        <Lock className="h-4 w-4" />
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={12}
                      disabled={!roomLocked}
                      value={roomPasswordDraft}
                      onChange={(e) => setRoomPasswordDraft(e.target.value)}
                      placeholder={roomLocked ? 'أدخل كلمة المرور...' : 'مفتوحة للجميع'}
                      className="flex-1 min-w-0 bg-[#0b1017] border border-white/25 px-3 py-2.5 text-xs text-white outline-none disabled:opacity-50 focus:border-[#f5cb00]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="mt-2 w-full py-3 bg-gradient-to-b from-[#ffe426] via-[#f5cb00] to-[#d9a400] border border-[#fff2a0] text-sm font-black text-[#181102] hover:brightness-110 cursor-pointer"
                >
                  تأكيد وإنشاء الغرفة
                </button>
              </div>

              <div className="relative min-h-[200px] border border-[#f5cb00]/70 overflow-hidden bg-[#181d24]">
                <img
                  src={WAREHOUSE_BG}
                  alt="المستودع الصناعي"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                <div className="absolute bottom-3 right-3 left-3">
                  <div className="text-sm font-extrabold text-white">المستودع الصناعي</div>
                  <div className="text-xs text-[#ffe047] font-mono-num">2v2 · حتى 4 لاعبين</div>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Dedicated Full-Screen Join Room Page */}
      {roomPage === 'join' && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex flex-col overflow-hidden text-white"
          dir="rtl"
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(10,14,20,0.9) 0%, rgba(10,14,20,0.82) 100%), url(${ARMORY_BG})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <header className="flex items-center justify-between gap-4 border-b border-white/15 bg-black/55 px-4 sm:px-8 h-14 shrink-0">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setRoomPage('select')}
                className="flex items-center gap-1.5 border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:border-[#f5cb00] hover:text-[#ffe047] cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
                <span>عودة</span>
              </button>
              <h1 className="text-base sm:text-lg font-extrabold text-white">الدخول إلى غرفة خاصة</h1>
            </div>
          </header>

          <form onSubmit={handleJoin} className="flex-1 flex items-center justify-center p-4 sm:p-8">
            <div className="w-full max-w-md border border-white/20 bg-[#121822]/92 p-6 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-[#ffe047]">
                <KeyRound className="h-5 w-5" />
                <span className="text-sm font-extrabold">أدخل كود الغرفة</span>
              </div>

              <input
                type="text"
                maxLength={8}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="EX: A7K9P2"
                className="w-full bg-[#0b1017] border border-white/25 px-4 py-3 text-center font-mono-num text-xl font-extrabold tracking-[0.22em] text-white outline-none focus:border-[#f5cb00]"
                dir="ltr"
                autoFocus
              />

              <input
                type="password"
                maxLength={16}
                value={joinPassword}
                onChange={(e) => setJoinPassword(e.target.value)}
                placeholder="كلمة المرور (فقط إذا كانت الغرفة مقفلة)"
                className="w-full bg-[#0b1017] border border-white/25 px-4 py-2.5 text-center text-xs font-bold text-white outline-none focus:border-[#f5cb00]"
              />

              <button
                type="submit"
                disabled={joinCode.trim().length < 4}
                className="w-full py-3 bg-gradient-to-b from-[#ffe426] via-[#f5cb00] to-[#d9a400] border border-[#fff2a0] text-sm font-black text-[#181102] hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                دخول الغرفة
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
