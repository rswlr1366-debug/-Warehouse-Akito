import { ShieldAlert, ShoppingBag, X } from 'lucide-react';
import { CoinBadgeIcon, UcBadgeIcon } from './TacticalIcons.tsx';

interface GameConfirmDialogProps {
  titleAr: string;
  messageAr: string;
  confirmLabel?: string;
  cancelLabel?: string;
  costAmount?: number;
  costCurrency?: 'uc' | 'coins';
  variant?: 'notice' | 'purchase';
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * PUBG-style confirmation modal matching user references:
 * - Exit Notice (_______10__d6bc927b.jpeg)
 * - Spend Confirmation (_______11__2051099f.jpeg)
 */
export function GameConfirmDialog({
  titleAr,
  messageAr,
  confirmLabel = 'موافق',
  cancelLabel = 'إلغاء',
  costAmount,
  costCurrency,
  variant = 'notice',
  onConfirm,
  onCancel,
}: GameConfirmDialogProps) {
  return (
    <div
      className="pointer-events-auto fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 select-none"
      data-ui="true"
      dir="rtl"
      onClick={(e) => {
        e.stopPropagation();
        onCancel();
      }}
    >
      <div
        className="w-full max-w-[390px] bg-[#d8dadc] text-[#1c1e22] border border-[#6e7278] shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dark Tactical Header with Yellow Accent Bar */}
        <div className="flex items-center justify-between h-10 bg-[#2b2d30] px-3.5 text-white border-b border-[#111317]">
          <div className="flex items-center gap-2">
            <span className="h-4.5 w-[3px] bg-[#f5c02e]" />
            {variant === 'purchase' ? (
              <ShoppingBag className="h-4 w-4 text-[#f5c02e]" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-[#f5c02e]" />
            )}
            <span className="text-sm font-extrabold text-[#f8d04a] tracking-wide">{titleAr}</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-7 w-7 items-center justify-center text-slate-300 hover:text-white cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Light Gray Body */}
        <div className="px-6 py-7 flex flex-col items-center justify-center text-center gap-3 min-h-[132px]">
          {typeof costAmount === 'number' && costCurrency && (
            <div className="inline-flex items-center gap-2 bg-[#c7cacd] border border-[#969aa1] px-3.5 py-1.5 font-mono-num text-base font-extrabold text-[#16181c]">
              {costCurrency === 'uc' ? (
                <UcBadgeIcon className="h-4.5 w-7" />
              ) : (
                <CoinBadgeIcon className="h-4.5 w-4.5" />
              )}
              <span>{costAmount.toLocaleString()}</span>
            </div>
          )}

          <p className="text-sm sm:text-base font-bold text-[#22252a] leading-relaxed">{messageAr}</p>
        </div>

        {/* Bottom Action Row */}
        <div className="grid grid-cols-2 gap-3 px-6 pb-5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 bg-gradient-to-b from-[#f4f5f6] to-[#dcdfe2] border border-[#969aa1] text-sm font-extrabold text-[#23262b] hover:brightness-95 active:scale-[0.98] transition cursor-pointer shadow-sm"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-10 bg-gradient-to-b from-[#fadf4b] via-[#f0bc25] to-[#d59212] border border-[#9e6c08] text-sm font-extrabold text-[#1a1202] hover:brightness-105 active:scale-[0.98] transition cursor-pointer shadow-sm"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
