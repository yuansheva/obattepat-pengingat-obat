"use client";

import { BellRing, CheckCircle2, Clock3, MessageCircle, Volume2, X } from "lucide-react";
import type { EnrichedDose } from "@/lib/types";
import { formatDateID } from "@/lib/date-utils";
import { openWhatsAppReminder, playAlarmChime } from "@/lib/alarm";

interface AlarmModalProps {
  dose: EnrichedDose | null;
  onMarkTaken: (dose: EnrichedDose) => void;
  onSnooze: (dose: EnrichedDose, minutes: number) => void;
  onDismiss: (dose: EnrichedDose) => void;
}

export function AlarmModal({
  dose,
  onMarkTaken,
  onSnooze,
  onDismiss,
}: AlarmModalProps) {
  if (!dose) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-label="Alarm Pengingat Minum Obat"
    >
      <div className="absolute inset-0 bg-[#0b1f19]/55 backdrop-blur-sm" />
      <div className="relative w-full max-w-md bg-white rounded-3xl border border-[#dfe6e3] shadow-2xl overflow-hidden animate-modal-in">
        <div className="bg-[#0f766e] px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
              <BellRing className="w-6 h-6 animate-ring-soft" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.12em] font-semibold text-teal-100">
                Alarm Pengingat Obat
              </p>
              <p className="text-2xl font-bold font-mono tabular-nums leading-tight mt-0.5">
                {dose.time} WIB
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(dose)}
            className="p-2 rounded-xl hover:bg-white/15 text-teal-50 transition-colors cursor-pointer"
            aria-label="Tutup alarm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-2xl bg-[#f4f7f6] border border-[#e3eae7] p-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-lg font-bold text-[#12211b]">
                {dose.patientName}
              </h3>
              <span className="text-xs font-mono text-[#52645d]">
                {dose.patientMRN}
              </span>
            </div>
            <p className="text-xs text-[#52645d] mt-1">{dose.patientRoom}</p>

            <div className="mt-4 pt-3.5 border-t border-[#dfe6e3] flex items-center justify-between gap-3">
              <div>
                <p className="text-base font-bold text-[#0f766e]">
                  {dose.medicationName}
                </p>
                <p className="text-xs text-[#52645d] mt-0.5">
                  {dose.dosage} · {dose.form} · {dose.instruction}
                </p>
              </div>
              <button
                type="button"
                onClick={() => playAlarmChime()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#dfe6e3] text-xs font-medium text-[#12211b] hover:bg-[#edf2f0] transition-colors cursor-pointer shrink-0"
                title="Bunyikan ulang suara alarm"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#0f766e]" />
                Bunyi
              </button>
            </div>

            <p className="text-xs text-[#758780] mt-3">
              Jadwal: {formatDateID(dose.date, true)}
            </p>
            {dose.patientAllergies && dose.patientAllergies !== "Tidak ada" && (
              <p className="mt-2.5 text-xs font-semibold text-[#9f1239] bg-[#fff1f2] border border-[#fecdd3] px-2.5 py-1.5 rounded-lg">
                Perhatian Alergi: {dose.patientAllergies}
              </p>
            )}
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onMarkTaken(dose)}
              className="w-full h-11 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Tandai Sudah Minum Sekarang
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onSnooze(dose, 10)}
                className="h-10 rounded-xl bg-[#edf2f0] hover:bg-[#dfe6e3] text-[#12211b] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Clock3 className="w-3.5 h-3.5 text-[#d97706]" />
                Tunda 10 Menit
              </button>
              <button
                type="button"
                onClick={() => onSnooze(dose, 30)}
                className="h-10 rounded-xl bg-[#edf2f0] hover:bg-[#dfe6e3] text-[#12211b] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Clock3 className="w-3.5 h-3.5 text-[#d97706]" />
                Tunda 30 Menit
              </button>
            </div>

            <button
              type="button"
              onClick={() => openWhatsAppReminder(dose)}
              className="w-full h-10 rounded-xl border border-[#dfe6e3] hover:bg-[#f4f7f6] text-[#12211b] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#059669]" />
              Kirim Pengingat via WhatsApp
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
