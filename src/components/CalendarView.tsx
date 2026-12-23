"use client";

import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  MessageCircle,
  Plus,
  Calendar as CalendarIcon,
} from "lucide-react";
import type { DoseStatus, EnrichedDose, MedicationSchedule, Patient } from "@/lib/types";
import {
  formatDateID,
  formatMonthYearID,
  formatTimeFromISO,
  getMonthGrid,
  getWeekdayLabels,
  toHHMM,
  toISODate,
} from "@/lib/date-utils";
import { openWhatsAppReminder } from "@/lib/alarm";
import { StatusBadge } from "./StatusBadge";
import { Modal } from "./Modal";

interface CalendarViewProps {
  doses: EnrichedDose[];
  patients: Patient[];
  onUpdateDoseStatus: (dose: EnrichedDose, status: DoseStatus) => void;
  onCreateManualDose: (payload: {
    patientId: string;
    medicationName: string;
    dosage: string;
    form: MedicationSchedule["form"];
    instruction: string;
    date: string;
    time: string;
    status: DoseStatus;
    notes: string;
  }) => Promise<boolean>;
}

export function CalendarView({
  doses,
  patients,
  onUpdateDoseStatus,
  onCreateManualDose,
}: CalendarViewProps) {
  const todayISO = toISODate();
  const nowObj = new Date();
  const [viewYear, setViewYear] = useState(nowObj.getFullYear());
  const [viewMonth, setViewMonth] = useState(nowObj.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [patientFilter, setPatientFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | DoseStatus>("all");
  const [addModalOpen, setAddModalOpen] = useState(false);

  const [manualForm, setManualForm] = useState({
    patientId: patients[0]?.id || "",
    medicationName: "",
    dosage: "500 mg",
    form: "Tablet" as MedicationSchedule["form"],
    instruction: "Sesudah makan",
    date: todayISO,
    time: toHHMM(),
    status: "pending" as DoseStatus,
    notes: "",
  });

  const cells = useMemo(
    () => getMonthGrid(viewYear, viewMonth, todayISO),
    [viewYear, viewMonth, todayISO]
  );

  const filteredDoses = useMemo(() => {
    return doses.filter((d) => {
      if (patientFilter !== "all" && d.patientId !== patientFilter) return false;
      if (statusFilter !== "all" && d.status !== statusFilter) return false;
      return true;
    });
  }, [doses, patientFilter, statusFilter]);

  const byDate = useMemo(() => {
    const map = new Map<
      string,
      { total: number; taken: number; pending: number; missed: number; items: EnrichedDose[] }
    >();
    for (const d of filteredDoses) {
      const existing = map.get(d.date) || {
        total: 0,
        taken: 0,
        pending: 0,
        missed: 0,
        items: [],
      };
      existing.total += 1;
      if (d.status === "taken") existing.taken += 1;
      else if (d.status === "missed") existing.missed += 1;
      else existing.pending += 1;
      existing.items.push(d);
      map.set(d.date, existing);
    }
    map.forEach((v) => v.items.sort((a, b) => a.time.localeCompare(b.time)));
    return map;
  }, [filteredDoses]);

  const selectedDayData = byDate.get(selectedDate) || {
    total: 0,
    taken: 0,
    pending: 0,
    missed: 0,
    items: [],
  };

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function jumpToday() {
    const t = new Date();
    setViewYear(t.getFullYear());
    setViewMonth(t.getMonth());
    setSelectedDate(toISODate(t));
  }

  async function handleSubmitManual(e: React.FormEvent) {
    e.preventDefault();
    if (!manualForm.patientId || !manualForm.medicationName.trim()) return;
    const ok = await onCreateManualDose({
      ...manualForm,
      date: manualForm.date || selectedDate,
    });
    if (ok) {
      setSelectedDate(manualForm.date || selectedDate);
      setAddModalOpen(false);
      setManualForm((prev) => ({
        ...prev,
        medicationName: "",
        notes: "",
      }));
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#0f766e]">
            Kalender Kepatuhan
          </p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#12211b] mt-1">
            Kalender Sudah &amp; Belum Minum Obat
          </h1>
          <p className="text-sm text-[#52645d] mt-1">
            Pilih tanggal untuk melihat detail pasien, nama obat, jam minum, dan status konfirmasi.
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
          <select
            value={patientFilter}
            onChange={(e) => setPatientFilter(e.target.value)}
            aria-label="Filter pasien"
            className="h-10 px-3 rounded-xl bg-white border border-[#dfe6e3] text-xs font-semibold text-[#12211b] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
          >
            <option value="all">Semua Pasien</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | DoseStatus)}
            aria-label="Filter status"
            className="h-10 px-3 rounded-xl bg-white border border-[#dfe6e3] text-xs font-semibold text-[#12211b] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
          >
            <option value="all">Semua Status</option>
            <option value="taken">Sudah Minum</option>
            <option value="pending">Belum Minum</option>
            <option value="missed">Terlewat</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setManualForm((prev) => ({
                ...prev,
                patientId: patientFilter !== "all" ? patientFilter : patients[0]?.id || "",
                date: selectedDate,
              }));
              setAddModalOpen(true);
            }}
            className="h-10 px-3.5 rounded-xl bg-[#0f766e] hover:bg-[#0d625c] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            Tambah Dosis
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Monthly Calendar */}
        <section className="xl:col-span-7 bg-white rounded-2xl border border-[#dfe6e3] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e8eeeb] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="text-base sm:text-lg font-bold text-[#12211b]">
                {formatMonthYearID(viewYear, viewMonth)}
              </h2>
              <button
                type="button"
                onClick={jumpToday}
                className="px-2.5 py-1 rounded-lg bg-[#e6f6f4] hover:bg-[#ccfbf1] text-[#0f766e] text-xs font-semibold transition-colors cursor-pointer"
              >
                Hari Ini
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={prevMonth}
                className="w-8 h-8 rounded-lg hover:bg-[#edf2f0] flex items-center justify-center text-[#52645d] hover:text-[#12211b] cursor-pointer"
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="w-8 h-8 rounded-lg hover:bg-[#edf2f0] flex items-center justify-center text-[#52645d] hover:text-[#12211b] cursor-pointer"
                aria-label="Bulan berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-3 sm:p-4">
            <div className="grid grid-cols-7 mb-2">
              {getWeekdayLabels().map((day) => (
                <div
                  key={day}
                  className="text-center text-[11px] font-semibold uppercase tracking-wide text-[#758780] py-1"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {cells.map((cell) => {
                const info = byDate.get(cell.iso);
                const isSelected = cell.iso === selectedDate;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDate(cell.iso)}
                    className={`min-h-[62px] sm:min-h-[76px] p-1.5 sm:p-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[#e6f6f4] border-[#0f766e] ring-1 ring-[#0f766e]/25"
                        : cell.inCurrentMonth
                        ? "bg-white border-[#edf2f0] hover:border-[#c9d4cf] hover:bg-[#f9fbfa]"
                        : "bg-[#f8faf9] border-transparent opacity-50 hover:opacity-80"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-xs font-mono font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                          cell.isToday
                            ? "bg-[#0f766e] text-white"
                            : isSelected
                            ? "text-[#0f766e]"
                            : "text-[#12211b]"
                        }`}
                      >
                        {cell.day}
                      </span>
                      {info && info.total > 0 && (
                        <span className="hidden sm:inline text-[10px] font-mono text-[#758780]">
                          {info.total}
                        </span>
                      )}
                    </div>

                    {info && info.total > 0 && (
                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        {info.taken > 0 && (
                          <span
                            className="inline-flex items-center gap-0.5 text-[10px] font-mono font-bold text-[#065f46] bg-[#ecfdf5] px-1 rounded"
                            title={`${info.taken} sudah minum`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
                            <span className="hidden sm:inline">{info.taken}</span>
                          </span>
                        )}
                        {info.pending > 0 && (
                          <span
                            className="inline-flex items-center gap-0.5 text-[10px] font-mono font-bold text-[#92400e] bg-[#fffbeb] px-1 rounded"
                            title={`${info.pending} belum minum`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />
                            <span className="hidden sm:inline">{info.pending}</span>
                          </span>
                        )}
                        {info.missed > 0 && (
                          <span
                            className="inline-flex items-center gap-0.5 text-[10px] font-mono font-bold text-[#9f1239] bg-[#fff1f2] px-1 rounded"
                            title={`${info.missed} terlewat`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-[#e11d48]" />
                            <span className="hidden sm:inline">{info.missed}</span>
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="mt-4 pt-3.5 border-t border-[#edf2f0] flex flex-wrap items-center gap-4 text-xs text-[#52645d]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#059669]" />
                Sudah Minum
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]" />
                Belum Minum
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#e11d48]" />
                Terlewat
              </span>
            </div>
          </div>
        </section>

        {/* Selected Date Detail Drawer/Panel */}
        <section className="xl:col-span-5 bg-white rounded-2xl border border-[#dfe6e3] flex flex-col overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e8eeeb]">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0f766e]">
              <CalendarIcon className="w-3.5 h-3.5" />
              Detail Jadwal Tanggal
            </div>
            <h2 className="text-base font-bold text-[#12211b] mt-1">
              {formatDateID(selectedDate, true)}
            </h2>

            <div className="grid grid-cols-3 gap-2 mt-3">
              <div className="rounded-xl bg-[#ecfdf5] px-3 py-2">
                <p className="text-[11px] font-medium text-[#065f46]">Sudah</p>
                <p className="text-lg font-bold font-mono text-[#065f46]">
                  {selectedDayData.taken}
                </p>
              </div>
              <div className="rounded-xl bg-[#fffbeb] px-3 py-2">
                <p className="text-[11px] font-medium text-[#92400e]">Belum</p>
                <p className="text-lg font-bold font-mono text-[#92400e]">
                  {selectedDayData.pending}
                </p>
              </div>
              <div className="rounded-xl bg-[#fff1f2] px-3 py-2">
                <p className="text-[11px] font-medium text-[#9f1239]">Terlewat</p>
                <p className="text-lg font-bold font-mono text-[#9f1239]">
                  {selectedDayData.missed}
                </p>
              </div>
            </div>
          </div>

          <div className="divide-y divide-[#edf2f0] overflow-y-auto max-h-[540px] flex-1">
            {selectedDayData.items.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-[#12211b]">
                  Tidak ada jadwal obat di tanggal ini
                </p>
                <p className="text-xs text-[#52645d] mt-1">
                  Klik tombol &quot;Tambah Dosis&quot; untuk menambahkan jadwal manual.
                </p>
              </div>
            ) : (
              selectedDayData.items.map((dose) => (
                <div key={dose.id} className="p-4 space-y-2.5 hover:bg-[#f9fbfa] transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold bg-[#edf2f0] text-[#12211b] px-2 py-0.5 rounded-md">
                          {dose.time} WIB
                        </span>
                        <span className="text-sm font-bold text-[#12211b]">
                          {dose.patientName}
                        </span>
                      </div>
                      <p className="text-xs text-[#52645d] mt-1">
                        <span className="font-semibold text-[#0f766e]">
                          {dose.medicationName} {dose.dosage}
                        </span>{" "}
                        ({dose.form}) · {dose.instruction}
                      </p>
                      {dose.status === "taken" && dose.takenAt && (
                        <p className="text-[11px] text-[#059669] mt-0.5">
                          Diminum pukul {formatTimeFromISO(dose.takenAt)} WIB
                        </p>
                      )}
                      {dose.notes && (
                        <p className="text-[11px] text-[#758780] mt-0.5 italic">
                          Catatan: {dose.notes}
                        </p>
                      )}
                    </div>
                    <StatusBadge
                      status={dose.status}
                      snoozedUntil={dose.snoozedUntil}
                      compact
                    />
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    {dose.status !== "taken" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onUpdateDoseStatus(dose, "taken")}
                          className="h-7 px-2.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Sudah Minum
                        </button>
                        {dose.status !== "missed" && (
                          <button
                            type="button"
                            onClick={() => onUpdateDoseStatus(dose, "missed")}
                            className="h-7 px-2.5 rounded-lg bg-[#fff1f2] hover:bg-[#ffe4e6] text-[#9f1239] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            Terlewat
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUpdateDoseStatus(dose, "pending")}
                        className="h-7 px-2.5 rounded-lg bg-[#edf2f0] hover:bg-[#dfe6e3] text-[#52645d] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset Status
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openWhatsAppReminder(dose)}
                      className="h-7 px-2.5 rounded-lg border border-[#dfe6e3] hover:bg-[#ecfdf5] text-[#059669] text-[11px] font-semibold inline-flex items-center gap-1 ml-auto cursor-pointer"
                    >
                      <MessageCircle className="w-3 h-3" />
                      WhatsApp
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Add Manual Dose Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Tambah Jadwal Dosis Manual"
        subtitle="Tambahkan satu jadwal obat khusus pada tanggal dan jam tertentu."
      >
        <form onSubmit={handleSubmitManual} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
              Pasien
            </label>
            <select
              required
              value={manualForm.patientId}
              onChange={(e) =>
                setManualForm({ ...manualForm, patientId: e.target.value })
              }
              className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.medicalRecordNo})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                Nama Obat
              </label>
              <input
                required
                type="text"
                placeholder="Contoh: Paracetamol"
                value={manualForm.medicationName}
                onChange={(e) =>
                  setManualForm({ ...manualForm, medicationName: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                Dosis
              </label>
              <input
                required
                type="text"
                placeholder="Contoh: 500 mg"
                value={manualForm.dosage}
                onChange={(e) =>
                  setManualForm({ ...manualForm, dosage: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                Tanggal Minum
              </label>
              <input
                required
                type="date"
                value={manualForm.date}
                onChange={(e) =>
                  setManualForm({ ...manualForm, date: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                Jam Minum
              </label>
              <input
                required
                type="time"
                value={manualForm.time}
                onChange={(e) =>
                  setManualForm({ ...manualForm, time: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                Bentuk Obat
              </label>
              <select
                value={manualForm.form}
                onChange={(e) =>
                  setManualForm({
                    ...manualForm,
                    form: e.target.value as MedicationSchedule["form"],
                  })
                }
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              >
                {["Tablet", "Kapsul", "Sirup", "Injeksi", "Tetes", "Sachet"].map(
                  (f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  )
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                Aturan Pakai
              </label>
              <input
                type="text"
                value={manualForm.instruction}
                onChange={(e) =>
                  setManualForm({ ...manualForm, instruction: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
              Catatan Tambahan
            </label>
            <input
              type="text"
              placeholder="Opsional..."
              value={manualForm.notes}
              onChange={(e) =>
                setManualForm({ ...manualForm, notes: e.target.value })
              }
              className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="h-10 px-4 rounded-xl border border-[#dfe6e3] text-sm font-semibold text-[#52645d] hover:bg-[#edf2f0] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[#0f766e] hover:bg-[#0d625c] text-white text-sm font-semibold cursor-pointer"
            >
              Simpan Dosis
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
