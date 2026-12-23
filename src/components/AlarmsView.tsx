"use client";

import { useMemo } from "react";
import {
  BellRing,
  Bell,
  Volume2,
  VolumeX,
  CheckCircle2,
  AlertTriangle,
  Clock3,
  MessageCircle,
  Play,
} from "lucide-react";
import type { DoseStatus, EnrichedDose } from "@/lib/types";
import {
  combineDateAndTime,
  formatCountdown,
  formatDateID,
  toISODate,
} from "@/lib/date-utils";
import { openWhatsAppReminder, playAlarmChime } from "@/lib/alarm";
import { StatusBadge } from "./StatusBadge";

interface AlarmsViewProps {
  doses: EnrichedDose[];
  now: Date;
  soundEnabled: boolean;
  notificationPermission: NotificationPermission | "unsupported";
  onToggleSound: () => void;
  onRequestNotification: () => void;
  onUpdateDoseStatus: (dose: EnrichedDose, status: DoseStatus) => void;
  onSnoozeDose: (dose: EnrichedDose, minutes: number) => void;
  onTriggerTestAlarm: (dose: EnrichedDose) => void;
}

export function AlarmsView({
  doses,
  now,
  soundEnabled,
  notificationPermission,
  onToggleSound,
  onRequestNotification,
  onUpdateDoseStatus,
  onSnoozeDose,
  onTriggerTestAlarm,
}: AlarmsViewProps) {
  const todayISO = toISODate(now);

  const pendingToday = useMemo(
    () =>
      doses
        .filter((d) => d.date === todayISO && d.status === "pending")
        .sort((a, b) => a.time.localeCompare(b.time)),
    [doses, todayISO]
  );

  const missedRecent = useMemo(
    () =>
      doses
        .filter((d) => d.status === "missed")
        .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
        .slice(0, 8),
    [doses]
  );

  const timeString = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#0f766e]">
            Pusat Pengingat Aktif
          </p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#12211b] mt-1">
            Alarm &amp; Pengingat Pasien
          </h1>
          <p className="text-sm text-[#52645d] mt-1">
            Alarm suara otomatis berbunyi tepat pada jam minum obat pasien saat aplikasi terbuka.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (soundEnabled) playAlarmChime();
            const sample = pendingToday[0] || doses[0];
            if (sample) onTriggerTestAlarm(sample);
          }}
          className="h-10 px-4 rounded-xl bg-[#0f766e] hover:bg-[#0d625c] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Play className="w-4 h-4" />
          Tes Alarm Sekarang
        </button>
      </div>

      {/* Live Clock & Alarm Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-[#12211b] text-white rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-teal-300">
              Waktu Sistem Lokal
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-white/10 px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Pemantau Aktif
            </span>
          </div>
          <p className="text-4xl sm:text-5xl font-bold font-mono tabular-nums tracking-tight my-4">
            {timeString}
          </p>
          <p className="text-xs text-slate-300">{formatDateID(todayISO, true)}</p>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#dfe6e3] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#f4f7f6] p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-white border border-[#dfe6e3] flex items-center justify-center text-[#0f766e]">
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#758780]" />
                )}
              </div>
              <button
                type="button"
                onClick={onToggleSound}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  soundEnabled
                    ? "bg-[#059669] text-white"
                    : "bg-[#dfe6e3] text-[#52645d]"
                }`}
              >
                {soundEnabled ? "Aktif" : "Mati"}
              </button>
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#12211b]">Suara Alarm Chime</h3>
              <p className="text-xs text-[#52645d] mt-0.5">
                Bunyi peringatan lembut berbasis Web Audio API (tanpa unduh MP3).
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#f4f7f6] p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-white border border-[#dfe6e3] flex items-center justify-center text-[#0f766e]">
                <Bell className="w-4 h-4" />
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  notificationPermission === "granted"
                    ? "bg-[#ecfdf5] text-[#065f46]"
                    : notificationPermission === "denied"
                    ? "bg-[#fff1f2] text-[#9f1239]"
                    : "bg-[#fffbeb] text-[#92400e]"
                }`}
              >
                {notificationPermission === "granted"
                  ? "Diizinkan"
                  : notificationPermission === "denied"
                  ? "Diblokir"
                  : notificationPermission === "unsupported"
                  ? "Tidak Didukung"
                  : "Belum Aktif"}
              </span>
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#12211b]">Notifikasi Browser</h3>
              <p className="text-xs text-[#52645d] mt-0.5">
                Munculkan popup pengingat meskipun tab sedang di belakang.
              </p>
              {notificationPermission === "default" && (
                <button
                  type="button"
                  onClick={onRequestNotification}
                  className="mt-2.5 text-xs font-semibold text-[#0f766e] hover:underline cursor-pointer"
                >
                  Aktifkan Izin Notifikasi →
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Alarm Queues */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-7 bg-white rounded-2xl border border-[#dfe6e3] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e8eeeb] flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#12211b]">
                Antrean Alarm Hari Ini
              </h2>
              <p className="text-xs text-[#52645d]">
                {pendingToday.length} pengingat belum dikonfirmasi
              </p>
            </div>
            <BellRing className="w-5 h-5 text-[#0f766e]" />
          </div>

          <div className="divide-y divide-[#edf2f0]">
            {pendingToday.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-[#12211b]">
                  Tidak ada antrean alarm tersisa hari ini
                </p>
                <p className="text-xs text-[#52645d] mt-1">
                  Semua jadwal minum obat hari ini sudah dikonfirmasi.
                </p>
              </div>
            ) : (
              pendingToday.map((dose) => {
                const targetDt = combineDateAndTime(dose.date, dose.time);
                const overdue = targetDt.getTime() < now.getTime();
                return (
                  <div
                    key={dose.id}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#f9fbfa] transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div
                        className={`min-w-[88px] px-2 shrink-0 rounded-xl py-2 text-center border ${
                          overdue
                            ? "bg-[#fff1f2] border-[#fecdd3] text-[#9f1239]"
                            : "bg-[#e6f6f4] border-[#b2ebe4] text-[#0f766e]"
                        }`}
                      >
                        <p className="text-sm font-bold font-mono tabular-nums whitespace-nowrap">
                          {dose.time}
                        </p>
                        <p className="text-[10px] font-medium whitespace-nowrap">
                          {formatCountdown(targetDt, now)}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#12211b] truncate">
                          {dose.patientName}
                        </p>
                        <p className="text-xs text-[#52645d] mt-0.5">
                          <span className="font-semibold text-[#0f766e]">
                            {dose.medicationName} {dose.dosage}
                          </span>{" "}
                          · {dose.instruction}
                        </p>
                        <p className="text-[11px] text-[#758780] mt-0.5">
                          {dose.patientRoom}
                          {dose.snoozedUntil &&
                            new Date(dose.snoozedUntil).getTime() > now.getTime() &&
                            ` · Ditunda hingga ${new Date(dose.snoozedUntil).toLocaleTimeString("id-ID", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0 pl-[78px] sm:pl-0">
                      <button
                        type="button"
                        onClick={() => onUpdateDoseStatus(dose, "taken")}
                        className="h-8 px-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Sudah
                      </button>
                      <button
                        type="button"
                        onClick={() => onSnoozeDose(dose, 10)}
                        className="h-8 px-2.5 rounded-lg bg-[#edf2f0] hover:bg-[#dfe6e3] text-[#12211b] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        title="Tunda 10 menit"
                      >
                        <Clock3 className="w-3 h-3 text-[#d97706]" />
                        +10m
                      </button>
                      <button
                        type="button"
                        onClick={() => openWhatsAppReminder(dose)}
                        className="h-8 w-8 rounded-lg border border-[#dfe6e3] hover:bg-[#ecfdf5] text-[#059669] flex items-center justify-center cursor-pointer"
                        title="Kirim pengingat WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Missed Alerts */}
        <section className="xl:col-span-5 bg-white rounded-2xl border border-[#dfe6e3] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e8eeeb] flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#12211b]">
                Peringatan Dosis Terlewat
              </h2>
              <p className="text-xs text-[#52645d]">
                Segera hubungi pasien atau keluarga untuk konfirmasi ulang
              </p>
            </div>
            <AlertTriangle className="w-5 h-5 text-[#e11d48]" />
          </div>

          <div className="divide-y divide-[#edf2f0]">
            {missedRecent.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-[#12211b]">
                  Tidak ada dosis terlewat
                </p>
                <p className="text-xs text-[#52645d] mt-1">
                  Kepatuhan pasien berada pada kondisi sangat baik.
                </p>
              </div>
            ) : (
              missedRecent.map((dose) => (
                <div key={dose.id} className="p-4 space-y-2 hover:bg-[#fffafb] transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#12211b]">
                        {dose.patientName}
                      </p>
                      <p className="text-xs text-[#52645d]">
                        {dose.medicationName} {dose.dosage} ·{" "}
                        <span className="font-mono">
                          {formatDateID(dose.date)} · {dose.time} WIB
                        </span>
                      </p>
                    </div>
                    <StatusBadge status="missed" compact />
                  </div>
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onUpdateDoseStatus(dose, "taken")}
                      className="h-7 px-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Konfirmasi Sudah
                    </button>
                    <button
                      type="button"
                      onClick={() => openWhatsAppReminder(dose)}
                      className="h-7 px-2.5 rounded-lg border border-[#dfe6e3] hover:bg-[#ecfdf5] text-[#059669] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MessageCircle className="w-3 h-3" />
                      Hubungi WA
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
