"use client";
import React, { createContext, useCallback, useContext, useState } from "react";

type ToastType = "success" | "error" | "info" | "warning";

interface ToastItem {
  id: number;
  message: string;
  title?: string;
  type: ToastType;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  hideCancel?: boolean;
}

interface ToastContextValue {
  notify: (message: string, type?: ToastType, title?: string) => void;
  askConfirm: (opts: ConfirmOptions) => Promise<boolean>;
}

const ToastContext = createContext<ToastContextValue>({
  notify: () => {},
  askConfirm: async () => false,
});

export function useToast() {
  return useContext(ToastContext);
}

const STYLE_MAP: Record<ToastType, { wrap: string; iconBg: string; icon: string }> = {
  success: {
    wrap: "bg-[#0F3D2E] text-white border-[#D4AF37]/60",
    iconBg: "bg-emerald-500/25 text-[#F3DC92]",
    icon: "✓",
  },
  error: {
    wrap: "bg-rose-950 text-white border-rose-400/50",
    iconBg: "bg-rose-500/30 text-rose-200",
    icon: "!",
  },
  warning: {
    wrap: "bg-amber-950 text-amber-50 border-amber-400/60",
    iconBg: "bg-amber-400/25 text-amber-200",
    icon: "⚠",
  },
  info: {
    wrap: "bg-[#0F4C5C] text-white border-sky-300/50",
    iconBg: "bg-sky-400/25 text-sky-100",
    icon: "i",
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    opts: ConfirmOptions;
    resolve: (ok: boolean) => void;
  } | null>(null);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, type: ToastType = "success", title?: string) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { id, message, type, title }]);
      setTimeout(() => dismiss(id), 4400);
    },
    [dismiss]
  );

  const askConfirm = useCallback((opts: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ opts, resolve });
    });
  }, []);

  const handleConfirmClose = (result: boolean) => {
    if (confirmState) {
      confirmState.resolve(result);
      setConfirmState(null);
    }
  };

  return (
    <ToastContext.Provider value={{ notify, askConfirm }}>
      {children}

      {/* Bottom Pop-Up Toast Stack */}
      <div className="no-print fixed left-1/2 -translate-x-1/2 bottom-4 sm:bottom-6 z-[95] pointer-events-none w-[calc(100%-1.5rem)] max-w-md flex flex-col gap-2">
        {toasts.map((t) => {
          const st = STYLE_MAP[t.type];
          return (
            <div
              key={t.id}
              className={`pointer-events-auto w-full px-4 py-3.5 rounded-2xl border shadow-2xl backdrop-blur-md flex items-center gap-3 animate-modal-pop ${st.wrap}`}
              role="status"
              aria-live="polite"
            >
              <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0 ${st.iconBg}`}>
                {st.icon}
              </span>
              <div className="min-w-0 flex-1">
                {t.title && <p className="text-[11px] font-extrabold tracking-wide opacity-90">{t.title}</p>}
                <p className="text-xs sm:text-sm font-medium leading-snug">{t.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="w-7 h-7 rounded-lg hover:bg-white/15 flex items-center justify-center text-xs opacity-75 hover:opacity-100 transition shrink-0"
                aria-label="Tutup notifikasi"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>

      {/* Custom Smooth Modal Confirmation / Warning */}
      {confirmState && (
        <div className="no-print fixed inset-0 z-[105] bg-slate-950/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4 animate-soft-fade">
          <div className="bg-white w-full max-w-sm rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200/80 space-y-4 animate-modal-pop">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center text-lg font-bold shrink-0 ${
                  confirmState.opts.danger
                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                    : "bg-emerald-50 text-[#0F5132] border border-emerald-200"
                }`}
              >
                {confirmState.opts.danger ? "!" : "●"}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                  {confirmState.opts.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                  {confirmState.opts.message}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              {!confirmState.opts.hideCancel && (
                <button
                  type="button"
                  onClick={() => handleConfirmClose(false)}
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                >
                  {confirmState.opts.cancelText || "Batal"}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleConfirmClose(true)}
                className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white shadow-sm transition ${
                  confirmState.opts.danger
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-[#0F5132] hover:bg-[#0c4228]"
                }`}
              >
                {confirmState.opts.confirmText || "Ya, Lanjutkan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}
