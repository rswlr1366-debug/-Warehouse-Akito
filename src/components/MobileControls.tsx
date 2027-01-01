import { useRef, useState } from 'react';
import type { GameSettings, InventoryState } from '../shared/gameData.ts';
import {
  BackpackOutlineIcon,
  BulletFireIcon,
  CrouchSoldierIcon,
  GrenadeOutlineIcon,
  JumpSoldierIcon,
  ProneSoldierIcon,
  ReloadBulletsIcon,
  ScopeCrosshairIcon,
} from './TacticalIcons.tsx';

interface MobileControlsProps {
  settings: GameSettings;
  inv: InventoryState;
  hp: number;
  armor: number;
  ads: boolean;
  onMove: (x: number, y: number, sprinting: boolean) => void;
  onLook: (dx: number, dy: number) => void;
  onFire: (on: boolean) => void;
  onToggleAds: () => void;
  onJump: () => void;
  onCrouch: () => void;
  onProne: () => void;
  onReload: () => void;
  onGrenade: () => void;
  onHeal: () => void;
  onOpenInventory: () => void;
  onSwitchWeapon: () => void;
}

export function MobileControls({
  settings,
  inv,
  ads,
  onMove,
  onLook,
  onFire,
  onToggleAds,
  onJump,
  onCrouch,
  onProne,
  onReload,
  onGrenade,
  onHeal,
  onOpenInventory,
}: MobileControlsProps) {
  const joyBaseRef = useRef<HTMLDivElement>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyTouchId = useRef<number | null>(null);
  const lookTouch = useRef<{ id: number; x: number; y: number } | null>(null);

  const btnTransform = (key: keyof GameSettings['mobileButtons']) => {
    const cfg = settings.mobileButtons[key] ?? { scale: 1, opacity: 0.85, offsetX: 0, offsetY: 0 };
    return {
      transform: `translate(${cfg.offsetX}px, ${cfg.offsetY}px) scale(${cfg.scale})`,
      opacity: cfg.opacity,
    };
  };

  const handleJoyStart = (e: React.TouchEvent) => {
    if (joyTouchId.current !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    joyTouchId.current = t.identifier;
    handleJoyMove(e);
  };

  const handleJoyMove = (e: React.TouchEvent) => {
    const base = joyBaseRef.current;
    if (!base || joyTouchId.current === null) return;
    const t = Array.from(e.touches).find((x) => x.identifier === joyTouchId.current);
    if (!t) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = Math.max(18, rect.width / 2 - 12);
    let dx = t.clientX - cx;
    let dy = t.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    const nx = dx / maxR;
    const ny = -dy / maxR;
    onMove(nx, ny, dist > maxR * 0.85 && ny > 0.5);
  };

  const handleJoyEnd = (e: React.TouchEvent) => {
    if (joyTouchId.current === null) return;
    const ended = Array.from(e.changedTouches).some((t) => t.identifier === joyTouchId.current);
    if (!ended) return;
    joyTouchId.current = null;
    setJoyKnob({ x: 0, y: 0 });
    onMove(0, 0, false);
  };

  const handleLookStart = (e: React.TouchEvent) => {
    if (lookTouch.current !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    lookTouch.current = { id: t.identifier, x: t.clientX, y: t.clientY };
  };

  const handleLookMove = (e: React.TouchEvent) => {
    const active = lookTouch.current;
    if (!active) return;
    const t = Array.from(e.touches).find((x) => x.identifier === active.id);
    if (!t) return;
    const rawDx = t.clientX - active.x;
    const rawDy = t.clientY - active.y;
    active.x = t.clientX;
    active.y = t.clientY;
    if (Math.abs(rawDx) < 0.01 && Math.abs(rawDy) < 0.01) return;
    const dx = Math.max(-40, Math.min(40, rawDx));
    const dy = Math.max(-40, Math.min(40, rawDy));
    onLook(dx * 1.25, dy * 1.25);
  };

  const handleLookEnd = (e: React.TouchEvent) => {
    const active = lookTouch.current;
    if (!active) return;
    const ended = Array.from(e.changedTouches).some((t) => t.identifier === active.id);
    if (!ended) return;
    lookTouch.current = null;
  };

  const circleBase =
    'pointer-events-auto flex items-center justify-center rounded-full border border-white/35 bg-[#12161b]/55 text-white active:bg-white/25 active:border-amber-400 transition-colors touch-none cursor-pointer';

  const safeL = 'max(10px, env(safe-area-inset-left, 0px))';
  const safeR = 'max(10px, env(safe-area-inset-right, 0px))';
  const safeB = 'max(6px, env(safe-area-inset-bottom, 0px))';

  // Responsive clamp sizes so buttons feel identical on 568x320, 667x375, 844x390, 932x430 & tablets
  const joySize = 'clamp(76px, 21vh, 102px)';
  const fireMain = 'clamp(56px, 16vh, 74px)';
  const fireLeft = 'clamp(44px, 13vh, 58px)';
  const actSize = 'clamp(38px, 10.8vh, 46px)';
  const smallSize = 'clamp(34px, 9.5vh, 42px)';

  return (
    <div className="fixed inset-0 z-[12] pointer-events-none select-none" data-ui="true" dir="ltr">
      {/* Right-half touch drag area to aim (starts below top-right HUD buttons & minimap so Exit/Settings/Mute always respond) */}
      <div
        className="pointer-events-auto fixed top-32 sm:top-36 right-0 bottom-0 w-1/2 touch-none"
        onTouchStart={handleLookStart}
        onTouchMove={handleLookMove}
        onTouchEnd={handleLookEnd}
        onTouchCancel={handleLookEnd}
      />

      {/* === LEFT THUMB CLUSTER (Safe-area anchored, never overlaps center dock!) === */}
      {/* Secondary Left Fire Button */}
      <button
        onTouchStart={(e) => { e.stopPropagation(); onFire(true); }}
        onTouchEnd={(e) => { e.stopPropagation(); onFire(false); }}
        onTouchCancel={(e) => { e.stopPropagation(); onFire(false); }}
        onMouseDown={() => onFire(true)}
        onMouseUp={() => onFire(false)}
        style={{
          ...btnTransform('fireLeft'),
          left: `calc(${safeL} + 4px)`,
          bottom: `calc(${safeB} + clamp(128px, 34vh, 164px))`,
          width: fireLeft,
          height: fireLeft,
        }}
        className={`${circleBase} fixed ring-2 ring-white/15`}
        aria-label="إطلاق يسار"
      >
        <BulletFireIcon className="h-[54%] w-[54%] text-white" />
      </button>

      {/* Virtual Movement Joystick */}
      <div
        ref={joyBaseRef}
        onTouchStart={handleJoyStart}
        onTouchMove={handleJoyMove}
        onTouchEnd={handleJoyEnd}
        onTouchCancel={handleJoyEnd}
        style={{
          ...btnTransform('joystick'),
          left: `calc(${safeL} + 10px)`,
          bottom: `calc(${safeB} + clamp(44px, 12vh, 54px))`,
          width: joySize,
          height: joySize,
        }}
        className="pointer-events-auto fixed rounded-full border-2 border-white/30 bg-[#0d1116]/40 flex items-center justify-center touch-none"
      >
        <div
          className="h-[44%] w-[44%] rounded-full bg-white/35 border border-white/60"
          style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
        />
      </div>

      {/* Left Bottom Utility Strip: Backpack / Heal / Grenade */}
      <div
        className="fixed flex items-center gap-1.5"
        style={{
          left: safeL,
          bottom: safeB,
        }}
      >
        <button
          onClick={onOpenInventory}
          style={{ ...btnTransform('bag'), width: smallSize, height: smallSize }}
          className={circleBase}
          aria-label="الحقيبة"
        >
          <BackpackOutlineIcon className="h-[54%] w-[54%]" />
        </button>

        <button
          onClick={onHeal}
          style={{ ...btnTransform('heal'), width: smallSize, height: smallSize }}
          className={`${circleBase} border-emerald-400/50 text-emerald-300 font-bold text-base`}
          aria-label="علاج"
        >
          +
        </button>

        <button
          onClick={onGrenade}
          style={{ ...btnTransform('grenade'), width: smallSize, height: smallSize }}
          className={`${circleBase} border-amber-400/45 text-amber-300`}
          aria-label="قنبلة"
        >
          <div className="relative flex items-center justify-center h-full w-full">
            <GrenadeOutlineIcon className="h-[52%] w-[52%]" />
            <span className="absolute bottom-0.5 right-1 font-mono-num text-[9px] font-bold text-white leading-none">
              {inv.grenades[inv.activeGrenade]}
            </span>
          </div>
        </button>
      </div>

      {/* === RIGHT THUMB CLUSTER (Ergonomic Arc, Clamp-Scaled for ALL Landscape Phones!) === */}
      {/* Large Primary Right Fire Button */}
      <button
        onTouchStart={(e) => { e.stopPropagation(); onFire(true); }}
        onTouchEnd={(e) => { e.stopPropagation(); onFire(false); }}
        onTouchCancel={(e) => { e.stopPropagation(); onFire(false); }}
        onMouseDown={() => onFire(true)}
        onMouseUp={() => onFire(false)}
        style={{
          ...btnTransform('fire'),
          right: `calc(${safeR} + clamp(48px, 13vh, 60px))`,
          bottom: `calc(${safeB} + clamp(50px, 13.5vh, 62px))`,
          width: fireMain,
          height: fireMain,
        }}
        className={`${circleBase} fixed ring-2 ring-white/25 bg-[#1a1f26]/65`}
        aria-label="إطلاق نار"
      >
        <BulletFireIcon className="h-[54%] w-[54%] text-white" />
      </button>

      {/* Right Vertical Edge: Scope & Jump */}
      <button
        onClick={onToggleAds}
        style={{
          ...btnTransform('ads'),
          right: safeR,
          bottom: `calc(${safeB} + clamp(102px, 28vh, 132px))`,
          width: actSize,
          height: actSize,
        }}
        className={`${circleBase} fixed ${ads ? 'border-amber-400 bg-amber-500/35 text-amber-300' : ''}`}
        aria-label="فتح المنظار"
      >
        <ScopeCrosshairIcon className="h-[58%] w-[58%]" />
      </button>

      <button
        onClick={onJump}
        style={{
          ...btnTransform('jump'),
          right: safeR,
          bottom: `calc(${safeB} + clamp(52px, 14vh, 68px))`,
          width: actSize,
          height: actSize,
        }}
        className={`${circleBase} fixed`}
        aria-label="قفز"
      >
        <JumpSoldierIcon className="h-[56%] w-[56%]" />
      </button>

      {/* Right Bottom Edge Row: Reload / Crouch / Prone */}
      <div
        className="fixed flex items-center gap-1.5"
        style={{
          right: safeR,
          bottom: safeB,
        }}
      >
        <button
          onClick={onReload}
          style={{ ...btnTransform('reload'), width: smallSize, height: smallSize }}
          className={circleBase}
          aria-label="إعادة تلقيم"
        >
          <ReloadBulletsIcon className="h-[56%] w-[56%]" />
        </button>

        <button
          onClick={onCrouch}
          style={{ ...btnTransform('crouch'), width: smallSize, height: smallSize }}
          className={circleBase}
          aria-label="انحناء"
        >
          <CrouchSoldierIcon className="h-[56%] w-[56%]" />
        </button>

        <button
          onClick={onProne}
          style={{ ...btnTransform('prone'), width: smallSize, height: smallSize }}
          className={circleBase}
          aria-label="استلقاء"
        >
          <ProneSoldierIcon className="h-[56%] w-[56%]" />
        </button>
      </div>
    </div>
  );
}
