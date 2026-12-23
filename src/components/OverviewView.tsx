"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  AlertTriangle,
  MessageCircle,
  BellRing,
  ArrowRight,
  RotateCcw,
  Plus,
  CalendarDays,
  Pill,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  YAxis,
} from "recharts";
import type { DoseStatus, EnrichedDose, Patient } from "@/lib/types";
import {
  addDays,
  combineDateAndTime,
  formatCountdown,
  formatDateID,
  formatDateShortID,
  formatTimeFromISO,
  toISODate,
} from "@/lib/date-utils";
import { openWhatsAppReminder } from "@/lib/alarm";
import { StatusBadge } from "./StatusBadge";

interface OverviewViewProps {
  doses: EnrichedDose[];
  patients: Patient[];
  now: Date;
  onUpdateDoseStatus: (dose: EnrichedDose, status: DoseStatus) => void;
  onTriggerTestAlarm: (dose: EnrichedDose) => void;
  onNavigate: (tab: "calendar" | "alarms" | "patients" | "reports") => void;
  onOpenNewSchedule: () => void;
}

export function OverviewView({
  doses,
  patients,
  now,
  onUpdateDoseStatus,
  onTriggerTestAlarm,
  onNavigate,
  onOpenNewSchedule,
}: OverviewViewProps) {
  const [filter, setFilter] = useState<"all" | DoseStatus>("all");
  const todayISO = toISODate(now);

  const todayDoses = useMemo(
    () =>
      doses
        .filter((d) => d.date === todayISO)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [doses, todayISO]
  );

  const stats = useMemo(() => {
    const taken = todayDoses.filter((d) => d.status === "taken").length;
    const pending = todayDoses.filter((d) => d.status === "pending").length;
    const missed = todayDoses.filter((d) => d.status === "missed").length;
    const total = todayDoses.length;
    const pct = total > 0 ? Math.round((taken / total) * 100) : 100;
    return { total, taken, pending, missed, pct };
  }, [todayDoses]);

  const nextDose = useMemo(() => {
    const pending = todayDoses.filter((d) => d.status === "pending");
    if (pending.length === 0) return null;
    const upcoming = pending.find(
      (d) => combineDateAndTime(d.date, d.time).getTime() >= now.getTime() - 10 * 60000
    );
    return upcoming ?? pending[0];
  }, [todayDoses, now]);

  const filteredToday = useMemo(() => {
    if (filter === "all") return todayDoses;
    return todayDoses.filter((d) => d.status === filter);
  }, [todayDoses, filter]);

  const trend7 = useMemo(() => {
    const days: { label: string; sudah: number; terlewat: number; menunggu: number }[] = [];
    for (let i = -6; i <= 0; i += 1) {
      const iso = addDays(todayISO, i);
      const list = doses.filter((d) => d.date === iso);
      days.push({
        label: formatDateShortID(iso),
        sudah: list.filter((d) => d.status === "taken").length,
        terlewat: list.filter((d) => d.status === "missed").length,
        menunggu: list.filter((d) => d.status === "pending").length,
      });
    }
    return days;
  }, [doses, todayISO]);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#0f766e]">
            Ringkasan Operasional
          </p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#12211b] mt-1">
            Pemantauan Obat Hari Ini
          </h1>
          <p className="text-sm text-[#52645d] mt-1">
            {formatDateID(todayISO, true)} · {patients.length} pasien aktif terdaftar
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("calendar")}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-white border border-[#dfe6e3] text-sm font-semibold text-[#12211b] hover:bg-[#edf2f0] transition-colors cursor-pointer"
          >
            <CalendarDays className="w-4 h-4 text-[#0f766e]" />
            Buka Kalender
          </button>
          <button
            type="button"
            onClick={onOpenNewSchedule}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-[#0f766e] hover:bg-[#0d625c] text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah Jadwal
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="bg-white rounded-2xl border border-[#dfe6e3] p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#52645d]">
              Kepatuhan Hari Ini
            </span>
            <span className="w-8 h-8 rounded-lg bg-[#e6f6f4] text-[#0f766e] flex items-center justify-center">
              <Pill className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#12211b] mt-2.5">
            {stats.pct}%
          </p>
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#edf2f0] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0f766e] transition-all duration-500"
              style={{ width: `${stats.pct}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#dfe6e3] p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#52645d]">
              Sudah Minum
            </span>
            <span className="w-8 h-8 rounded-lg bg-[#ecfdf5] text-[#059669] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#065f46] mt-2.5">
            {stats.taken}
          </p>
          <p className="text-xs text-[#758780] mt-1">
            dari {stats.total} dosis terjadwal
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#dfe6e3] p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#52645d]">
              Belum Minum
            </span>
            <span className="w-8 h-8 rounded-lg bg-[#fffbeb] text-[#d97706] flex items-center justify-center">
              <Clock3 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#92400e] mt-2.5">
            {stats.pending}
          </p>
          <p className="text-xs text-[#758780] mt-1">menunggu konfirmasi</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#dfe6e3] p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#52645d]">Terlewat</span>
            <span className="w-8 h-8 rounded-lg bg-[#fff1f2] text-[#e11d48] flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#9f1239] mt-2.5">
            {stats.missed}
          </p>
          <p className="text-xs text-[#758780] mt-1">perlu tindak lanjut</p>
        </div>
      </div>

      {/* Main Split: Today Timeline + Side Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Timeline List */}
        <section className="xl:col-span-8 bg-white rounded-2xl border border-[#dfe6e3] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e8eeeb] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#12211b]">
                Jadwal Minum Obat Hari Ini
              </h2>
              <p className="text-xs text-[#52645d]">
                Klik tombol konfirmasi untuk memperbarui status pasien secara langsung
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#f4f7f6] rounded-xl self-start sm:self-auto">
              {(
                [
                  { id: "all", label: "Semua" },
                  { id: "pending", label: "Belum" },
                  { id: "taken", label: "Sudah" },
                  { id: "missed", label: "Terlewat" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    filter === item.id
                      ? "bg-white text-[#12211b] shadow-xs"
                      : "text-[#52645d] hover:text-[#12211b]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#edf2f0]">
            {filteredToday.length === 0 ? (
              <div className="py-12 px-6 text-center">
                <p className="text-sm font-semibold text-[#12211b]">
                  Tidak ada jadwal pada filter ini
                </p>
                <p className="text-xs text-[#52645d] mt-1">
                  Coba pilih filter lain atau tambahkan jadwal obat baru.
                </p>
              </div>
            ) : (
              filteredToday.map((dose) => (
                <div
                  key={dose.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-[#f9fbfa] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="w-14 shrink-0 text-center py-1.5 rounded-xl bg-[#f4f7f6] border border-[#e3eae7]">
                      <p className="text-sm font-bold font-mono tabular-nums text-[#12211b]">
                        {dose.time}
                      </p>
                      <p className="text-[10px] font-medium text-[#758780]">WIB</p>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#12211b] truncate">
                          {dose.patientName}
                        </p>
                        <StatusBadge
                          status={dose.status}
                          snoozedUntil={dose.snoozedUntil}
                          compact
                        />
                      </div>
                      <p className="text-xs text-[#52645d] mt-0.5 truncate">
                        <span className="font-semibold text-[#0f766e]">
                          {dose.medicationName} {dose.dosage}
                        </span>{" "}
                        · {dose.instruction} · {dose.patientRoom}
                      </p>
                      {dose.status === "taken" && dose.takenAt && (
                        <p className="text-[11px] text-[#059669] mt-0.5">
                          Dikonfirmasi pukul {formatTimeFromISO(dose.takenAt)} WIB
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:shrink-0 pl-[70px] sm:pl-0">
                    {dose.status !== "taken" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onUpdateDoseStatus(dose, "taken")}
                          className="h-8 px-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Sudah
                        </button>
                        {dose.status !== "missed" && (
                          <button
                            type="button"
                            onClick={() => onUpdateDoseStatus(dose, "missed")}
                            className="h-8 px-2.5 rounded-lg bg-[#fff1f2] hover:bg-[#ffe4e6] text-[#9f1239] text-xs font-semibold transition-colors cursor-pointer"
                            title="Tandai terlewat"
                          >
                            Terlewat
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUpdateDoseStatus(dose, "pending")}
                        className="h-8 px-2.5 rounded-lg bg-[#edf2f0] hover:bg-[#dfe6e3] text-[#52645d] text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        title="Kembalikan ke belum minum"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Batal
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openWhatsAppReminder(dose)}
                      className="h-8 w-8 rounded-lg border border-[#dfe6e3] hover:bg-[#ecfdf5] hover:border-[#a7f3d0] text-[#059669] flex items-center justify-center transition-colors cursor-pointer"
                      title="Kirim pengingat WhatsApp"
                      aria-label="Kirim pengingat WhatsApp"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Right Side Column */}
        <div className="xl:col-span-4 space-y-5">
          {/* Next Alarm Card */}
          <div className="bg-[#0f766e] rounded-2xl p-5 text-white shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-100 uppercase tracking-[0.08em] whitespace-nowrap">
                <BellRing className="w-3.5 h-3.5 shrink-0" />
                Pengingat Terdekat
              </span>
              {nextDose && (
                <span className="text-[11px] font-mono font-semibold bg-white/15 px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
                  {formatCountdown(
                    combineDateAndTime(nextDose.date, nextDose.time),
                    now
                  )}
                </span>
              )}
            </div>

            {nextDose ? (
              <div className="mt-4">
                <p className="text-3xl font-bold font-mono tabular-nums leading-none">
                  {nextDose.time} WIB
                </p>
                <p className="text-base font-bold mt-3">{nextDose.patientName}</p>
                <p className="text-xs text-teal-100 mt-1">
                  {nextDose.medicationName} {nextDose.dosage} · {nextDose.instruction}
                </p>
                <div className="mt-4 pt-4 border-t border-white/15 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateDoseStatus(nextDose, "taken")}
                    className="flex-1 h-9 rounded-xl bg-white text-[#0f766e] hover:bg-teal-50 text-xs font-bold transition-colors cursor-pointer"
                  >
                    Tandai Sudah Minum
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerTestAlarm(nextDose)}
                    className="h-9 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors cursor-pointer"
                    title="Uji tampilan dan suara alarm"
                  >
                    Uji Alarm
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <p className="text-base font-bold">Semua obat hari ini selesai</p>
                <p className="text-xs text-teal-100 mt-1">
                  Tidak ada dosis menunggu tersisa untuk hari ini.
                </p>
              </div>
            )}
          </div>

          {/* 7-day mini chart */}
          <div className="bg-white rounded-2xl border border-[#dfe6e3] p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#12211b]">
                  Tren 7 Hari Terakhir
                </h3>
                <p className="text-xs text-[#52645d]">
                  Perbandingan sudah vs terlewat
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("reports")}
                className="text-xs font-semibold text-[#0f766e] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                Laporan
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trend7} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: "#52645d" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#758780" }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#12211b",
                      border: "none",
                      borderRadius: "10px",
                      color: "#ffffff",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="sudah" name="Sudah Minum" stackId="a" fill="#059669" radius={[0, 0, 3, 3]} />
                  <Bar dataKey="menunggu" name="Belum Minum" stackId="a" fill="#f59e0b" />
                  <Bar dataKey="terlewat" name="Terlewat" stackId="a" fill="#e11d48" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-3 pt-3 border-t border-[#edf2f0] flex items-center justify-center gap-4 text-[11px] text-[#52645d]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#059669]" /> Sudah
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#f59e0b]" /> Belum
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#e11d48]" /> Terlewat
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
