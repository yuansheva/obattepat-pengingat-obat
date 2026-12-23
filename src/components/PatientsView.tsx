"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Pill,
  Phone,
  AlertCircle,
  Clock3,
  UserPlus,
  CalendarRange,
} from "lucide-react";
import type { EnrichedDose, MedicationSchedule, Patient } from "@/lib/types";
import { addDays, formatDateID, toISODate } from "@/lib/date-utils";
import { Modal } from "./Modal";

interface PatientsViewProps {
  patients: Patient[];
  schedules: MedicationSchedule[];
  doses: EnrichedDose[];
  openScheduleModalTrigger: number;
  onSavePatient: (payload: Omit<Patient, "id" | "createdAt">, editingId?: string) => Promise<boolean>;
  onDeletePatient: (patient: Patient) => Promise<boolean>;
  onSaveSchedule: (
    payload: Omit<MedicationSchedule, "id" | "createdAt">,
    editingId?: string
  ) => Promise<boolean>;
  onDeleteSchedule: (schedule: MedicationSchedule) => Promise<boolean>;
}

const DEFAULT_PATIENT_FORM = {
  medicalRecordNo: "",
  name: "",
  age: 45,
  gender: "L" as "L" | "P",
  phone: "",
  caregiverName: "",
  condition: "",
  room: "Rawat Jalan - Poli Umum",
  allergies: "Tidak ada",
  notes: "",
  active: true,
};

export function PatientsView({
  patients,
  schedules,
  doses,
  openScheduleModalTrigger,
  onSavePatient,
  onDeletePatient,
  onSaveSchedule,
  onDeleteSchedule,
}: PatientsViewProps) {
  const todayISO = toISODate();
  const [subTab, setSubTab] = useState<"patients" | "schedules">("patients");
  const [search, setSearch] = useState("");

  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [editingPatientId, setEditingPatientId] = useState<string | undefined>();
  const [patientForm, setPatientForm] = useState(DEFAULT_PATIENT_FORM);

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState<string | undefined>();
  const [lastTrigger, setLastTrigger] = useState(openScheduleModalTrigger);
  const [scheduleForm, setScheduleForm] = useState({
    patientId: patients[0]?.id || "",
    medicationName: "",
    dosage: "500 mg",
    form: "Tablet" as MedicationSchedule["form"],
    instruction: "Sesudah makan",
    times: ["07:00", "19:00"],
    startDate: todayISO,
    endDate: addDays(todayISO, 14),
    notes: "",
    active: true,
  });

  // Sync external "Tambah Jadwal" trigger cleanly during render without useEffect cascading renders
  if (openScheduleModalTrigger !== lastTrigger) {
    setLastTrigger(openScheduleModalTrigger);
    setEditingScheduleId(undefined);
    setScheduleForm({
      patientId: patients[0]?.id || "",
      medicationName: "",
      dosage: "500 mg",
      form: "Tablet",
      instruction: "Sesudah makan",
      times: ["07:00", "19:00"],
      startDate: todayISO,
      endDate: addDays(todayISO, 14),
      notes: "",
      active: true,
    });
    setScheduleModalOpen(true);
  }

  const patientMap = useMemo(
    () => new Map(patients.map((p) => [p.id, p])),
    [patients]
  );

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.medicalRecordNo.toLowerCase().includes(q) ||
        p.condition.toLowerCase().includes(q) ||
        p.room.toLowerCase().includes(q)
    );
  }, [patients, search]);

  const filteredSchedules = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return schedules;
    return schedules.filter((s) => {
      const pName = patientMap.get(s.patientId)?.name?.toLowerCase() || "";
      return (
        s.medicationName.toLowerCase().includes(q) ||
        pName.includes(q) ||
        s.instruction.toLowerCase().includes(q)
      );
    });
  }, [schedules, search, patientMap]);

  function openNewPatient() {
    setEditingPatientId(undefined);
    setPatientForm(DEFAULT_PATIENT_FORM);
    setPatientModalOpen(true);
  }

  function openEditPatient(p: Patient) {
    setEditingPatientId(p.id);
    setPatientForm({
      medicalRecordNo: p.medicalRecordNo,
      name: p.name,
      age: p.age,
      gender: p.gender,
      phone: p.phone,
      caregiverName: p.caregiverName,
      condition: p.condition,
      room: p.room,
      allergies: p.allergies,
      notes: p.notes,
      active: p.active,
    });
    setPatientModalOpen(true);
  }

  function openNewSchedule(patientId?: string) {
    setEditingScheduleId(undefined);
    setScheduleForm({
      patientId: patientId || patients[0]?.id || "",
      medicationName: "",
      dosage: "500 mg",
      form: "Tablet",
      instruction: "Sesudah makan",
      times: ["07:00", "19:00"],
      startDate: todayISO,
      endDate: addDays(todayISO, 14),
      notes: "",
      active: true,
    });
    setScheduleModalOpen(true);
  }

  function openEditSchedule(s: MedicationSchedule) {
    setEditingScheduleId(s.id);
    setScheduleForm({
      patientId: s.patientId,
      medicationName: s.medicationName,
      dosage: s.dosage,
      form: s.form,
      instruction: s.instruction,
      times: [...s.times],
      startDate: s.startDate,
      endDate: s.endDate,
      notes: s.notes,
      active: s.active,
    });
    setScheduleModalOpen(true);
  }

  function addTimeSlot() {
    if (scheduleForm.times.length >= 8) return;
    setScheduleForm((prev) => ({ ...prev, times: [...prev.times, "12:00"] }));
  }

  function updateTimeSlot(idx: number, value: string) {
    setScheduleForm((prev) => ({
      ...prev,
      times: prev.times.map((t, i) => (i === idx ? value : t)),
    }));
  }

  function removeTimeSlot(idx: number) {
    if (scheduleForm.times.length <= 1) return;
    setScheduleForm((prev) => ({
      ...prev,
      times: prev.times.filter((_, i) => i !== idx),
    }));
  }

  async function submitPatient(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onSavePatient(
      {
        ...patientForm,
        age: Number(patientForm.age),
      },
      editingPatientId
    );
    if (ok) setPatientModalOpen(false);
  }

  async function submitSchedule(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onSaveSchedule(scheduleForm, editingScheduleId);
    if (ok) setScheduleModalOpen(false);
  }

  function getPatientStats(patientId: string) {
    const pDoses = doses.filter((d) => d.patientId === patientId);
    const taken = pDoses.filter((d) => d.status === "taken").length;
    const missed = pDoses.filter((d) => d.status === "missed").length;
    const activeSch = schedules.filter((s) => s.patientId === patientId && s.active).length;
    const base = taken + missed;
    const adherence = base > 0 ? Math.round((taken / base) * 100) : 100;
    return { activeSch, adherence, taken, missed };
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#0f766e]">
            Master Data &amp; Penjadwalan
          </p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#12211b] mt-1">
            Pasien &amp; Jadwal Minum Obat
          </h1>
          <p className="text-sm text-[#52645d] mt-1">
            Kelola profil pasien serta jadwal obat otomatis lengkap dengan tanggal mulai, selesai, dan jam minum.
          </p>
        </div>
        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openNewPatient}
            className="h-10 px-4 rounded-xl bg-white border border-[#dfe6e3] hover:bg-[#edf2f0] text-[#12211b] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#0f766e] shrink-0" />
            Tambah Pasien
          </button>
          <button
            type="button"
            onClick={() => openNewSchedule()}
            className="h-10 px-4 rounded-xl bg-[#0f766e] hover:bg-[#0d625c] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            Tambah Jadwal Obat
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#dfe6e3] rounded-xl self-start">
          <button
            type="button"
            onClick={() => setSubTab("patients")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              subTab === "patients"
                ? "bg-[#0f766e] text-white"
                : "text-[#52645d] hover:text-[#12211b]"
            }`}
          >
            Daftar Pasien ({patients.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("schedules")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              subTab === "schedules"
                ? "bg-[#0f766e] text-white"
                : "text-[#52645d] hover:text-[#12211b]"
            }`}
          >
            Jadwal Obat ({schedules.length})
          </button>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#758780] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              subTab === "patients"
                ? "Cari nama, No. RM, atau diagnosis..."
                : "Cari nama obat atau pasien..."
            }
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
          />
        </div>
      </div>

      {/* Content */}
      {subTab === "patients" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredPatients.map((p) => {
            const st = getPatientStats(p.id);
            const hasAllergy = p.allergies && p.allergies.toLowerCase() !== "tidak ada";
            return (
              <article
                key={p.id}
                className="bg-white rounded-2xl border border-[#dfe6e3] p-5 flex flex-col justify-between gap-4 hover:border-[#c9d4cf] transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-mono font-semibold text-[#758780]">
                        {p.medicalRecordNo}
                      </p>
                      <h2 className="text-base font-bold text-[#12211b] truncate mt-0.5">
                        {p.name}
                      </h2>
                      <p className="text-xs text-[#52645d] mt-0.5">
                        {p.age} thn · {p.gender === "L" ? "Laki-laki" : "Perempuan"} · {p.room}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-mono font-bold px-2.5 py-1 rounded-full shrink-0 ${
                        st.adherence >= 85
                          ? "bg-[#ecfdf5] text-[#065f46]"
                          : st.adherence >= 65
                          ? "bg-[#fffbeb] text-[#92400e]"
                          : "bg-[#fff1f2] text-[#9f1239]"
                      }`}
                    >
                      {st.adherence}%
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#f4f7f6] px-3.5 py-2.5 text-xs space-y-1.5">
                    <p className="font-semibold text-[#12211b]">{p.condition}</p>
                    <p className="text-[#52645d] flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#0f766e]" />
                      <span className="font-mono">{p.phone}</span>
                      {p.caregiverName && (
                        <span className="text-[#758780] truncate">
                          ({p.caregiverName})
                        </span>
                      )}
                    </p>
                  </div>

                  {hasAllergy && (
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#9f1239] bg-[#fff1f2] px-2.5 py-1 rounded-lg">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Alergi: {p.allergies}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#edf2f0] flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#52645d] inline-flex items-center gap-1">
                    <Pill className="w-3.5 h-3.5 text-[#0f766e]" />
                    {st.activeSch} jadwal aktif
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openNewSchedule(p.id)}
                      className="h-8 px-2.5 rounded-lg bg-[#e6f6f4] hover:bg-[#ccfbf1] text-[#0f766e] text-xs font-semibold cursor-pointer"
                    >
                      + Obat
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditPatient(p)}
                      className="h-8 w-8 rounded-lg hover:bg-[#edf2f0] text-[#52645d] hover:text-[#12211b] flex items-center justify-center cursor-pointer"
                      aria-label="Edit pasien"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePatient(p)}
                      className="h-8 w-8 rounded-lg hover:bg-[#fff1f2] text-[#758780] hover:text-[#e11d48] flex items-center justify-center cursor-pointer"
                      aria-label="Hapus pasien"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#dfe6e3] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f4f7f6] border-b border-[#e8eeeb] text-[11px] font-bold uppercase tracking-wider text-[#52645d]">
                  <th className="py-3 px-4">Pasien</th>
                  <th className="py-3 px-4">Obat &amp; Dosis</th>
                  <th className="py-3 px-4">Jam Minum</th>
                  <th className="py-3 px-4">Periode Tanggal</th>
                  <th className="py-3 px-4">Aturan</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf2f0] text-sm">
                {filteredSchedules.map((s) => {
                  const patient = patientMap.get(s.patientId);
                  return (
                    <tr key={s.id} className="hover:bg-[#f9fbfa] transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#12211b]">
                          {patient?.name ?? "-"}
                        </p>
                        <p className="text-[11px] font-mono text-[#758780]">
                          {patient?.medicalRecordNo ?? "-"}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#0f766e]">{s.medicationName}</p>
                        <p className="text-xs text-[#52645d]">
                          {s.dosage} · {s.form}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1">
                          {s.times.map((t) => (
                            <span
                              key={t}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#e6f6f4] text-[#0f766e] text-xs font-mono font-bold"
                            >
                              <Clock3 className="w-3 h-3" />
                              {t}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#52645d]">
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          <CalendarRange className="w-3.5 h-3.5 text-[#758780]" />
                          {formatDateID(s.startDate)} – {formatDateID(s.endDate)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#52645d]">
                        {s.instruction}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEditSchedule(s)}
                            className="h-8 w-8 rounded-lg hover:bg-[#edf2f0] text-[#52645d] hover:text-[#12211b] flex items-center justify-center cursor-pointer"
                            aria-label="Edit jadwal"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSchedule(s)}
                            className="h-8 w-8 rounded-lg hover:bg-[#fff1f2] text-[#758780] hover:text-[#e11d48] flex items-center justify-center cursor-pointer"
                            aria-label="Hapus jadwal"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Patient Modal */}
      <Modal
        open={patientModalOpen}
        onClose={() => setPatientModalOpen(false)}
        title={editingPatientId ? "Edit Data Pasien" : "Tambah Pasien Baru"}
        subtitle="Lengkapi identitas pasien dan kontak keluarga untuk pengingat obat."
      >
        <form onSubmit={submitPatient} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                Nama Lengkap Pasien
              </label>
              <input
                required
                type="text"
                value={patientForm.name}
                onChange={(e) => setPatientForm({ ...patientForm, name: e.target.value })}
                placeholder="Contoh: Ahmad Hidayat"
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                No. Rekam Medis (Opsional)
              </label>
              <input
                type="text"
                value={patientForm.medicalRecordNo}
                onChange={(e) =>
                  setPatientForm({ ...patientForm, medicalRecordNo: e.target.value })
                }
                placeholder="Otomatis jika kosong"
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                  Usia (thn)
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  max={130}
                  value={patientForm.age}
                  onChange={(e) =>
                    setPatientForm({ ...patientForm, age: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                  Gender
                </label>
                <select
                  value={patientForm.gender}
                  onChange={(e) =>
                    setPatientForm({
                      ...patientForm,
                      gender: e.target.value as "L" | "P",
                    })
                  }
                  className="w-full h-10 px-2.5 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                No. WhatsApp / Telepon
              </label>
              <input
                required
                type="tel"
                value={patientForm.phone}
                onChange={(e) => setPatientForm({ ...patientForm, phone: e.target.value })}
                placeholder="0812xxxxxxxx"
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                Nama Pendamping / Keluarga
              </label>
              <input
                type="text"
                value={patientForm.caregiverName}
                onChange={(e) =>
                  setPatientForm({ ...patientForm, caregiverName: e.target.value })
                }
                placeholder="Contoh: Ibu Siti (Istri)"
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                Diagnosis / Kondisi
              </label>
              <input
                required
                type="text"
                value={patientForm.condition}
                onChange={(e) =>
                  setPatientForm({ ...patientForm, condition: e.target.value })
                }
                placeholder="Contoh: Hipertensi"
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                Ruangan / Unit
              </label>
              <input
                type="text"
                value={patientForm.room}
                onChange={(e) => setPatientForm({ ...patientForm, room: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                Riwayat Alergi Obat
              </label>
              <input
                type="text"
                value={patientForm.allergies}
                onChange={(e) =>
                  setPatientForm({ ...patientForm, allergies: e.target.value })
                }
                placeholder="Tulis 'Tidak ada' jika tidak memiliki alergi"
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPatientModalOpen(false)}
              className="h-10 px-4 rounded-xl border border-[#dfe6e3] text-sm font-semibold text-[#52645d] hover:bg-[#edf2f0] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[#0f766e] hover:bg-[#0d625c] text-white text-sm font-semibold cursor-pointer"
            >
              {editingPatientId ? "Simpan Perubahan" : "Simpan Pasien"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Schedule Modal */}
      <Modal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title={editingScheduleId ? "Edit Jadwal Obat" : "Buat Jadwal Minum Obat"}
        subtitle="Sistem akan otomatis mengisi kalender & alarm berdasarkan tanggal dan jam yang dipilih."
      >
        <form onSubmit={submitSchedule} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
              Pilih Pasien
            </label>
            <select
              required
              disabled={Boolean(editingScheduleId)}
              value={scheduleForm.patientId}
              onChange={(e) =>
                setScheduleForm({ ...scheduleForm, patientId: e.target.value })
              }
              className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm disabled:bg-[#f4f7f6] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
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
                value={scheduleForm.medicationName}
                onChange={(e) =>
                  setScheduleForm({ ...scheduleForm, medicationName: e.target.value })
                }
                placeholder="Contoh: Metformin"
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
                value={scheduleForm.dosage}
                onChange={(e) =>
                  setScheduleForm({ ...scheduleForm, dosage: e.target.value })
                }
                placeholder="Contoh: 500 mg"
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                Bentuk Sediaan
              </label>
              <select
                value={scheduleForm.form}
                onChange={(e) =>
                  setScheduleForm({
                    ...scheduleForm,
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
                required
                type="text"
                value={scheduleForm.instruction}
                onChange={(e) =>
                  setScheduleForm({ ...scheduleForm, instruction: e.target.value })
                }
                placeholder="Sesudah makan"
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>
          </div>

          {/* Multi-time schedule */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#12211b]">
                Jam Minum per Hari ({scheduleForm.times.length}x sehari)
              </label>
              <button
                type="button"
                onClick={addTimeSlot}
                className="text-xs font-semibold text-[#0f766e] hover:underline cursor-pointer"
              >
                + Tambah Jam
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {scheduleForm.times.map((t, idx) => (
                <div
                  key={idx}
                  className="inline-flex items-center gap-1 bg-[#f4f7f6] border border-[#dfe6e3] rounded-xl px-2 py-1"
                >
                  <input
                    type="time"
                    required
                    value={t}
                    onChange={(e) => updateTimeSlot(idx, e.target.value)}
                    className="bg-transparent text-sm font-mono font-bold text-[#12211b] focus:outline-none"
                  />
                  {scheduleForm.times.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTimeSlot(idx)}
                      className="text-[#758780] hover:text-[#e11d48] px-1 text-xs font-bold cursor-pointer"
                      aria-label="Hapus jam"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                Tanggal Mulai
              </label>
              <input
                required
                type="date"
                value={scheduleForm.startDate}
                onChange={(e) =>
                  setScheduleForm({ ...scheduleForm, startDate: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
                Tanggal Selesai
              </label>
              <input
                required
                type="date"
                value={scheduleForm.endDate}
                min={scheduleForm.startDate}
                onChange={(e) =>
                  setScheduleForm({ ...scheduleForm, endDate: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#12211b] mb-1.5">
              Catatan Khusus
            </label>
            <input
              type="text"
              value={scheduleForm.notes}
              onChange={(e) =>
                setScheduleForm({ ...scheduleForm, notes: e.target.value })
              }
              placeholder="Contoh: Hindari susu 1 jam sebelum/sesudah minum"
              className="w-full h-10 px-3 rounded-xl border border-[#dfe6e3] text-sm focus:outline-none focus:ring-2 focus:ring-[#0f766e]/25"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setScheduleModalOpen(false)}
              className="h-10 px-4 rounded-xl border border-[#dfe6e3] text-sm font-semibold text-[#52645d] hover:bg-[#edf2f0] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[#0f766e] hover:bg-[#0d625c] text-white text-sm font-semibold cursor-pointer"
            >
              {editingScheduleId ? "Perbarui Jadwal" : "Simpan & Generate Kalender"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
