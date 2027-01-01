import { useState } from 'react';
import { Check, Copy, LogIn, LogOut, RotateCcw, Save, X } from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  SCOPES,
  type GameSettings,
  type ScopeId,
} from '../shared/gameData.ts';

interface SettingsPanelProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
  // Real Account props (optional so Settings still works cleanly in-match)
  signedIn?: boolean;
  userEmail?: string | null;
  playerName?: string;
  playerCode?: string;
  connected?: boolean;
  onSaveName?: (name: string) => void;
  onSignIn?: () => void;
  onSignOut?: () => void;
}

type TabId = 'account' | 'controls' | 'graphics' | 'sensitivity' | 'crosshair' | 'audio';
type CrosshairStyle = 'cross' | 'open' | 'circle' | 'dot';

const CROSSHAIR_COLORS: Array<{ id: string; hex: string; label: string }> = [
  { id: 'white', hex: '#ffffff', label: 'أبيض' },
  { id: 'red', hex: '#ef4444', label: 'أحمر' },
  { id: 'yellow', hex: '#eab308', label: 'أصفر' },
  { id: 'green', hex: '#22c55e', label: 'أخضر' },
  { id: 'cyan', hex: '#06b6d4', label: 'سماوي' },
  { id: 'blue', hex: '#3b82f6', label: 'أزرق' },
  { id: 'magenta', hex: '#d946ef', label: 'أرجواني' },
  { id: 'pink', hex: '#fb7185', label: 'وردي' },
  { id: 'black', hex: '#111827', label: 'أسود' },
];

const CROSSHAIR_STYLES: Array<{ id: CrosshairStyle; label: string }> = [
  { id: 'cross', label: 'صليب قياسي' },
  { id: 'open', label: 'مفتوح' },
  { id: 'circle', label: 'دائري' },
  { id: 'dot', label: 'نقطة' },
];

function CrosshairGraphic({
  color,
  style,
  size = 28,
}: {
  color: string;
  style: CrosshairStyle;
  size?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      {style === 'cross' && (
        <>
          <line x1="16" y1="3" x2="16" y2="12" stroke={color} strokeWidth="2.2" />
          <line x1="16" y1="20" x2="16" y2="29" stroke={color} strokeWidth="2.2" />
          <line x1="3" y1="16" x2="12" y2="16" stroke={color} strokeWidth="2.2" />
          <line x1="20" y1="16" x2="29" y2="16" stroke={color} strokeWidth="2.2" />
          <circle cx="16" cy="16" r="1.5" fill={color} />
        </>
      )}
      {style === 'open' && (
        <>
          <line x1="16" y1="19" x2="16" y2="28" stroke={color} strokeWidth="2.2" />
          <line x1="4" y1="14" x2="12" y2="14" stroke={color} strokeWidth="2.2" />
          <line x1="20" y1="14" x2="28" y2="14" stroke={color} strokeWidth="2.2" />
        </>
      )}
      {style === 'circle' && (
        <>
          <circle cx="16" cy="16" r="9.5" stroke={color} strokeWidth="2.1" />
          <circle cx="16" cy="16" r="2.2" fill={color} />
        </>
      )}
      {style === 'dot' && <circle cx="16" cy="16" r="2.8" fill={color} />}
    </svg>
  );
}

export function SettingsPanel({
  settings,
  onChange,
  onClose,
  signedIn = false,
  userEmail = null,
  playerName = '',
  playerCode = '',
  connected = false,
  onSaveName,
  onSignIn,
  onSignOut,
}: SettingsPanelProps) {
  const [tab, setTab] = useState<TabId>('graphics');
  const [draftName, setDraftName] = useState(playerName);
  const [copiedCode, setCopiedCode] = useState(false);

  const chColor = settings.crosshairColor ?? '#ffffff';
  const chStyle: CrosshairStyle = settings.crosshairStyle ?? 'cross';

  const update = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    onChange({ ...settings, [key]: val });
  };

  const updateScopeSens = (scopeId: ScopeId, val: number) => {
    onChange({
      ...settings,
      scopeSens: { ...settings.scopeSens, [scopeId]: val },
    });
  };

  const updateMobileBtn = (
    btn: keyof GameSettings['mobileButtons'],
    field: 'scale' | 'opacity' | 'offsetX' | 'offsetY',
    val: number,
  ) => {
    onChange({
      ...settings,
      mobileButtons: {
        ...settings.mobileButtons,
        [btn]: { ...settings.mobileButtons[btn], [field]: val },
      },
    });
  };

  const copyCode = async () => {
    if (!playerCode) return;
    try {
      await navigator.clipboard.writeText(playerCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: 'account', label: 'الحساب' },
    { id: 'controls', label: 'عناصر التحكم' },
    { id: 'graphics', label: 'الرسومات الجرافيكية' },
    { id: 'sensitivity', label: 'الحساسية' },
    { id: 'crosshair', label: 'نقطة التصويب' },
    { id: 'audio', label: 'الصوت' },
  ];

  const activeTitle = tabs.find((t) => t.id === tab)?.label ?? 'الإعدادات';

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col bg-[#1b1c1f] text-[#e5e7eb] select-none overflow-hidden"
      data-ui="true"
      dir="ltr"
    >
      {/* Main PUBG-Style Split: Left Content Area + Far-Right Vertical Tab Rail */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* LEFT CONTENT STAGE */}
        <div
          className="flex-1 min-w-0 flex flex-col overflow-hidden"
          style={{
            paddingTop: 'max(0px, env(safe-area-inset-top, 0px))',
            paddingBottom: 'max(0px, env(safe-area-inset-bottom, 0px))',
            paddingLeft: 'max(0px, env(safe-area-inset-left, 0px))',
          }}
        >
          {/* Top Sub-Tab Strip (matches screenshots 705a44cd / 0a4417df) */}
          <div
            className="flex items-center justify-between gap-3 px-3 sm:px-6 h-11 sm:h-12 border-b border-white/15 bg-[#232528] shrink-0"
            dir="rtl"
          >
            <div className="flex items-center gap-2">
              <div className="relative bg-[#d4d6d9] text-[#111317] font-extrabold text-xs sm:text-sm px-5 py-1.5 border-b-[3px] border-[#2563eb] whitespace-nowrap">
                {activeTitle}
              </div>
            </div>
            <button
              onClick={() => onChange(DEFAULT_SETTINGS)}
              className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-slate-300 hover:text-amber-300 border border-white/15 bg-[#1b1c1f] px-2.5 py-1 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>إعادة الضبط</span>
            </button>
          </div>

          {/* Scrollable Settings Rows */}
          <div className="flex-1 min-h-0 overflow-y-auto wc-scroll px-3 sm:px-6 py-3 sm:py-5" dir="rtl">
            {/* === TAB 1: ACCOUNT (matches 0a4417df.jpg — real features only!) === */}
            {tab === 'account' && (
              <div className="flex flex-col max-w-4xl ml-auto">
                {/* Google Connection Row */}
                <div className="flex items-center justify-between gap-3 py-3.5 border-b border-white/10">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white">حساب Google</div>
                    <div className="text-xs text-slate-400 mt-0.5 truncate" dir="ltr">
                      {signedIn ? (userEmail || 'مرتبط بنجاح') : 'غير مرتبط — اللعب بحساب ضيف محلي'}
                    </div>
                  </div>
                  {signedIn ? (
                    onSignOut && (
                      <button
                        onClick={onSignOut}
                        className="shrink-0 flex items-center gap-1.5 bg-[#d4d6d9] text-[#111317] font-extrabold text-xs px-5 py-2 border-b-[3px] border-[#2563eb] hover:bg-white cursor-pointer whitespace-nowrap"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>تسجيل الخروج</span>
                      </button>
                    )
                  ) : (
                    onSignIn && (
                      <button
                        onClick={onSignIn}
                        className="shrink-0 flex items-center gap-1.5 bg-[#d4d6d9] text-[#111317] font-extrabold text-xs px-5 py-2 border-b-[3px] border-[#2563eb] hover:bg-white cursor-pointer whitespace-nowrap"
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        <span>ربط Google</span>
                      </button>
                    )
                  )}
                </div>

                {/* Live Server Status Row */}
                <div className="flex items-center justify-between gap-3 py-3.5 border-b border-white/10">
                  <div>
                    <div className="text-sm font-bold text-white">حالة الاتصال بالخادم</div>
                    <div className="text-xs text-slate-400 mt-0.5">اتصال اللعب الجماعي المباشر</div>
                  </div>
                  <div className={`text-sm font-extrabold font-mono-num ${connected ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {connected ? 'متصل — Online' : 'جارٍ الاتصال...'}
                  </div>
                </div>

                {/* Player Code Row */}
                {playerCode && (
                  <div className="flex items-center justify-between gap-3 py-3.5 border-b border-white/10">
                    <div>
                      <div className="text-sm font-bold text-white">كود الصداقة الخاص بك</div>
                      <div className="text-xs text-slate-400 mt-0.5">شاركه مع أصدقائك لإرسال طلب صداقة</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-num text-base font-extrabold tracking-widest text-amber-300" dir="ltr">
                        #{playerCode}
                      </span>
                      <button
                        onClick={copyCode}
                        className="flex items-center gap-1 bg-[#d4d6d9] text-[#111317] font-bold text-xs px-3.5 py-1.5 border-b-[3px] border-[#2563eb] hover:bg-white cursor-pointer whitespace-nowrap"
                      >
                        {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copiedCode ? 'تم النسخ' : 'نسخ'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Display Name Edit Row */}
                {onSaveName && (
                  <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 border-b border-white/10">
                    <div>
                      <div className="text-sm font-bold text-white">اسم اللاعب الظاهر</div>
                      <div className="text-xs text-slate-400 mt-0.5">يظهر فوق شخصيتك داخل الغرفة والمباراة</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={18}
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        className="w-40 sm:w-52 bg-[#111214] border border-white/20 px-3 py-1.5 text-sm text-white outline-none focus:border-[#2563eb]"
                      />
                      <button
                        onClick={() => onSaveName(draftName.trim() || playerName)}
                        className="flex items-center gap-1 bg-[#d4d6d9] text-[#111317] font-extrabold text-xs px-4 py-1.5 border-b-[3px] border-[#2563eb] hover:bg-white cursor-pointer whitespace-nowrap"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>حفظ</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* === TAB 2: GRAPHICS (matches cecc8dec.jpg — real features only!) === */}
            {tab === 'graphics' && (
              <div className="flex flex-col max-w-4xl ml-auto">
                {/* Graphics Quality Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 border-b border-white/10">
                  <div className="text-sm font-bold text-white">الرسومات</div>
                  <div className="flex items-center border border-white/20 bg-[#141518]">
                    {([
                      { id: 'low', label: 'سلسة' },
                      { id: 'medium', label: 'متوازنة' },
                      { id: 'high', label: 'عالية الدقة' },
                    ] as const).map((opt) => {
                      const active = settings.graphicsQuality === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => update('graphicsQuality', opt.id)}
                          className={`px-4 sm:px-6 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#d4d6d9] text-[#111317] border-b-[3px] border-[#2563eb]'
                              : 'text-slate-300 hover:bg-white/5 border-b-[3px] border-transparent'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Shadows Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 border-b border-white/10">
                  <div>
                    <div className="text-sm font-bold text-white">الظلال الواقعية</div>
                    <div className="text-xs text-slate-400 mt-0.5">إيقاف الظلال يرفع السلاسة على الأجهزة الضعيفة</div>
                  </div>
                  <div className="flex items-center border border-white/20 bg-[#141518]">
                    {([
                      { val: true, label: 'تفعيل' },
                      { val: false, label: 'تعطيل' },
                    ] as const).map((opt) => {
                      const active = settings.shadowsEnabled === opt.val;
                      return (
                        <button
                          key={String(opt.val)}
                          onClick={() => update('shadowsEnabled', opt.val)}
                          className={`px-6 sm:px-8 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#d4d6d9] text-[#111317] border-b-[3px] border-[#2563eb]'
                              : 'text-slate-300 hover:bg-white/5 border-b-[3px] border-transparent'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Default Camera Mode Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 py-3.5 border-b border-white/10">
                  <div>
                    <div className="text-sm font-bold text-white">منظور الكاميرا الافتراضي</div>
                    <div className="text-xs text-slate-400 mt-0.5">يمكنك التبديل داخل المباراة أيضاً بزر الكاميرا أو V</div>
                  </div>
                  <div className="flex items-center border border-white/20 bg-[#141518]">
                    {([
                      { id: 'tps', label: 'منظور الشخص الثالث' },
                      { id: 'fps', label: 'منظور الشخص الأول' },
                    ] as const).map((opt) => {
                      const active = settings.defaultCamera === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => update('defaultCamera', opt.id)}
                          className={`px-4 sm:px-6 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#d4d6d9] text-[#111317] border-b-[3px] border-[#2563eb]'
                              : 'text-slate-300 hover:bg-white/5 border-b-[3px] border-transparent'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* === TAB 3: CROSSHAIR (matches 705a44cd.jpg!) === */}
            {tab === 'crosshair' && (
              <div className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-5 max-w-4xl ml-auto items-start">
                {/* Live Preview Box */}
                <div>
                  <div className="text-xs font-bold text-slate-300 mb-2">معاينة مباشرة</div>
                  <div
                    className="relative w-full aspect-[16/9] border border-white/25 overflow-hidden flex items-center justify-center bg-[#12161c]"
                    style={{
                      backgroundImage:
                        'radial-gradient(circle at 50% 45%, rgba(148,163,184,0.22) 0%, rgba(15,23,42,0.85) 75%), linear-gradient(180deg, #27313d 0%, #3d484f 52%, #2b3036 53%, #181b20 100%)',
                    }}
                  >
                    {/* Subtle Warehouse horizon silhouette */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[47%] opacity-35 bg-[repeating-linear-gradient(90deg,transparent,transparent_38px,rgba(255,255,255,0.08)_39px)]" />
                    <div className="pointer-events-none absolute inset-x-0 top-[52%] h-[1px] bg-white/15" />
                    <div className="relative z-10 flex items-center justify-center">
                      <CrosshairGraphic color={chColor} style={chStyle} size={46} />
                    </div>
                    <span className="absolute bottom-2 left-2 text-[10px] text-slate-300 bg-black/50 px-2 py-0.5 font-mono-num">
                      {CROSSHAIR_STYLES.find((s) => s.id === chStyle)?.label}
                    </span>
                  </div>
                </div>

                {/* Color Swatches & Style Picker (exact match to 705a44cd.jpg!) */}
                <div className="flex flex-col gap-5">
                  <div>
                    <div className="text-xs font-bold text-slate-200 mb-2.5">لون شعار التصويب</div>
                    <div className="grid grid-cols-5 gap-2 max-w-[260px]">
                      {CROSSHAIR_COLORS.map((c) => {
                        const active = chColor.toLowerCase() === c.hex.toLowerCase();
                        return (
                          <button
                            key={c.id}
                            onClick={() => update('crosshairColor', c.hex)}
                            title={c.label}
                            className={`h-10 w-10 border-2 transition-transform cursor-pointer ${
                              active ? 'border-amber-400 scale-105' : 'border-white/20 hover:border-white/60'
                            }`}
                            style={{ backgroundColor: c.hex }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-slate-200 mb-2.5">نمط شعار التصويب</div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {CROSSHAIR_STYLES.map((s) => {
                        const active = chStyle === s.id;
                        return (
                          <button
                            key={s.id}
                            onClick={() => update('crosshairStyle', s.id)}
                            title={s.label}
                            className={`h-12 w-12 flex items-center justify-center border-2 bg-[#141619] transition-colors cursor-pointer ${
                              active ? 'border-amber-400 bg-[#23272e]' : 'border-white/20 hover:border-white/50'
                            }`}
                          >
                            <CrosshairGraphic color={chColor} style={s.id} size={28} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* === TAB 4: SENSITIVITY === */}
            {tab === 'sensitivity' && (
              <div className="flex flex-col gap-3 max-w-4xl ml-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="bg-[#232528] border border-white/10 p-3.5 block">
                    <div className="flex justify-between text-xs mb-2">
                      <span className="font-bold text-white">حساسية الكاميرا العامة</span>
                      <span className="font-mono-num text-amber-300 font-bold">{settings.sensitivity.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={2.5}
                      step={0.05}
                      value={settings.sensitivity}
                      onChange={(e) => update('sensitivity', Number(e.target.value))}
                      className="w-full accent-[#2563eb]"
                    />
                  </label>

                  <label className="bg-[#232528] border border-white/10 p-3.5 block">
                    <div className="flex justify-between text-xs mb-2">
                      <span className="font-bold text-white">حساسية التصويب (ADS)</span>
                      <span className="font-mono-num text-amber-300 font-bold">{settings.adsSensitivity.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={1.8}
                      step={0.05}
                      value={settings.adsSensitivity}
                      onChange={(e) => update('adsSensitivity', Number(e.target.value))}
                      className="w-full accent-[#2563eb]"
                    />
                  </label>
                </div>

                <div className="bg-[#232528] border border-white/10 p-3.5">
                  <div className="text-xs font-extrabold text-white mb-3 pb-2 border-b border-white/10">
                    حساسية مستقلة لكل منظار
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                    {(['red_dot', 'holographic', 'x2', 'x4', 'sniper'] as ScopeId[]).map((sid) => (
                      <label key={sid} className="block">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-200">{SCOPES[sid].nameAr}</span>
                          <span className="font-mono-num text-amber-300 font-bold">{settings.scopeSens[sid].toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min={0.1}
                          max={1.6}
                          step={0.02}
                          value={settings.scopeSens[sid]}
                          onChange={(e) => updateScopeSens(sid, Number(e.target.value))}
                          className="w-full accent-[#2563eb]"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between py-3 px-3.5 bg-[#232528] border border-white/10">
                  <span className="text-xs sm:text-sm font-bold text-white">عكس المحور العمودي (Invert Y)</span>
                  <div className="flex items-center border border-white/20 bg-[#141518]">
                    {([
                      { val: true, label: 'تفعيل' },
                      { val: false, label: 'تعطيل' },
                    ] as const).map((opt) => (
                      <button
                        key={String(opt.val)}
                        onClick={() => update('invertY', opt.val)}
                        className={`px-5 py-1.5 text-xs font-bold cursor-pointer ${
                          settings.invertY === opt.val
                            ? 'bg-[#d4d6d9] text-[#111317] border-b-[3px] border-[#2563eb]'
                            : 'text-slate-300 border-b-[3px] border-transparent'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* === TAB 5: CONTROLS & MOBILE BUTTONS === */}
            {tab === 'controls' && (
              <div className="flex flex-col gap-3 max-w-4xl ml-auto">
                <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-white/10">
                  <div className="text-sm font-bold text-white">وضع التحكم</div>
                  <div className="flex items-center border border-white/20 bg-[#141518]">
                    {([
                      { id: 'auto', label: 'تلقائي' },
                      { id: 'pc', label: 'كمبيوتر' },
                      { id: 'mobile', label: 'أزرار الجوال' },
                    ] as const).map((mode) => (
                      <button
                        key={mode.id}
                        onClick={() => update('controlMode', mode.id)}
                        className={`px-4 sm:px-6 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                          settings.controlMode === mode.id
                            ? 'bg-[#d4d6d9] text-[#111317] border-b-[3px] border-[#2563eb]'
                            : 'text-slate-300 border-b-[3px] border-transparent hover:bg-white/5'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* PC Keybindings */}
                <div className="bg-[#232528] border border-white/10 p-3.5 text-xs text-slate-300">
                  <div className="font-bold text-white mb-2">اختصارات لوحة المفاتيح</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-1.5 gap-x-4 text-[11px]">
                    <span>WASD — الحركة</span>
                    <span>Shift — الركض</span>
                    <span>Space — القفز</span>
                    <span>C / Z — انحناء / استلقاء</span>
                    <span>Left Click — إطلاق النار</span>
                    <span>Right Click — فتح المنظار</span>
                    <span>R — إعادة التلقيم</span>
                    <span>E / F — التقاط</span>
                    <span>1 / 2 / 3 — تبديل السلاح</span>
                    <span>V — تبديل FPS / TPS</span>
                    <span>H — العلاج</span>
                    <span>Tab / I — الحقيبة</span>
                  </div>
                </div>

                {/* Mobile Buttons Customization */}
                <div className="bg-[#232528] border border-white/10 p-3.5">
                  <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-white/10">
                    <span className="text-xs font-extrabold text-white">تخصيص أزرار الهاتف</span>
                    <button
                      onClick={() => update('mobileButtons', DEFAULT_SETTINGS.mobileButtons)}
                      className="text-[11px] font-bold text-amber-300 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" /> إعادة ضبط
                    </button>
                  </div>
                  <div className="flex flex-col gap-2.5">
                    {([
                      ['fire', 'إطلاق النار'],
                      ['ads', 'المنظار'],
                      ['jump', 'القفز'],
                      ['crouch', 'الانحناء'],
                      ['prone', 'الاستلقاء'],
                      ['reload', 'التلقيم'],
                      ['grenade', 'القنبلة'],
                      ['heal', 'العلاج'],
                    ] as const).map(([key, label]) => {
                      const cfg = settings.mobileButtons[key];
                      return (
                        <div
                          key={key}
                          className="grid grid-cols-4 gap-2 items-center border-b border-white/5 pb-2 text-[11px]"
                        >
                          <span className="text-white font-bold">{label}</span>
                          <label className="flex flex-col">
                            <span className="text-slate-400 font-mono-num">حجم {Math.round(cfg.scale * 100)}%</span>
                            <input
                              type="range"
                              min={0.7}
                              max={1.45}
                              step={0.05}
                              value={cfg.scale}
                              onChange={(e) => updateMobileBtn(key, 'scale', Number(e.target.value))}
                              className="accent-[#2563eb]"
                            />
                          </label>
                          <label className="flex flex-col">
                            <span className="text-slate-400 font-mono-num">شفافية {Math.round(cfg.opacity * 100)}%</span>
                            <input
                              type="range"
                              min={0.3}
                              max={1.0}
                              step={0.05}
                              value={cfg.opacity}
                              onChange={(e) => updateMobileBtn(key, 'opacity', Number(e.target.value))}
                              className="accent-[#2563eb]"
                            />
                          </label>
                          <label className="flex flex-col">
                            <span className="text-slate-400 font-mono-num">إزاحة {cfg.offsetY}px</span>
                            <input
                              type="range"
                              min={-60}
                              max={60}
                              step={4}
                              value={cfg.offsetY}
                              onChange={(e) => updateMobileBtn(key, 'offsetY', Number(e.target.value))}
                              className="accent-[#2563eb]"
                            />
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* === TAB 6: AUDIO === */}
            {tab === 'audio' && (
              <div className="flex flex-col gap-3 max-w-4xl ml-auto">
                <label className="bg-[#232528] border border-white/10 p-4 block">
                  <div className="flex justify-between text-xs mb-2">
                    <span className="font-bold text-white">مستوى الصوت العام</span>
                    <span className="font-mono-num text-amber-300 font-bold">{Math.round(settings.masterVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.masterVolume}
                    onChange={(e) => update('masterVolume', Number(e.target.value))}
                    className="w-full accent-[#2563eb]"
                  />
                </label>

                <label className="bg-[#232528] border border-white/10 p-4 block">
                  <div className="flex justify-between text-xs mb-2">
                    <span className="font-bold text-white">أصوات الأسلحة والمؤثرات (SFX)</span>
                    <span className="font-mono-num text-amber-300 font-bold">{Math.round(settings.sfxVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.sfxVolume}
                    onChange={(e) => update('sfxVolume', Number(e.target.value))}
                    className="w-full accent-[#2563eb]"
                  />
                </label>

                <div className="flex items-center justify-between py-3.5 px-4 bg-[#232528] border border-white/10">
                  <span className="text-sm font-bold text-white">كتم الصوت بالكامل</span>
                  <div className="flex items-center border border-white/20 bg-[#141518]">
                    {([
                      { val: true, label: 'تفعيل' },
                      { val: false, label: 'تعطيل' },
                    ] as const).map((opt) => (
                      <button
                        key={String(opt.val)}
                        onClick={() => update('muted', opt.val)}
                        className={`px-6 py-1.5 text-xs font-bold cursor-pointer ${
                          settings.muted === opt.val
                            ? 'bg-[#d4d6d9] text-[#111317] border-b-[3px] border-[#2563eb]'
                            : 'text-slate-300 border-b-[3px] border-transparent'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* FAR-RIGHT VERTICAL TAB RAIL (exact PUBG Mobile RTL layout!) */}
        <div
          className="w-[126px] sm:w-[172px] shrink-0 flex flex-col bg-[#232528] border-l border-white/15"
          style={{
            paddingTop: 'max(0px, env(safe-area-inset-top, 0px))',
            paddingBottom: 'max(0px, env(safe-area-inset-bottom, 0px))',
            paddingRight: 'max(0px, env(safe-area-inset-right, 0px))',
          }}
          dir="rtl"
        >
          {/* Rail Header: Title + Close X */}
          <div className="flex items-center justify-between px-3 h-11 sm:h-12 border-b border-white/15 shrink-0">
            <span className="text-sm sm:text-base font-extrabold text-white truncate">الإعدادات</span>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center text-white hover:text-amber-300 cursor-pointer shrink-0"
              aria-label="إغلاق"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Rail Tabs */}
          <div className="flex-1 overflow-y-auto wc-scroll flex flex-col">
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`relative px-3 py-3 sm:py-3.5 text-right text-xs sm:text-sm font-bold border-b border-white/10 transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                    active
                      ? 'bg-[#d4d6d9] text-[#111317] font-extrabold'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {active && (
                    <span className="absolute right-0 top-0 bottom-0 w-[4px] bg-[#2563eb]" />
                  )}
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Save & Exit Bottom Button */}
          <div className="p-2 border-t border-white/15 shrink-0">
            <button
              onClick={onClose}
              className="w-full py-2 text-xs font-extrabold bg-gradient-to-b from-[#f3be4e] to-[#d08e1c] text-[#1a1102] hover:brightness-110 cursor-pointer"
            >
              تم وحفظ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
