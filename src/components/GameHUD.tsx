import { Eye, LogOut, Settings, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { GameConfirmDialog } from './GameConfirmDialog.tsx';
import {
  HEALS,
  RARITIES,
  SCOPES,
  WEAPONS,
  type GameSettings,
  type InventoryState,
  type KillFeedItem,
  type RoomState,
  type WeaponId,
} from '../shared/gameData.ts';
import { MAP_HALF_D, MAP_HALF_W } from '../shared/warehouseMap.ts';
import { getWeaponSkin } from '../shared/weaponSkins.ts';
import type { HudSnapshot } from '../game/engine.ts';
import { GrenadeOutlineIcon, LootItemThumb, WeaponSilhouette } from './TacticalIcons.tsx';

interface GameHUDProps {
  hud: HudSnapshot;
  inv: InventoryState;
  equippedSkins?: Partial<Record<WeaponId, string>>;
  equippedHelmetSkin?: string;
  equippedBackpackSkin?: string;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  alive: boolean;
  room: RoomState | null;
  killFeed: KillFeedItem[];
  healProgress: number;
  isMobileMode: boolean;
  muted: boolean;
  crosshairColor?: string;
  crosshairStyle?: 'cross' | 'open' | 'circle' | 'dot';
  mobileButtons?: GameSettings['mobileButtons'];
  waypoint?: { x: number; z: number } | null;
  onToggleMute: () => void;
  onPickup: () => void;
  onPickupById: (lootId: string) => void;
  onSwitchSlot: (slot: 'primary' | 'secondary' | 'pistol') => void;
  onThrowGrenade: () => void;
  onCycleGrenade: () => void;
  onUseHeal: () => void;
  onToggleCamera: () => void;
  onOpenInventory: () => void;
  onOpenMap?: () => void;
  onOpenSettings: () => void;
  onLeaveMatch: () => void;
  onRequestLock: () => void;
}

const COMPASS_POINTS = [
  { deg: 0, label: 'N' },
  { deg: 45, label: 'NE' },
  { deg: 90, label: 'E' },
  { deg: 135, label: 'SE' },
  { deg: 180, label: 'S' },
  { deg: 225, label: 'SW' },
  { deg: 270, label: 'W' },
  { deg: 315, label: 'NW' },
];

const SQUAD_COLORS = ['#facc15', '#f97316', '#38bdf8', '#22c55e', '#a78bfa'];

export function GameHUD({
  hud,
  inv,
  equippedSkins,
  equippedHelmetSkin,
  equippedBackpackSkin,
  hp,
  maxHp,
  armor,
  maxArmor,
  alive,
  room,
  killFeed,
  healProgress,
  isMobileMode,
  muted,
  crosshairColor = '#ffffff',
  crosshairStyle = 'cross',
  mobileButtons,
  waypoint = null,
  onToggleMute,
  onPickup,
  onPickupById,
  onSwitchSlot,
  onThrowGrenade,
  onCycleGrenade,
  onUseHeal,
  onToggleCamera,
  onOpenInventory,
  onOpenMap,
  onOpenSettings,
  onLeaveMatch,
  onRequestLock,
}: GameHUDProps) {
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const activeSlotObj = inv[inv.activeSlot];
  const weaponDef = WEAPONS[hud.activeWeapon];
  const reserveAmmo = inv.ammo[weaponDef.ammoType] ?? 0;

  const mins = String(Math.floor((room?.timeRemaining ?? 0) / 60)).padStart(2, '0');
  const secs = String((room?.timeRemaining ?? 0) % 60).padStart(2, '0');

  const heading = ((Math.round((-hud.playerPos.yaw * 180) / Math.PI) % 360) + 360) % 360;
  const yawDeg = (-hud.playerPos.yaw * 180) / Math.PI;
  const waypointDeg = waypoint
    ? ((Math.atan2(waypoint.x - hud.playerPos.x, -(waypoint.z - hud.playerPos.z)) * 180) / Math.PI + 360) % 360
    : null;

  const minimapCfg = mobileButtons?.minimap ?? { scale: 1, opacity: 1, offsetX: 0, offsetY: 0 };
  const weaponCfg = mobileButtons?.weaponSlot ?? { scale: 1, opacity: 1, offsetX: 0, offsetY: 0 };

  const players = room?.players ?? [];
  const aliveCount = players.filter((p) => p.alive).length;
  const blueScore = room?.blueScore ?? 0;
  const redScore = room?.redScore ?? 0;

  const secondarySlot = inv.activeSlot === 'primary' ? (inv.secondary ?? inv.pistol) : inv.primary ?? inv.pistol;
  const secondaryKey: 'primary' | 'secondary' | 'pistol' =
    inv.activeSlot === 'primary'
      ? inv.secondary ? 'secondary' : 'pistol'
      : inv.primary ? 'primary' : 'pistol';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none" dir="ltr">
      {/* === CRYSTAL-CLEAR SCOPE RETICLE OVERLAYS === */}
      {hud.ads && alive && hud.activeScope === 'red_dot' && (
        <div className="fixed inset-0 flex items-center justify-center">
          <div className="relative h-24 w-24 sm:h-28 sm:w-28 rounded-full border border-white/15 flex items-center justify-center">
            <span className="h-2 w-2 rounded-full bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.9)]" />
          </div>
        </div>
      )}

      {hud.ads && alive && hud.activeScope === 'holographic' && (
        <div className="fixed inset-0 flex items-center justify-center">
          <svg viewBox="0 0 120 120" className="h-24 w-24 sm:h-28 sm:w-28 text-red-500/90" fill="none">
            <circle cx="60" cy="60" r="24" stroke="currentColor" strokeWidth="2.2" />
            <line x1="60" y1="26" x2="60" y2="36" stroke="currentColor" strokeWidth="2.2" />
            <line x1="60" y1="84" x2="60" y2="94" stroke="currentColor" strokeWidth="2.2" />
            <line x1="26" y1="60" x2="36" y2="60" stroke="currentColor" strokeWidth="2.2" />
            <line x1="84" y1="60" x2="94" y2="60" stroke="currentColor" strokeWidth="2.2" />
            <circle cx="60" cy="60" r="2.6" fill="currentColor" />
          </svg>
        </div>
      )}

      {hud.ads && alive && hud.activeScope === 'x2' && (
        <div className="fixed inset-0 flex items-center justify-center">
          <div
            className="relative rounded-full border-[5px] border-[#11151a]/90 flex items-center justify-center"
            style={{
              width: 'min(62vmin, 420px)',
              height: 'min(62vmin, 420px)',
              boxShadow: '0 0 0 9999px rgba(8, 11, 16, 0.34)',
            }}
          >
            <svg viewBox="0 0 200 200" className="h-full w-full" fill="none">
              <circle cx="100" cy="100" r="22" stroke="#22c55e" strokeWidth="1.8" strokeOpacity="0.85" />
              <line x1="100" y1="45" x2="100" y2="78" stroke="#22c55e" strokeWidth="1.5" strokeOpacity="0.7" />
              <line x1="100" y1="122" x2="100" y2="155" stroke="#22c55e" strokeWidth="1.5" strokeOpacity="0.7" />
              <line x1="45" y1="100" x2="78" y2="100" stroke="#22c55e" strokeWidth="1.5" strokeOpacity="0.7" />
              <line x1="122" y1="100" x2="155" y2="100" stroke="#22c55e" strokeWidth="1.5" strokeOpacity="0.7" />
              <circle cx="100" cy="100" r="2.5" fill="#4ade80" />
            </svg>
            <span className="absolute bottom-4 font-mono-num text-[10px] font-bold text-amber-300">2x</span>
          </div>
        </div>
      )}

      {hud.ads && alive && hud.activeScope === 'x4' && (
        <div className="fixed inset-0 flex items-center justify-center">
          <div
            className="relative rounded-full border-[7px] border-[#0f1318]/95 flex items-center justify-center"
            style={{
              width: 'min(68vmin, 470px)',
              height: 'min(68vmin, 470px)',
              boxShadow: '0 0 0 9999px rgba(8, 11, 16, 0.52)',
            }}
          >
            <svg viewBox="0 0 300 300" className="h-full w-full" fill="none">
              <line x1="150" y1="10" x2="150" y2="140" stroke="#0d1117" strokeWidth="1.5" />
              <line x1="150" y1="160" x2="150" y2="290" stroke="#0d1117" strokeWidth="1.5" />
              <line x1="10" y1="150" x2="140" y2="150" stroke="#0d1117" strokeWidth="1.5" />
              <line x1="160" y1="150" x2="290" y2="150" stroke="#0d1117" strokeWidth="1.5" />
              <line x1="138" y1="172" x2="162" y2="172" stroke="#0d1117" strokeWidth="1.4" />
              <line x1="142" y1="194" x2="158" y2="194" stroke="#0d1117" strokeWidth="1.4" />
              <line x1="144" y1="216" x2="156" y2="216" stroke="#0d1117" strokeWidth="1.4" />
              <path d="M142 157l8-9 8 9" stroke="#f59e0b" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="absolute bottom-5 font-mono-num text-[11px] font-bold text-amber-400">4x ACOG</span>
          </div>
        </div>
      )}

      {hud.ads && alive && hud.activeScope === 'sniper' && (
        <div className="fixed inset-0 flex items-center justify-center">
          <div
            className="relative rounded-full border-[9px] border-[#0c0f14] flex items-center justify-center"
            style={{
              width: 'min(76vmin, 540px)',
              height: 'min(76vmin, 540px)',
              boxShadow: '0 0 0 9999px rgba(6, 9, 13, 0.72)',
            }}
          >
            <svg viewBox="0 0 400 400" className="h-full w-full" fill="none">
              <line x1="0" y1="200" x2="400" y2="200" stroke="#0b0e12" strokeWidth="1.3" />
              <line x1="200" y1="0" x2="200" y2="400" stroke="#0b0e12" strokeWidth="1.3" />
              <line x1="0" y1="200" x2="72" y2="200" stroke="#0b0e12" strokeWidth="4.2" />
              <line x1="328" y1="200" x2="400" y2="200" stroke="#0b0e12" strokeWidth="4.2" />
              <line x1="200" y1="328" x2="200" y2="400" stroke="#0b0e12" strokeWidth="4.2" />
              {[120, 140, 160, 180, 220, 240, 260, 280].map((v) => (
                <g key={v}>
                  <circle cx={v} cy="200" r="2.2" fill="#0b0e12" />
                  <circle cx="200" cy={v} r="2.2" fill="#0b0e12" />
                </g>
              ))}
              <circle cx="200" cy="200" r="2.8" fill="#ef4444" />
            </svg>
            <span className="absolute bottom-5 font-mono-num text-[11px] font-bold text-amber-400">8x</span>
          </div>
        </div>
      )}

      {/* Default Hipfire Crosshair (synced live with Settings -> نقطة التصويب) */}
      {!hud.ads && alive && (
        <div className="fixed inset-0 flex items-center justify-center">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            {crosshairStyle === 'cross' && (
              <>
                <line x1="16" y1="3" x2="16" y2="12" stroke={crosshairColor} strokeWidth="2.1" />
                <line x1="16" y1="20" x2="16" y2="29" stroke={crosshairColor} strokeWidth="2.1" />
                <line x1="3" y1="16" x2="12" y2="16" stroke={crosshairColor} strokeWidth="2.1" />
                <line x1="20" y1="16" x2="29" y2="16" stroke={crosshairColor} strokeWidth="2.1" />
                <circle cx="16" cy="16" r="1.4" fill={crosshairColor} />
              </>
            )}
            {crosshairStyle === 'open' && (
              <>
                <line x1="16" y1="19" x2="16" y2="28" stroke={crosshairColor} strokeWidth="2.1" />
                <line x1="4" y1="14" x2="12" y2="14" stroke={crosshairColor} strokeWidth="2.1" />
                <line x1="20" y1="14" x2="28" y2="14" stroke={crosshairColor} strokeWidth="2.1" />
              </>
            )}
            {crosshairStyle === 'circle' && (
              <>
                <circle cx="16" cy="16" r="9.5" stroke={crosshairColor} strokeWidth="2" />
                <circle cx="16" cy="16" r="2.1" fill={crosshairColor} />
              </>
            )}
            {crosshairStyle === 'dot' && (
              <circle cx="16" cy="16" r="2.6" fill={crosshairColor} />
            )}
          </svg>
        </div>
      )}

      {/* Hitmarker */}
      {hud.hitMarker.active && (
        <div className="fixed inset-0 flex items-center justify-center">
          <div className="relative h-7 w-7 rotate-45">
            {['top-0 left-1/2 -translate-x-1/2 h-2.5 w-[2px]', 'bottom-0 left-1/2 -translate-x-1/2 h-2.5 w-[2px]', 'left-0 top-1/2 -translate-y-1/2 w-2.5 h-[2px]', 'right-0 top-1/2 -translate-y-1/2 w-2.5 h-[2px]'].map((cls, i) => (
              <span
                key={i}
                className={`absolute ${cls}`}
                style={{ backgroundColor: hud.hitMarker.killed || hud.hitMarker.headshot ? '#ef4444' : '#ffffff' }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Flashbang whiteout */}
      {hud.flashAlpha > 0.01 && (
        <div className="fixed inset-0 bg-white" style={{ opacity: Math.min(0.95, hud.flashAlpha) }} />
      )}

      {/* Smoke shroud */}
      {hud.inSmoke && (
        <div className="fixed inset-0" style={{ backgroundColor: 'rgba(180, 188, 198, 0.72)' }} />
      )}

      {/* Damage vignette */}
      {(hud.damageFlash > 0.01 || hp < 30) && (
        <div
          className="fixed inset-0"
          style={{
            boxShadow: `inset 0 0 90px rgba(220, 38, 38, ${Math.min(0.85, hud.damageFlash + (hp < 30 ? 0.35 : 0))})`,
          }}
        />
      )}

      {/* === TOP HUD BAR (Safe-area aware for notched landscape phones) === */}
      {/* Top-Left: Alive / Remaining + Numbered Squad Health Bars */}
      <div
        className="fixed flex flex-col gap-1 [@media(max-height:500px)]:gap-0.5 max-w-[140px] sm:max-w-[185px]"
        style={{
          top: 'max(6px, env(safe-area-inset-top, 0px))',
          left: 'max(8px, env(safe-area-inset-left, 0px))',
        }}
      >
        <div className="text-[10px] sm:text-xs font-semibold text-white drop-shadow leading-none">
          Alive: <span className="font-mono-num text-amber-300">{aliveCount || 1}</span>
          <span className="hidden sm:inline text-white/75"> / {players.length || 1}</span>
        </div>
        <div className="flex flex-col gap-0.5 sm:gap-1">
          {players.slice(0, isMobileMode ? 4 : 5).map((p, idx) => (
            <div key={p.id} className="flex items-center gap-1">
              <span
                className="flex h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 items-center justify-center rounded-[2px] text-[9px] sm:text-[10px] font-bold text-slate-950"
                style={{ backgroundColor: SQUAD_COLORS[idx % SQUAD_COLORS.length] }}
              >
                {idx + 1}
              </span>
              <div className="flex-1 min-w-[72px] sm:min-w-[100px]">
                <div className="flex items-center justify-between text-[9px] sm:text-[10px] text-white/95 leading-none mb-0.5 drop-shadow">
                  <span className="truncate max-w-[60px] sm:max-w-[82px]">{p.name}</span>
                  <span className="font-mono-num text-amber-300">{p.kills}</span>
                </div>
                <div className="h-1 sm:h-1.5 w-full rounded-[1px] bg-black/60 overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${p.alive ? Math.max(8, Math.min(100, p.hp)) : 0}%`,
                      backgroundColor: p.alive ? '#e2e8f0' : '#ef4444',
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Compact Kill Feed */}
        {killFeed.length > 0 && (
          <div className="mt-0.5 flex flex-col gap-0.5">
            {killFeed.slice(0, isMobileMode ? 2 : 3).map((kf) => (
              <div key={kf.id} className="rounded bg-black/60 px-1.5 py-0.5 text-[9px] sm:text-[10px] flex items-center gap-1 max-w-[155px]">
                <span className="font-bold text-amber-400 truncate max-w-[48px]">{kf.killerName}</span>
                <span className="text-slate-400 truncate">[{kf.weaponName}]</span>
                <span className="font-bold text-red-300 truncate max-w-[48px]">{kf.victimName}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Top-Center: Dynamic Heading Compass + [BLUE] X : Y [RED] Scoreboard + Timer */}
      <div
        className="fixed left-1/2 -translate-x-1/2 flex flex-col items-center gap-0.5"
        style={{ top: 'max(4px, env(safe-area-inset-top, 0px))' }}
      >
        {/* Compass Strip */}
        <div className="relative h-4 sm:h-5 w-[170px] sm:w-[270px] md:w-[330px] overflow-hidden border-b border-white/20">
          <div className="absolute left-1/2 top-0 h-1.5 sm:h-2 w-[2px] -translate-x-1/2 bg-amber-400" />
          <div className="relative h-full w-full font-mono-num text-[9px] sm:text-[10px] font-bold text-white/90">
            {COMPASS_POINTS.map((pt) => {
              let diff = pt.deg - heading;
              if (diff > 180) diff -= 360;
              if (diff < -180) diff += 360;
              if (Math.abs(diff) > 75) return null;
              const leftPct = 50 + (diff / 75) * 48;
              return (
                <span
                  key={pt.label}
                  className="absolute bottom-0.5 -translate-x-1/2"
                  style={{ left: `${leftPct}%` }}
                >
                  {pt.label}
                </span>
              );
            })}
            {waypointDeg !== null && (() => {
              let diff = waypointDeg - heading;
              if (diff > 180) diff -= 360;
              if (diff < -180) diff += 360;
              if (Math.abs(diff) > 75) return null;
              const leftPct = 50 + (diff / 75) * 48;
              return (
                <span
                  className="absolute top-0.5 -translate-x-1/2 flex flex-col items-center"
                  style={{ left: `${leftPct}%` }}
                  aria-label="علامة الخريطة"
                >
                  <span className="h-2 w-2 rotate-45 bg-amber-400 border border-slate-950" />
                </span>
              );
            })()}
          </div>
        </div>

        {/* Team Scoreboard */}
        <div className="flex items-center overflow-hidden rounded-sm border border-white/20 bg-black/55 text-[10px] sm:text-xs font-bold">
          <div className="bg-sky-600/85 px-1.5 sm:px-2.5 py-0.5 text-[9px] sm:text-[10px] tracking-wider text-white">BLU</div>
          <div className="px-2 py-0.5 font-mono-num text-xs sm:text-sm text-white">
            {blueScore}
          </div>
          <span className="text-slate-400">:</span>
          <div className="px-2 py-0.5 font-mono-num text-xs sm:text-sm text-white">
            {redScore}
          </div>
          <div className="bg-red-600/85 px-1.5 sm:px-2.5 py-0.5 text-[9px] sm:text-[10px] tracking-wider text-white">RED</div>
        </div>
        <div className="font-mono-num text-[10px] sm:text-xs font-bold text-white drop-shadow leading-none">
          {mins}:{secs}
        </div>
      </div>

      {/* Top-Right: Compact Vertical Icon Controls + Minimap */}
      <div
        className="fixed flex items-start gap-1.5"
        style={{
          top: 'max(6px, env(safe-area-inset-top, 0px))',
          right: 'max(8px, env(safe-area-inset-right, 0px))',
        }}
      >
        <div className="pointer-events-auto flex flex-col gap-1" data-ui="true">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              document.exitPointerLock?.();
              onOpenSettings();
            }}
            className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-black/55 border border-white/25 text-white hover:border-amber-400 cursor-pointer touch-manipulation"
            title="الإعدادات"
          >
            <Settings className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-black/55 border border-white/25 cursor-pointer touch-manipulation ${
              muted ? 'text-red-400 border-red-400/60' : 'text-white hover:border-amber-400'
            }`}
            title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCamera();
            }}
            className={`flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-black/55 border cursor-pointer touch-manipulation ${
              hud.cameraMode === 'fps'
                ? 'border-sky-400 text-sky-300'
                : 'border-amber-400/70 text-amber-300'
            }`}
            title={`تبديل المنظور (${hud.cameraMode.toUpperCase()})`}
          >
            <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              document.exitPointerLock?.();
              setShowExitConfirm(true);
            }}
            className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-black/55 border border-red-400/60 text-red-300 hover:border-red-400 hover:bg-red-950/60 cursor-pointer touch-manipulation"
            title="مغادرة"
            aria-label="خروج من المباراة"
          >
            <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        </div>

        {/* Interactive Minimap (click or press M for Tactical Map) */}
        <button
          type="button"
          data-ui="true"
          onClick={(e) => {
            e.stopPropagation();
            document.exitPointerLock?.();
            onOpenMap?.();
          }}
          title="فتح الخريطة التكتيكية [M]"
          aria-label="فتح الخريطة"
          className="pointer-events-auto relative h-18 w-18 sm:h-24 sm:w-24 md:h-28 md:w-28 rounded-sm border border-white/30 hover:border-amber-400/80 bg-[#101816]/85 overflow-hidden cursor-pointer touch-manipulation"
          style={{
            transform: `translate(${minimapCfg.offsetX}px, ${minimapCfg.offsetY}px) scale(${minimapCfg.scale})`,
            opacity: minimapCfg.opacity,
          }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,197,94,0.14),rgba(10,14,18,0.88))]" />
          <div className="absolute inset-x-0 top-1/2 h-[1px] bg-white/10" />
          <div className="absolute inset-y-0 left-1/2 w-[1px] bg-white/10" />
          {hud.lootDots.slice(0, 18).map((d, i) => (
            <span
              key={i}
              className="absolute h-1 w-1 rounded-full opacity-80"
              style={{
                left: `${((d.x + MAP_HALF_W) / (MAP_HALF_W * 2)) * 100}%`,
                top: `${((d.z + MAP_HALF_D) / (MAP_HALF_D * 2)) * 100}%`,
                backgroundColor: d.color,
              }}
            />
          ))}
          {waypoint && (
            <span
              className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-amber-400 border border-slate-950 shadow-[0_0_6px_rgba(250,204,21,0.9)]"
              style={{
                left: `${((waypoint.x + MAP_HALF_W) / (MAP_HALF_W * 2)) * 100}%`,
                top: `${((waypoint.z + MAP_HALF_D) / (MAP_HALF_D * 2)) * 100}%`,
              }}
            />
          )}
          {hud.otherPlayers.map((op) =>
            op.alive ? (
              <span
                key={op.id}
                className={`absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/90 ${
                  op.team === 'red' ? 'bg-red-500' : 'bg-sky-400'
                }`}
                style={{
                  left: `${((op.x + MAP_HALF_W) / (MAP_HALF_W * 2)) * 100}%`,
                  top: `${((op.z + MAP_HALF_D) / (MAP_HALF_D * 2)) * 100}%`,
                }}
              />
            ) : null,
          )}
          <span
            className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
            style={{
              left: `${((hud.playerPos.x + MAP_HALF_W) / (MAP_HALF_W * 2)) * 100}%`,
              top: `${((hud.playerPos.z + MAP_HALF_D) / (MAP_HALF_D * 2)) * 100}%`,
              transform: `translate(-50%, -50%) rotate(${yawDeg}deg)`,
            }}
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
              <polygon points="8,1 13,13 8,10 3,13" fill="#facc15" stroke="#0f172a" strokeWidth="1.4" />
            </svg>
          </span>
          {!isMobileMode && (
            <span className="absolute top-0.5 left-1 font-mono-num text-[8px] font-bold text-white/65">
              M
            </span>
          )}
          <span className="absolute bottom-0.5 right-1 font-mono-num text-[8px] sm:text-[9px] text-amber-300/90">
            {room?.code ?? ''}
          </span>
        </button>
      </div>

      {/* Reload / Heal Progress Bar */}
      {(hud.reloading || healProgress > 0) && (
        <div
          className="fixed left-1/2 -translate-x-1/2 wc-panel rounded-lg px-3 py-1.5 min-w-[140px] sm:min-w-[180px]"
          style={{ bottom: 'calc(max(8px, env(safe-area-inset-bottom, 0px)) + 74px)' }}
        >
          <div className="text-[10px] sm:text-[11px] text-center text-amber-300 mb-1 leading-none">
            {hud.reloading ? 'جاري إعادة التلقيم...' : 'جاري العلاج...'}
          </div>
          <div className="h-1.5 w-full rounded bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-amber-500"
              style={{ width: `${Math.round((hud.reloading ? hud.reloadProgress : healProgress) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Upgraded Multi-Item Loot Pickup Box (Gold-tinted card with real thumbnails!) */}
      {hud.nearbyLootList.length > 0 && alive && (
        <div
          data-ui="true"
          className="pointer-events-auto fixed left-1/2 -translate-x-1/2 rounded-lg border border-amber-400/50 bg-[#10141a]/92 p-1.5 shadow-2xl"
          style={{
            bottom: 'calc(max(8px, env(safe-area-inset-bottom, 0px)) + 82px)',
            maxWidth: 'min(92vw, 390px)',
          }}
          dir="rtl"
        >
          <div className="flex items-center justify-between gap-3 px-1.5 pb-1 mb-1 border-b border-white/10 text-[9px] text-amber-200/90 font-bold">
            <span>صندوق الغنائم ({hud.nearbyLootList.length})</span>
            <button onClick={onPickup} className="font-mono-num text-amber-400 hover:underline cursor-pointer" dir="ltr">
              [E] التقاط
            </button>
          </div>
          <div className={`grid gap-1 ${hud.nearbyLootList.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {hud.nearbyLootList.slice(0, 6).map((item) => {
              const r = RARITIES[item.rarity];
              const isHigh = item.rarity === 'legendary' || item.rarity === 'epic' || item.kind === 'ammo';
              return (
                <button
                  key={item.id}
                  onClick={() => onPickupById(item.id)}
                  className="flex items-center gap-2 rounded border px-2 py-1 text-right hover:brightness-110 transition cursor-pointer min-w-[148px]"
                  style={{
                    borderColor: `${r.color}aa`,
                    background: isHigh
                      ? 'linear-gradient(90deg, rgba(212,160,34,0.88), rgba(168,122,22,0.72))'
                      : 'linear-gradient(90deg, rgba(30,36,46,0.92), rgba(20,25,32,0.88))',
                  }}
                >
                  <div className="h-9 w-9 shrink-0 rounded bg-black/35 p-0.5 flex items-center justify-center border border-white/15">
                    <LootItemThumb
                      kind={item.kind}
                      itemId={item.itemId}
                      level={item.level}
                      equippedSkins={equippedSkins}
                      helmetSkinId={equippedHelmetSkin}
                      backpackSkinId={equippedBackpackSkin}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className={`text-[10px] font-extrabold leading-tight truncate ${isHigh ? 'text-slate-950' : 'text-white'}`}>
                      {item.nameAr}
                    </div>
                    <div className="flex items-center justify-between gap-1 mt-0.5">
                      <span className={`text-[9px] font-semibold ${isHigh ? 'text-slate-900' : 'text-slate-300'}`}>
                        {r.labelAr}
                      </span>
                      <span className={`font-mono-num text-[10px] font-extrabold ${isHigh ? 'text-slate-950' : 'text-amber-300'}`}>
                        ×{item.amount}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PC Pointer Lock Helper */}
      {!isMobileMode && !hud.pointerLocked && alive && (
        <button
          onClick={onRequestLock}
          data-ui="true"
          className="pointer-events-auto fixed top-20 left-1/2 -translate-x-1/2 rounded-md border border-amber-400/70 bg-black/75 px-4 py-1.5 text-xs font-bold text-amber-300 hover:bg-black/90 cursor-pointer"
        >
          اضغط هنا لتفعيل التحكم بالفأرة وإطلاق النار
        </button>
      )}

      {/* Eliminated / Respawn Overlay */}
      {!alive && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/45">
          <div className="wc-panel-solid rounded-xl px-6 py-4 text-center border border-red-500/40">
            <div className="text-xl sm:text-2xl font-bold text-red-400">تم إسقاطك</div>
            <div className="text-xs text-slate-300 mt-1">جارٍ إعادة الانتشار خلال لحظات...</div>
          </div>
        </div>
      )}

      {/* === BOTTOM CENTER WEAPON DOCK + HEALTH/ARMOR BAR (Compact for ANY phone width!) === */}
      <div
        className="fixed left-1/2 -translate-x-1/2 flex flex-col items-center gap-1"
        style={{ bottom: 'max(6px, env(safe-area-inset-bottom, 0px))' }}
      >
        <div
          className="flex flex-col items-center gap-1"
          style={{
            transform: `translate(${weaponCfg.offsetX}px, ${weaponCfg.offsetY}px) scale(${weaponCfg.scale})`,
            opacity: weaponCfg.opacity,
          }}
        >
        <div className="pointer-events-auto flex items-stretch gap-1" data-ui="true">
          {/* Active Weapon Card */}
          <button
            onClick={() => onSwitchSlot(secondarySlot ? secondaryKey : inv.activeSlot)}
            className="flex flex-col justify-between rounded-sm border border-amber-400/70 bg-[#14191f]/80 px-2 py-0.5 sm:py-1 min-w-[106px] sm:min-w-[138px] cursor-pointer"
          >
            <div className="flex items-center justify-between w-full gap-1.5">
              <span className="text-[9px] sm:text-[10px] font-bold text-white uppercase">{weaponDef.name}</span>
              <span className="text-[8px] sm:text-[9px] font-mono-num text-amber-300">{SCOPES[hud.activeScope].name}</span>
            </div>
            <div className="flex items-center justify-center w-full text-white h-5 sm:h-7">
              {getWeaponSkin(hud.activeWeapon, equippedSkins?.[hud.activeWeapon]) ? (
                <LootItemThumb
                  kind="weapon"
                  itemId={hud.activeWeapon}
                  equippedSkins={equippedSkins}
                  className="h-full w-auto max-w-[116px]"
                />
              ) : (
                <WeaponSilhouette weaponId={hud.activeWeapon} className="h-4 sm:h-6 w-auto text-white" />
              )}
            </div>
            <div className="flex items-center justify-between w-full text-[9px] sm:text-[10px] font-mono-num leading-none">
              <span className="text-white font-bold">
                {activeSlotObj?.mag ?? 0}
                <span className="text-slate-400">/{reserveAmmo}</span>
              </span>
              <span className="text-amber-300 text-[8px] sm:text-[9px]">{weaponDef.auto ? 'AUTO' : 'SEMI'}</span>
            </div>
          </button>

          {/* Secondary / Sidearm Card (hidden on compact mobile to avoid touching controls) */}
          {secondarySlot && !isMobileMode && (
            <button
              onClick={() => onSwitchSlot(secondaryKey)}
              className="hidden md:flex flex-col justify-between rounded-sm border border-white/25 bg-[#14191f]/70 px-2.5 py-1 min-w-[100px] hover:border-amber-400/60 cursor-pointer"
            >
              <span className="text-[10px] font-semibold text-slate-300">{WEAPONS[secondarySlot.weaponId].name}</span>
              <div className="flex items-center justify-center h-6 w-full my-0.5">
                {getWeaponSkin(secondarySlot.weaponId, equippedSkins?.[secondarySlot.weaponId]) ? (
                  <LootItemThumb
                    kind="weapon"
                    itemId={secondarySlot.weaponId}
                    equippedSkins={equippedSkins}
                    className="h-full w-auto max-w-[92px]"
                  />
                ) : (
                  <WeaponSilhouette weaponId={secondarySlot.weaponId} className="h-5 w-auto text-slate-200" />
                )}
              </div>
              <div className="text-left text-[10px] font-mono-num text-slate-300">{secondarySlot.mag}</div>
            </button>
          )}

          {/* Grenade Tile */}
          <button
            onClick={onThrowGrenade}
            onContextMenu={(e) => {
              e.preventDefault();
              onCycleGrenade();
            }}
            className="flex flex-col items-center justify-center rounded-sm border border-white/25 bg-[#14191f]/75 px-1.5 sm:px-2.5 py-0.5 text-white hover:border-amber-400 cursor-pointer min-w-[34px] sm:min-w-[44px]"
            title="رمي القنبلة [G] · كليك يمين للتبديل"
          >
            <GrenadeOutlineIcon className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="font-mono-num text-[9px] sm:text-[10px] font-bold text-amber-300 leading-none">
              {inv.grenades[inv.activeGrenade]}
            </span>
          </button>

          {/* Heal Tile */}
          <button
            onClick={onUseHeal}
            disabled={inv.heals.medkit <= 0 && inv.heals.bandage <= 0}
            className="flex flex-col items-center justify-center rounded-sm border border-emerald-400/35 bg-[#14191f]/75 px-1.5 sm:px-2.5 py-0.5 text-emerald-300 hover:border-emerald-400 disabled:opacity-40 cursor-pointer min-w-[34px] sm:min-w-[44px]"
            title="استخدام العلاج [H]"
          >
            <span className="text-xs font-extrabold leading-none">+</span>
            <span className="font-mono-num text-[9px] sm:text-[10px] font-bold mt-0.5 leading-none">
              {inv.heals.medkit > 0 ? inv.heals.medkit : inv.heals.bandage}
            </span>
          </button>

          {/* PC quick inventory button */}
          {!isMobileMode && (
            <button
              onClick={onOpenInventory}
              className="flex flex-col items-center justify-center rounded-sm border border-white/25 bg-[#14191f]/75 px-2.5 py-1 text-[10px] font-bold text-slate-200 hover:border-amber-400 cursor-pointer"
              title="الحقيبة [Tab]"
            >
              <span>BAG</span>
              <span className="text-[9px] text-amber-300 font-mono-num">Lv.{inv.backpackLevel}</span>
            </button>
          )}
        </div>

        {/* Clean Horizontal Health & Armor Bar */}
        <div className="w-[186px] sm:w-[270px] flex flex-col gap-0.5">
          <div className="h-2 sm:h-2.5 w-full rounded-[2px] bg-black/65 border border-white/20 overflow-hidden">
            <div
              className="h-full transition-all"
              style={{
                width: `${Math.max(0, Math.min(100, (hp / maxHp) * 100))}%`,
                backgroundColor: hp < 30 ? '#ef4444' : '#e2e8f0',
              }}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-1 flex-1 rounded-[1px] bg-black/60 overflow-hidden">
              <div
                className="h-full bg-sky-400 transition-all"
                style={{ width: `${maxArmor > 0 ? Math.max(0, Math.min(100, (armor / maxArmor) * 100)) : 0}%` }}
              />
            </div>
            <span className="font-mono-num text-[8px] sm:text-[9px] font-bold text-white/85 whitespace-nowrap leading-none">
              {Math.round(hp)}HP · {Math.round(armor)}AR {!isMobileMode ? `· ${HEALS.medkit.name.slice(0, 3)}` : ''}
            </span>
          </div>
        </div>
        </div>
      </div>

      {showExitConfirm && (
        <GameConfirmDialog
          variant="notice"
          titleAr="تنبيه"
          messageAr="هل تريد الخروج من المباراة؟"
          confirmLabel="موافق"
          cancelLabel="إلغاء"
          onConfirm={() => {
            setShowExitConfirm(false);
            onLeaveMatch();
          }}
          onCancel={() => setShowExitConfirm(false)}
        />
      )}
    </div>
  );
}
