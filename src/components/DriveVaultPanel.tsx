import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Cloud, Database, ExternalLink, FileJson, Image as ImageIcon, RefreshCw, Trash2, Upload } from 'lucide-react';
import {
  deleteDriveFile,
  listDriveGameFiles,
  uploadBlobToDrive,
  uploadGameBackupToDrive,
  type DriveFileItem,
} from '../services/drive.ts';
import { removeDriveFileRef, saveDriveFileRef } from '../services/firebase.ts';

interface DriveVaultPanelProps {
  uid: string | null;
  driveToken: string | null;
  backupPayload: object;
  onSignIn: () => Promise<void>;
  onClose: () => void;
}

const PAGE_BG = '/assets/aistudio/image_356bd9e7_f6f1f1df.jpg';

function formatBytes(raw?: string): string {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function DriveVaultPanel({
  uid,
  driveToken,
  backupPayload,
  onSignIn,
  onClose,
}: DriveVaultPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<DriveFileItem | null>(null);

  const loadFiles = useCallback(async () => {
    if (!driveToken) return;
    setLoading(true);
    setStatus(null);
    try {
      const list = await listDriveGameFiles(driveToken);
      setFiles(list);
    } catch (err) {
      setStatus({ type: 'err', text: err instanceof Error ? err.message : 'تعذر قراءة ملفات Google Drive.' });
    } finally {
      setLoading(false);
    }
  }, [driveToken]);

  useEffect(() => {
    if (driveToken) {
      void loadFiles();
    }
  }, [driveToken, loadFiles]);

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !driveToken) return;
    setBusy(true);
    setStatus(null);
    try {
      const uploaded = await uploadBlobToDrive(driveToken, file.name, file);
      if (uid) {
        const kind = file.type.startsWith('image/')
          ? 'image'
          : file.name.endsWith('.json')
            ? 'backup'
            : 'character';
        await saveDriveFileRef(uid, {
          driveFileId: uploaded.id,
          name: uploaded.name,
          mimeType: uploaded.mimeType,
          kind,
        });
      }
      setStatus({ type: 'ok', text: `تم رفع الملف "${uploaded.name}" إلى Google Drive بنجاح.` });
      await loadFiles();
    } catch (err) {
      setStatus({ type: 'err', text: err instanceof Error ? err.message : 'فشل رفع الملف إلى Google Drive.' });
    } finally {
      setBusy(false);
    }
  };

  const handleBackup = async () => {
    if (!driveToken) return;
    setBusy(true);
    setStatus(null);
    try {
      const uploaded = await uploadGameBackupToDrive(driveToken, backupPayload);
      if (uid) {
        await saveDriveFileRef(uid, {
          driveFileId: uploaded.id,
          name: uploaded.name,
          mimeType: uploaded.mimeType,
          kind: 'backup',
        });
      }
      setStatus({ type: 'ok', text: `تم حفظ النسخة الاحتياطية "${uploaded.name}" في Google Drive.` });
      await loadFiles();
    } catch (err) {
      setStatus({ type: 'err', text: err instanceof Error ? err.message : 'تعذر حفظ النسخة الاحتياطية.' });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete || !driveToken) return;
    const target = confirmDelete;
    setConfirmDelete(null);
    setBusy(true);
    setStatus(null);
    try {
      await deleteDriveFile(driveToken, target.id);
      if (uid) {
        await removeDriveFileRef(uid, target.id).catch(() => {});
      }
      setStatus({ type: 'ok', text: `تم حذف "${target.name}" من Google Drive.` });
      setFiles((prev) => prev.filter((f) => f.id !== target.id));
    } catch (err) {
      setStatus({ type: 'err', text: err instanceof Error ? err.message : 'تعذر حذف الملف.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col overflow-hidden text-white select-none"
      data-ui="true"
      dir="rtl"
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(10,14,20,0.88) 0%, rgba(10,14,20,0.82) 50%, rgba(10,14,20,0.92) 100%), url(${PAGE_BG})`,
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
          <h1 className="text-base sm:text-lg font-extrabold text-white truncate">مخزن Google Drive السحابي</h1>
        </div>
        <Cloud className="h-5 w-5 text-sky-400 shrink-0" />
      </header>

      {!driveToken ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
          <Cloud className="h-14 w-14 text-sky-400/85" />
          <div>
            <h2 className="text-lg font-bold text-white">ربط حساب Google Drive</h2>
            <p className="mt-1 max-w-md text-xs text-slate-300 leading-relaxed">
              سجّل الدخول بحساب Google لمنح صلاحية الوصول إلى مجلد ملفات اللعبة ورفع صورك وملفاتك وحفظ نسخة احتياطية لإعداداتك.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onSignIn()}
            className="bg-white px-6 py-2.5 text-sm font-extrabold text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            تسجيل الدخول باستخدام Google
          </button>
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="border-b border-white/15 bg-black/40 px-4 sm:px-8 py-3">
            <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.json,.glb,.gltf,.obj,.png,.jpg,.jpeg,.webp"
                  onChange={handleUploadFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busy}
                  className="flex items-center gap-2 bg-[#f5cb00] px-4 py-2 text-xs font-black text-[#171102] hover:bg-[#ffdf38] disabled:opacity-50 cursor-pointer"
                >
                  <Upload className="h-4 w-4" />
                  <span>رفع صورة أو شخصية</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleBackup()}
                  disabled={busy}
                  className="flex items-center gap-2 border border-sky-400/55 bg-sky-500/18 px-4 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/28 disabled:opacity-50 cursor-pointer"
                >
                  <Database className="h-4 w-4" />
                  <span>نسخة احتياطية للعبة (JSON)</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => void loadFiles()}
                disabled={loading || busy}
                className="flex items-center gap-1.5 border border-white/25 px-3 py-2 text-xs text-slate-200 hover:border-[#f5cb00] hover:text-[#ffe047] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>تحديث</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto wc-scroll p-4 sm:p-8">
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-3">
              {status && (
                <div
                  className={`px-4 py-2.5 text-xs font-semibold border ${
                    status.type === 'ok'
                      ? 'border-emerald-500/50 bg-emerald-950/55 text-emerald-300'
                      : 'border-red-500/50 bg-red-950/55 text-red-300'
                  }`}
                >
                  {status.text}
                </div>
              )}

              {loading && files.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-400">جارٍ تحميل ملفات Google Drive...</div>
              ) : files.length === 0 ? (
                <div className="border border-dashed border-white/20 bg-[#101620]/70 py-14 text-center">
                  <p className="text-sm font-semibold text-slate-300">لا توجد ملفات مرفوعة بعد</p>
                  <p className="mt-1 text-xs text-slate-500">استخدم الأزرار أعلاه لرفع صور أو ملفات شخصيات أو نسخة احتياطية للعبة.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {files.map((f) => {
                    const isImg = f.mimeType.startsWith('image/');
                    return (
                      <div
                        key={f.id}
                        className="flex items-center justify-between gap-3 border border-white/15 bg-[#101620]/90 px-4 py-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {isImg ? (
                            <ImageIcon className="h-5 w-5 text-amber-400 shrink-0" />
                          ) : (
                            <FileJson className="h-5 w-5 text-sky-400 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-white">{f.name}</div>
                            <div className="text-[11px] text-slate-400 font-mono-num" dir="ltr">
                              {formatBytes(f.size)} · {f.modifiedTime ? new Date(f.modifiedTime).toLocaleDateString() : ''}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {f.webViewLink && (
                            <a
                              href={f.webViewLink}
                              target="_blank"
                              rel="noreferrer"
                              className="border border-white/20 p-2 text-slate-300 hover:border-[#f5cb00] hover:text-[#ffe047]"
                              title="فتح في Google Drive"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(f)}
                            disabled={busy}
                            className="border border-red-500/45 p-2 text-red-300 hover:bg-red-950/60 cursor-pointer disabled:opacity-50"
                            title="حذف الملف"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Explicit Delete Confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm border border-red-500/55 bg-[#121822] p-6">
            <h3 className="text-base font-bold text-white">تأكيد حذف الملف</h3>
            <p className="mt-2 text-xs text-slate-300 leading-relaxed">
              هل أنت متأكد من حذف الملف <span className="font-bold text-[#ffe047]">{confirmDelete.name}</span> نهائياً من Google Drive؟ لا يمكن التراجع عن هذا الإجراء.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="flex-1 bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-500 cursor-pointer"
              >
                نعم، احذف الملف
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="flex-1 border border-white/20 py-2 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
