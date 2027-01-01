import type { GearLevel, LootKind, WeaponId } from '../shared/gameData.ts';
import { ARMOR_VEST_IMAGES, getBackpackSkin, getHelmetSkin } from '../shared/gearSkins.ts';
import { SHOP_IMAGES } from '../shared/shopCatalog.ts';
import { getWeaponSkin } from '../shared/weaponSkins.ts';

interface IconProps {
  className?: string;
}

/** Crisp white weapon silhouette SVGs matching the pro tactical HUD weapon dock */
export function WeaponSilhouette({ weaponId, className = 'h-7 w-auto' }: { weaponId: WeaponId; className?: string }) {
  switch (weaponId) {
    case 'm4a1':
      return (
        <svg viewBox="0 0 140 42" fill="currentColor" className={className} aria-hidden="true">
          <path d="M6 17h18l2-4h8l2 4h14v-3h22v3h8v-2h14v2h10l3 2h25v3h-23l-2 2H85l-2 2h-8l-1 11h-6l-1-10-4-1v7h-8l2-11h-9v8h-6l-2-7-4 1-14 3v-7H6v-6z" />
          <rect x="46" y="8" width="18" height="5" rx="1" />
          <rect x="116" y="18" width="18" height="2.5" rx="1" />
          <path d="M77 25h7l3 13h-6z" />
        </svg>
      );
    case 'akm':
      return (
        <svg viewBox="0 0 140 42" fill="currentColor" className={className} aria-hidden="true">
          <path d="M4 16l20 2 6-3h10l4 2h30l4-2h16l6 2h12l2 2h16v3h-16l-2 2H84l-3 3h-7l-4 10h-7l2-9-5-1-3 8h-7l2-10-6 1-20 5-2-9z" />
          <path d="M72 24h7l6 13-6 2-7-13z" />
          <rect x="114" y="18" width="22" height="2.5" rx="1" />
        </svg>
      );
    case 'mp5':
      return (
        <svg viewBox="0 0 120 42" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 16h24l2-3h30l4 3h22l2 2h12v3H96l-3 3H78l-2 10h-6l-1-9-6-1-3 9h-6l2-10-8 1-14 4-4-2v-6H12v-4z" />
          <path d="M62 24h5l4 13h-5z" />
          <rect x="42" y="10" width="11" height="4" rx="1" />
        </svg>
      );
    case 'm870':
      return (
        <svg viewBox="0 0 140 42" fill="currentColor" className={className} aria-hidden="true">
          <path d="M4 22l26-6h30l4 1h68v3H68l-2 3h18v4H62l-6 1-8 6h-8l4-7-10 1-24 6-6-12z" />
          <rect x="86" y="16" width="48" height="2.5" rx="1" />
          <rect x="64" y="21" width="24" height="5" rx="1" />
        </svg>
      );
    case 'awm':
      return (
        <svg viewBox="0 0 156 42" fill="currentColor" className={className} aria-hidden="true">
          <path d="M4 18h28l4-2h34l4 2h30l2 1h44v2.5h-44l-4 2H74l-4 4H54l-2 9h-7l1-8-10 1-14 3-14-1V18z" />
          <rect x="40" y="9" width="38" height="6" rx="2" />
          <rect x="47" y="14" width="4" height="4" />
          <rect x="67" y="14" width="4" height="4" />
          <rect x="142" y="16.5" width="10" height="5.5" rx="1" />
          <path d="M104 23l6 11h-3l-5-11z" />
        </svg>
      );
    case 'glock17':
    case 'deagle':
    default:
      return (
        <svg viewBox="0 0 80 44" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 10h48l4 2v7h-18l-2 3H34l-3 16H17l5-17-6-2v-3H12v-6z" />
          <rect x="29" y="19" width="11" height="5" fill="none" stroke="currentColor" strokeWidth="2.5" />
        </svg>
      );
  }
}

export function BulletFireIcon({ className = 'h-8 w-8' }: IconProps) {
  return (
    <svg viewBox="0 0 40 40" fill="currentColor" className={className} aria-hidden="true">
      <path d="M29.5 6.5c2.2 1 3.7 2.8 4 4.2l-13.8 14.5-6.9-6.9L27.3 4.5c.8.5 1.5 1.2 2.2 2zM11.4 19.7l6.9 6.9-3.6 3.6-6.9-6.9 3.6-3.6zM6.5 24.8l6.7 6.7-2.6 2.5-6.6-6.6 2.5-2.6z" />
    </svg>
  );
}

export function ScopeCrosshairIcon({ className = 'h-7 w-7' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2.2" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="10.5" />
      <line x1="18" y1="3" x2="18" y2="11" />
      <line x1="18" y1="25" x2="18" y2="33" />
      <line x1="3" y1="18" x2="11" y2="18" />
      <line x1="25" y1="18" x2="33" y2="18" />
      <circle cx="18" cy="18" r="2" fill="currentColor" />
    </svg>
  );
}

export function ReloadBulletsIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <path d="M28.5 15.5A11 11 0 0 0 8.8 11.4M7.5 20.5A11 11 0 0 0 27.2 24.6" strokeLinecap="round" />
      <path d="M8.2 7.5v4.5h4.5M27.8 28.5V24h-4.5" strokeLinecap="round" strokeLinejoin="round" />
      <g fill="currentColor" stroke="none">
        <rect x="14.5" y="13.5" width="2.6" height="9.5" rx="1" transform="rotate(28 15.8 18)" />
        <rect x="19.5" y="13.5" width="2.6" height="9.5" rx="1" transform="rotate(28 20.8 18)" />
      </g>
    </svg>
  );
}

export function JumpSoldierIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="currentColor" className={className} aria-hidden="true">
      <circle cx="20" cy="7.5" r="3" />
      <path d="M18.5 12l-5 5 2 3 4-2.5 2.5 3.5-5.5 5 2.5 2.5 6.8-6 3.7 5.5 2.8-1.6-4.2-6.5-2-3.4 4.4-2.2-1.2-2.6-6.2 1.8-4.1-1.5z" />
    </svg>
  );
}

export function CrouchSoldierIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="currentColor" className={className} aria-hidden="true">
      <circle cx="19" cy="10" r="3" />
      <path d="M17.5 14.2l-5.5 4.8 1.8 2.8 4.2-2.6 1 5.3-5.2 2.2 1 3 6.8-2.6 1.5 3.4h3.2l-2.6-6.5-1.2-5 5.8-.2V16l-6.2-.8-4.6-1z" />
      <rect x="23" y="15.8" width="9" height="2" rx="0.8" />
    </svg>
  );
}

export function ProneSoldierIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="currentColor" className={className} aria-hidden="true">
      <circle cx="25.5" cy="17.5" r="2.7" />
      <path d="M4.5 22.8l7.5-1.2 4.5-2.6 7 .4 3 1.4 3.5-.5v2.4l-5 .5-8 1.5-5.5-.3-7 .8v-2.4z" />
      <rect x="27" y="19.6" width="6.5" height="1.8" rx="0.7" />
    </svg>
  );
}

export function GrenadeOutlineIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <ellipse cx="18" cy="21" rx="7.5" ry="9.5" />
      <path d="M11 18h14M11 24h14M18 11.5v19M14.5 11.5V8h7v3.5" strokeLinecap="round" />
      <path d="M21.5 9c3.5 0 5.5 2.2 5.5 5" strokeLinecap="round" />
      <circle cx="26.5" cy="9.5" r="2" />
    </svg>
  );
}

export function BackpackOutlineIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <path d="M13 10.5V8a5 5 0 0 1 10 0v2.5" strokeLinecap="round" />
      <rect x="8.5" y="11" width="19" height="19" rx="5" />
      <rect x="12.5" y="18.5" width="11" height="8" rx="2" />
      <path d="M12.5 15h11" strokeLinecap="round" />
    </svg>
  );
}

export function ShopCartIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <path d="M4 6h4l3 14h13l3-10H9.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12.5" cy="25.5" r="2" />
      <circle cx="22.5" cy="25.5" r="2" />
    </svg>
  );
}

export function MissionsClipIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <rect x="7" y="6" width="18" height="21" rx="2.5" />
      <path d="M12 4.5h8v4h-8z" fill="currentColor" />
      <path d="M11.5 14l2.2 2.2 4.5-4.5M11.5 21h9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CoinBadgeIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <span className={`inline-flex items-center justify-center rounded-full bg-amber-400 text-[#1b1406] font-extrabold text-[10px] leading-none border border-amber-200 ${className}`}>
      C
    </span>
  );
}

export function UcBadgeIcon({ className = 'h-4 w-6' }: IconProps) {
  return (
    <span className={`inline-flex items-center justify-center rounded bg-gradient-to-b from-amber-300 to-amber-500 text-[#1b1406] font-extrabold text-[9px] tracking-tight leading-none px-1.5 border border-amber-100/90 shadow-sm ${className}`}>
      AK
    </span>
  );
}

/** Crisp studio photo or detailed tactical SVG thumbnail for every loot/backpack/inventory item */
export function LootItemThumb({
  kind,
  itemId,
  level,
  skinId,
  equippedSkins,
  helmetSkinId,
  backpackSkinId,
  className = 'h-10 w-10',
}: {
  kind: LootKind;
  itemId: string;
  level?: GearLevel;
  skinId?: string | null;
  equippedSkins?: Partial<Record<WeaponId, string>>;
  helmetSkinId?: string | null;
  backpackSkinId?: string | null;
  className?: string;
}) {
  // Real weapon artwork & equipped weapon skins
  if (kind === 'weapon') {
    const skin = getWeaponSkin(itemId as WeaponId, skinId ?? equippedSkins?.[itemId as WeaponId]);
    if (skin) {
      return (
        <img
          src={skin.image}
          alt={skin.nameAr}
          referrerPolicy="no-referrer"
          className={`object-contain rounded-sm ${className}`}
        />
      );
    }
    const imgMap: Partial<Record<string, string>> = {
      m4a1: SHOP_IMAGES.m4a1,
      akm: SHOP_IMAGES.akm,
      awm: SHOP_IMAGES.awm,
      m870: SHOP_IMAGES.m870,
      mp5: SHOP_IMAGES.mp5,
    };
    const img = imgMap[itemId];
    if (img) {
      const isCutout = itemId === 'awm' || itemId === 'm870' || itemId === 'mp5';
      return (
        <img
          src={img}
          alt={itemId}
          referrerPolicy="no-referrer"
          className={`${isCutout ? 'object-contain' : 'object-cover'} rounded-sm ${className}`}
        />
      );
    }
    return (
      <div className={`flex items-center justify-center text-slate-100 ${className}`}>
        <WeaponSilhouette weaponId={itemId as WeaponId} className="w-full h-auto max-h-full" />
      </div>
    );
  }

  if (kind === 'ammo') {
    const palette: Record<string, { box: string; lid: string; label: string }> = {
      '5.56': { box: '#3b6b3f', lid: '#4f8953', label: '5.56' },
      '7.62': { box: '#8a6b35', lid: '#b08b49', label: '7.62' },
      '9mm': { box: '#355c7d', lid: '#4a7ea8', label: '9mm' },
      '12ga': { box: '#8c2f39', lid: '#b23e4a', label: '12G' },
      '.300': { box: '#5a3d7a', lid: '#76529e', label: '.300' },
    };
    const c = palette[itemId] ?? { box: '#4b5563', lid: '#6b7280', label: itemId };
    return (
      <svg viewBox="0 0 64 48" className={className} aria-hidden="true">
        <rect x="6" y="13" width="52" height="29" rx="3" fill={c.box} stroke="#111827" strokeWidth="2" />
        <path d="M6 17l12-9h34l6 9z" fill={c.lid} stroke="#111827" strokeWidth="1.5" />
        <rect x="12" y="21" width="22" height="14" rx="1.5" fill="#181c22" opacity="0.82" />
        <text x="23" y="31" textAnchor="middle" fill="#f8fafc" fontSize="8.5" fontWeight="bold" fontFamily="monospace">
          {c.label}
        </text>
        <g fill="#d4af37">
          <rect x="40" y="22" width="3.5" height="12" rx="1" />
          <rect x="45.5" y="22" width="3.5" height="12" rx="1" />
          <rect x="51" y="22" width="3.5" height="12" rx="1" />
        </g>
      </svg>
    );
  }

  if (kind === 'helmet') {
    const lv = level ?? 1;
    const hSkin = getHelmetSkin(helmetSkinId);
    return (
      <img
        src={hSkin.image}
        alt={`خوذة Lv.${lv}`}
        referrerPolicy="no-referrer"
        className={`object-contain rounded-sm ${className}`}
      />
    );
  }

  if (kind === 'armor') {
    const lv = (level && level >= 1 && level <= 3 ? level : 1) as 1 | 2 | 3;
    return (
      <img
        src={ARMOR_VEST_IMAGES[lv]}
        alt={`درع Lv.${lv}`}
        referrerPolicy="no-referrer"
        className={`object-contain rounded-sm ${className}`}
      />
    );
  }

  if (kind === 'backpack') {
    const lv = level ?? 1;
    const bSkin = getBackpackSkin(backpackSkinId);
    return (
      <img
        src={bSkin.image}
        alt={`حقيبة Lv.${lv}`}
        referrerPolicy="no-referrer"
        className={`object-contain rounded-sm ${className}`}
      />
    );
  }

  if (kind === 'scope') {
    const accent = itemId === 'sniper' ? '#f59e0b' : itemId === 'x4' ? '#a855f7' : itemId === 'x2' ? '#3b82f6' : '#ef4444';
    return (
      <svg viewBox="0 0 64 48" className={className} aria-hidden="true">
        {itemId === 'red_dot' || itemId === 'holographic' ? (
          <>
            <rect x="16" y="28" width="32" height="9" rx="2" fill="#262c34" stroke="#0f1419" strokeWidth="2" />
            <rect x="20" y="11" width="24" height="18" rx="3" fill="#1b2026" stroke="#475569" strokeWidth="2" />
            <rect x="23" y="14" width="18" height="12" rx="1.5" fill="#38bdf8" opacity="0.28" />
            <circle cx="32" cy="20" r="2.8" fill={accent} />
            {itemId === 'holographic' && <circle cx="32" cy="20" r="5.5" fill="none" stroke={accent} strokeWidth="1.2" />}
          </>
        ) : (
          <>
            <rect x="14" y="29" width="36" height="7" rx="2" fill="#262c34" />
            <rect x="6" y="17" width="14" height="14" rx="2" fill="#1f252d" stroke="#475569" strokeWidth="1.8" />
            <rect x="18" y="19" width="26" height="10" fill="#262d36" stroke="#475569" strokeWidth="1.5" />
            <rect x="42" y="14" width="16" height="20" rx="2.5" fill="#1b2026" stroke={accent} strokeWidth="1.8" />
            <rect x="27" y="12" width="8" height="7" rx="1" fill="#3a424d" />
            <line x1="56" y1="18" x2="56" y2="30" stroke="#38bdf8" strokeWidth="2.5" opacity="0.7" />
          </>
        )}
      </svg>
    );
  }

  if (kind === 'grenade') {
    const body = itemId === 'frag' ? '#4a5d3f' : itemId === 'smoke' ? '#64748b' : '#cbd5e1';
    const band = itemId === 'frag' ? '#f59e0b' : itemId === 'smoke' ? '#38bdf8' : '#fef08a';
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="26" y="10" width="12" height="9" rx="2" fill="#334155" />
        <path d="M38 14c6 0 10 4 10 10" fill="none" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
        <circle cx="49" cy="14" r="4" fill="none" stroke="#e2e8f0" strokeWidth="2" />
        {itemId === 'frag' ? (
          <>
            <ellipse cx="32" cy="37" rx="14" ry="17" fill={body} stroke="#0f1419" strokeWidth="2.5" />
            <path d="M19 32h26M19 42h26M32 20v34" stroke="#1e2919" strokeWidth="2" opacity="0.65" />
          </>
        ) : (
          <>
            <rect x="21" y="19" width="22" height="35" rx="4" fill={body} stroke="#0f1419" strokeWidth="2.5" />
            <rect x="21" y="30" width="22" height="6" fill={band} />
          </>
        )}
      </svg>
    );
  }

  // heal
  const isMed = itemId === 'medkit';
  return (
    <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
      {isMed ? (
        <>
          <path d="M24 14v-4a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4" fill="none" stroke="#94a3b8" strokeWidth="3" />
          <rect x="8" y="14" width="48" height="34" rx="5" fill="#f1f5f9" stroke="#334155" strokeWidth="2.5" />
          <rect x="28" y="21" width="8" height="20" rx="1" fill="#dc2626" />
          <rect x="22" y="27" width="20" height="8" rx="1" fill="#dc2626" />
        </>
      ) : (
        <>
          <rect x="10" y="16" width="44" height="24" rx="6" fill="#e2e8f0" stroke="#475569" strokeWidth="2.5" transform="rotate(-10 32 28)" />
          <rect x="24" y="17" width="16" height="22" fill="#cbd5e1" transform="rotate(-10 32 28)" />
          <rect x="29" y="22" width="6" height="12" rx="1" fill="#ef4444" transform="rotate(-10 32 28)" />
          <rect x="26" y="25" width="12" height="6" rx="1" fill="#ef4444" transform="rotate(-10 32 28)" />
        </>
      )}
    </svg>
  );
}

