import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Save, SlidersHorizontal, X } from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  type GameSettings,
  type MobileButtonKey,
  type MobileButtonLayout,
} from '../shared/gameData.ts';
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

interface HudLayoutEditorProps {
  initialLayout: GameSettings['mobileButtons'];
  onSave: (nextLayout: GameSettings['mobileButtons']) => void;
  onClose: () => void;
}

const CONTROL_LABELS: Record<MobileButtonKey, string> = {
  joystick: 'عصا الحركة',
  fireLeft: 'إطلاق النار (يسار)',
  fire: 'إطلاق النار الرئيسي',
  ads: 'فتح المنظار',
  jump: 'القفز',
  crouch: 'الانحناء',
  prone: 'الاستلقاء',
  reload: 'إعادة التلقيم',
  grenade: 'القنبلة',
  heal: 'العلاج',
  bag: 'الحقيبة',
  weaponSlot: 'شريط الأسلحة والصحة',
  minimap: 'الخريطة المصغرة',
};

function mergeLayout(raw: GameSettings['mobileButtons']): Record<MobileButtonKey, MobileButtonLayout> {
  const out = {} as Record<MobileButtonKey, MobileButtonLayout>;
  (Object.keys(DEFAULT_SETTINGS.mobileButtons) as MobileButtonKey[]).forEach((k) => {
    out[k] = { ...DEFAULT_SETTINGS.mobileButtons[k], ...(raw?.[k] ?? {}) };
  });
  return out;
}

export function HudLayoutEditor({ initialLayout, onSave, onClose }: HudLayoutEditorProps) {
  const [draft, setDraft] = useState<Record<MobileButtonKey, MobileButtonLayout>>(() =>
    mergeLayout(initialLayout),
  );
  const [selected, setSelected] = useState<MobileButtonKey>('fire');
  const dragRef = useRef<{
    key: MobileButtonKey;
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  } | null>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const active = dragRef.current;
      if (!active) return;
      const dx = Math.round(e.clientX - active.startX);
      const dy = Math.round(e.clientY - active.startY);
      const nx = Math.max(-280, Math.min(280, active.origOffsetX + dx));
      const ny = Math.max(-220, Math.min(220, active.origOffsetY + dy));
      setDraft((prev) => ({
        ...prev,
        [active.key]: { ...prev[active.key], offsetX: nx, offsetY: ny },
      }));
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const beginDrag = (key: MobileButtonKey, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSelected(key);
    const cur = draft[key];
    dragRef.current = {
      key,
      startX: e.clientX,
      startY: e.clientY,
      origOffsetX: cur.offsetX,
      origOffsetY: cur.offsetY,
    };
  };

  const updateSelected = (field: 'scale' | 'opacity', val: number) => {
    setDraft((prev) => ({
      ...prev,
      [selected]: { ...prev[selected], [field]: val },
    }));
  };

  const resetAll = () => {
    setDraft(mergeLayout(DEFAULT_SETTINGS.mobileButtons));
  };

  const resetOne = () => {
    setDraft((prev) => ({
      ...prev,
      [selected]: { ...DEFAULT_SETTINGS.mobileButtons[selected] },
    }));
  };

  const cfgStyle = (key: MobileButtonKey): React.CSSProperties => {
    const cfg = draft[key];
    return {
      transform: `translate(${cfg.offsetX}px, ${cfg.offsetY}px) scale(${cfg.scale})`,
      opacity: cfg.opacity,
    };
  };

  const ringCls = (key: MobileButtonKey) =>
    selected === key
      ? 'ring-2 ring-amber-400 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
      : 'border-white/40 hover:border-sky-300';

  const circleBase =
    'fixed flex items-center justify-center rounded-full border bg-[#12161b]/75 text-white cursor-grab active:cursor-grabbing touch-none select-none';

  const safeL = 'max(10px, env(safe-area-inset-left, 0px))';
  const safeR = 'max(10px, env(safe-area-inset-right, 0px))';
  const safeB = 'max(6px, env(safe-area-inset-bottom, 0px))';
  const safeT = 'max(6px, env(safe-area-inset-top, 0px))';

  const joySize = 'clamp(76px, 21vh, 102px)';
  const fireMain = 'clamp(56px, 16vh, 74px)';
  const fireLeft = 'clamp(44px, 13vh, 58px)';
  const actSize = 'clamp(38px, 10.8vh, 46px)';
  const smallSize = 'clamp(34px, 9.5vh, 42px)';

  const selCfg = draft[selected];

  return (
    <div
      className="fixed inset-0 z-[60] bg-[#2a2e34] text-white overflow-hidden select-none"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
        backgroundSize: '36px 36px',
      }}
      data-ui="true"
      dir="ltr"
    >
      {/* Center Crosshair Guide */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center opacity-25">
        <div className="h-8 w-8 border border-white/50 rounded-full flex items-center justify-center">
          <div className="h-1.5 w-1.5 bg-white rounded-full" />
        </div>
      </div>

      {/* Top Layout Toolbar (Layout 1 | Reset | Save | Close) */}
      <div
        className="fixed left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 w-[min(96vw,540px)]"
        style={{ top: safeT }}
      >
        <div className="flex items-center justify-between gap-1.5 w-full bg-[#15181d]/95 border border-white/20 px-2.5 py-1.5 shadow-2xl">
          <div className="px-2.5 py-1 bg-[#252a33] border border-amber-400/60 text-[11px] font-black text-amber-300">
            Layout 1
          </div>

          <div className="flex items-center gap-1.5" dir="rtl">
            <button
              type="button"
              onClick={resetAll}
              className="flex items-center gap-1 px-2.5 py-1 bg-[#d8ecee] hover:bg-white text-[#12161b] text-[11px] font-extrabold cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>إعادة ضبط</span>
            </button>

            <button
              type="button"
              onClick={() => onSave(draft)}
              className="flex items-center gap-1 px-3 py-1 bg-gradient-to-b from-[#fae04f] to-[#d99316] hover:brightness-105 text-[#1a1202] text-[11px] font-black cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>حفظ</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center bg-[#23272e] border border-white/20 hover:border-red-400 text-white cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Selected Control Inspector: Size & Opacity */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 w-full bg-[#12161b]/92 border border-white/15 px-3 py-1.5 text-[10px] sm:text-[11px] shadow-xl"
          dir="rtl"
        >
          <div className="flex items-center gap-1.5 font-extrabold text-amber-300">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{CONTROL_LABELS[selected]}</span>
          </div>

          <div className="flex items-center gap-3 flex-1 justify-end min-w-[200px]">
            <label className="flex items-center gap-1.5">
              <span className="text-slate-300">الحجم</span>
              <input
                type="range"
                min={0.65}
                max={1.45}
                step={0.05}
                value={selCfg.scale}
                onChange={(e) => updateSelected('scale', Number(e.target.value))}
                className="w-16 sm:w-22 accent-amber-400 cursor-pointer"
              />
              <span className="font-mono-num text-white w-8 text-left">
                {Math.round(selCfg.scale * 100)}%
              </span>
            </label>

            <label className="flex items-center gap-1.5">
              <span className="text-slate-300">الشفافية</span>
              <input
                type="range"
                min={0.3}
                max={1.0}
                step={0.05}
                value={selCfg.opacity}
                onChange={(e) => updateSelected('opacity', Number(e.target.value))}
                className="w-16 sm:w-22 accent-sky-400 cursor-pointer"
              />
              <span className="font-mono-num text-white w-8 text-left">
                {Math.round(selCfg.opacity * 100)}%
              </span>
            </label>

            <button
              type="button"
              onClick={resetOne}
              className="px-2 py-0.5 bg-white/10 hover:bg-white/20 text-[10px] font-bold text-slate-200 cursor-pointer"
            >
              تصفير
            </button>
          </div>
        </div>
      </div>

      {/* Top-Right Minimap Preview */}
      <div
        onPointerDown={(e) => beginDrag('minimap', e)}
        style={{
          ...cfgStyle('minimap'),
          top: safeT,
          right: safeR,
        }}
        className={`fixed h-20 w-20 sm:h-24 sm:w-24 rounded-sm border bg-[#101816]/85 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none ${ringCls('minimap')}`}
      >
        <div className="text-[9px] font-bold text-emerald-300">الخريطة</div>
        <span className="mt-1 h-2 w-2 rounded-full bg-amber-400" />
      </div>

      {/* Left Cluster: Secondary Fire + Joystick + Bag / Heal / Grenade */}
      <div
        onPointerDown={(e) => beginDrag('fireLeft', e)}
        style={{
          ...cfgStyle('fireLeft'),
          left: `calc(${safeL} + 4px)`,
          bottom: `calc(${safeB} + clamp(128px, 34vh, 164px))`,
          width: fireLeft,
          height: fireLeft,
        }}
        className={`${circleBase} ${ringCls('fireLeft')}`}
      >
        <BulletFireIcon className="h-[54%] w-[54%]" />
      </div>

      <div
        onPointerDown={(e) => beginDrag('joystick', e)}
        style={{
          ...cfgStyle('joystick'),
          left: `calc(${safeL} + 10px)`,
          bottom: `calc(${safeB} + clamp(44px, 12vh, 54px))`,
          width: joySize,
          height: joySize,
        }}
        className={`${circleBase} border-2 ${ringCls('joystick')}`}
      >
        <div className="h-[44%] w-[44%] rounded-full bg-white/35 border border-white/60" />
      </div>

      <div
        onPointerDown={(e) => beginDrag('bag', e)}
        style={{
          ...cfgStyle('bag'),
          left: safeL,
          bottom: safeB,
          width: smallSize,
          height: smallSize,
        }}
        className={`${circleBase} ${ringCls('bag')}`}
      >
        <BackpackOutlineIcon className="h-[54%] w-[54%]" />
      </div>

      <div
        onPointerDown={(e) => beginDrag('heal', e)}
        style={{
          ...cfgStyle('heal'),
          left: `calc(${safeL} + clamp(40px, 11vh, 48px))`,
          bottom: safeB,
          width: smallSize,
          height: smallSize,
        }}
        className={`${circleBase} text-emerald-300 font-bold text-base ${ringCls('heal')}`}
      >
        +
      </div>

      <div
        onPointerDown={(e) => beginDrag('grenade', e)}
        style={{
          ...cfgStyle('grenade'),
          left: `calc(${safeL} + clamp(80px, 22vh, 96px))`,
          bottom: safeB,
          width: smallSize,
          height: smallSize,
        }}
        className={`${circleBase} text-amber-300 ${ringCls('grenade')}`}
      >
        <GrenadeOutlineIcon className="h-[52%] w-[52%]" />
      </div>

      {/* Bottom-Center Weapon Dock */}
      <div
        onPointerDown={(e) => beginDrag('weaponSlot', e)}
        style={{
          ...cfgStyle('weaponSlot'),
          left: '50%',
          bottom: safeB,
          marginLeft: '-88px',
        }}
        className={`fixed w-[176px] rounded-sm border bg-[#14191f]/85 px-3 py-2 text-center cursor-grab active:cursor-grabbing touch-none ${ringCls('weaponSlot')}`}
      >
        <div className="text-[10px] font-bold text-white">M4A1 · 30/90</div>
        <div className="mt-1 h-2 w-full bg-white/80 rounded-[1px]" />
      </div>

      {/* Right Cluster: Primary Fire + ADS + Jump + Reload/Crouch/Prone */}
      <div
        onPointerDown={(e) => beginDrag('fire', e)}
        style={{
          ...cfgStyle('fire'),
          right: `calc(${safeR} + clamp(48px, 13vh, 60px))`,
          bottom: `calc(${safeB} + clamp(50px, 13.5vh, 62px))`,
          width: fireMain,
          height: fireMain,
        }}
        className={`${circleBase} ring-2 ${ringCls('fire')}`}
      >
        <BulletFireIcon className="h-[54%] w-[54%]" />
      </div>

      <div
        onPointerDown={(e) => beginDrag('ads', e)}
        style={{
          ...cfgStyle('ads'),
          right: safeR,
          bottom: `calc(${safeB} + clamp(102px, 28vh, 132px))`,
          width: actSize,
          height: actSize,
        }}
        className={`${circleBase} ${ringCls('ads')}`}
      >
        <ScopeCrosshairIcon className="h-[58%] w-[58%]" />
      </div>

      <div
        onPointerDown={(e) => beginDrag('jump', e)}
        style={{
          ...cfgStyle('jump'),
          right: safeR,
          bottom: `calc(${safeB} + clamp(52px, 14vh, 68px))`,
          width: actSize,
          height: actSize,
        }}
        className={`${circleBase} ${ringCls('jump')}`}
      >
        <JumpSoldierIcon className="h-[56%] w-[56%]" />
      </div>

      <div
        onPointerDown={(e) => beginDrag('reload', e)}
        style={{
          ...cfgStyle('reload'),
          right: `calc(${safeR} + clamp(80px, 22vh, 96px))`,
          bottom: safeB,
          width: smallSize,
          height: smallSize,
        }}
        className={`${circleBase} ${ringCls('reload')}`}
      >
        <ReloadBulletsIcon className="h-[56%] w-[56%]" />
      </div>

      <div
        onPointerDown={(e) => beginDrag('crouch', e)}
        style={{
          ...cfgStyle('crouch'),
          right: `calc(${safeR} + clamp(40px, 11vh, 48px))`,
          bottom: safeB,
          width: smallSize,
          height: smallSize,
        }}
        className={`${circleBase} ${ringCls('crouch')}`}
      >
        <CrouchSoldierIcon className="h-[56%] w-[56%]" />
      </div>

      <div
        onPointerDown={(e) => beginDrag('prone', e)}
        style={{
          ...cfgStyle('prone'),
          right: safeR,
          bottom: safeB,
          width: smallSize,
          height: smallSize,
        }}
        className={`${circleBase} ${ringCls('prone')}`}
      >
        <ProneSoldierIcon className="h-[56%] w-[56%]" />
      </div>
    </div>
  );
}
