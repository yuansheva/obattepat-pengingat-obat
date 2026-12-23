"use client";

import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export interface ToastItem {
  id: string;
  message: string;
  tone: "success" | "error" | "info";
}

export function ToastStack({
  toasts,
  onRemove,
}: {
  toasts: ToastItem[];
  onRemove: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-[80] flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print">
      {toasts.map((t) => {
        const icon =
          t.tone === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
          ) : t.tone === "error" ? (
            <AlertCircle className="w-4 h-4 text-[#e11d48] shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-[#0f766e] shrink-0" />
          );

        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2.5 bg-[#12211b] text-white px-4 py-3 rounded-xl shadow-lg shadow-slate-900/20 text-xs font-medium animate-modal-in"
          >
            {icon}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => onRemove(t.id)}
              className="text-slate-300 hover:text-white cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
