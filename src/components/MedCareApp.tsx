"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  CalendarDays,
  BellRing,
  Users,
  FileBarChart2,
  Volume2,
  VolumeX,
  RefreshCw,
} from "lucide-react";
import type {
  DoseStatus,
  EnrichedDose,
  MedicationSchedule,
  Patient,
} from "@/lib/types";
import {
  combineDateAndTime,
  toISODate,
} from "@/lib/date-utils";
import {
  playAlarmChime,
  requestBrowserNotificationPermission,
  showBrowserNotification,
} from "@/lib/alarm";
import { BrandMark } from "./BrandMark";
import { OverviewView } from "./OverviewView";
import { CalendarView } from "./CalendarView";
import { AlarmsView } from "./AlarmsView";
import { PatientsView } from "./PatientsView";
import { ReportsView } from "./ReportsView";
import { AlarmModal } from "./AlarmModal";
import { ToastStack, type ToastItem } from "./Toast";

type TabId = "overview" | "calendar" | "alarms" | "patients" | "reports";

const STORAGE_BACKUP_KEY = "obattepat_snapshot_v1";

interface BootstrapResponse {
  patients: Patient[];
  schedules: MedicationSchedule[];
  doses: EnrichedDose[];
  updatedAt: string;
  storageMode: "file" | "memory";
}

export function MedCareApp() {
  const [tab, setTab] = useState<TabId>("overview");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [schedules, setSchedules] = useState<MedicationSchedule[]>([]);
  const [doses, setDoses] = useState<EnrichedDose[]>([]);
  const [storageMode, setStorageMode] = useState<"file" | "memory">("file");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [now, setNow] = useState<Date | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | "unsupported"
  >("default");

  const [activeAlarmDose, setActiveAlarmDose] = useState<EnrichedDose | null>(null);
  const firedAlarmsRef = useRef<Set<string>>(new Set());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [scheduleTrigger, setScheduleTrigger] = useState(0);

  const pushToast = useCallback(
    (message: string, tone: ToastItem["tone"] = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    []
  );

  const persistSnapshot = useCallback(
    (nextPatients: Patient[], nextSchedules: MedicationSchedule[], nextDoses: EnrichedDose[]) => {
      try {
        localStorage.setItem(
          STORAGE_BACKUP_KEY,
          JSON.stringify({
            version: 1,
            patients: nextPatients,
            schedules: nextSchedules,
            doses: nextDoses,
            updatedAt: new Date().toISOString(),
          })
        );
      } catch {
        // Ignore storage quota issues
      }
    },
    []
  );

  const fetchBootstrap = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch("/api/bootstrap", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as BootstrapResponse;
      setPatients(json.patients);
      setSchedules(json.schedules);
      setDoses(json.doses);
      setStorageMode(json.storageMode);
      persistSnapshot(json.patients, json.schedules, json.doses);
    } catch {
      // Fallback to localStorage backup if network temporarily unavailable
      try {
        const cached = localStorage.getItem(STORAGE_BACKUP_KEY);
        if (cached) {
          const parsed = JSON.parse(cached) as BootstrapResponse;
          setPatients(parsed.patients || []);
          setSchedules(parsed.schedules || []);
          setDoses(parsed.doses || []);
          pushToast("Memuat data lokal cadangan (offline)", "info");
          return;
        }
      } catch {
        // ignore
      }
      setError("Gagal terhubung ke server API. Silakan coba muat ulang.");
    } finally {
      setLoading(false);
    }
  }, [persistSnapshot, pushToast]);

  useEffect(() => {
    const bootTimer = setTimeout(() => {
      setNow(new Date());
      if (typeof window !== "undefined") {
        if (!("Notification" in window)) {
          setNotificationPermission("unsupported");
        } else {
          setNotificationPermission(Notification.permission);
        }
      }
      void fetchBootstrap();
    }, 0);
    return () => clearTimeout(bootTimer);
  }, [fetchBootstrap]);

  // Live clock tick every 1 second
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Reset scroll position when switching views
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [tab]);

  // Watch upcoming/due alarms automatically
  useEffect(() => {
    if (!now || activeAlarmDose || doses.length === 0) return;
    const todayISO = toISODate(now);
    const nowMs = now.getTime();

    const dueDose = doses.find((d) => {
      if (d.status !== "pending") return false;
      if (d.alarmDismissed) return false;
      if (d.date !== todayISO) return false;
      if (firedAlarmsRef.current.has(d.id)) return false;

      if (d.snoozedUntil) {
        const snoozeMs = new Date(d.snoozedUntil).getTime();
        return nowMs >= snoozeMs && nowMs - snoozeMs < 5 * 60000;
      }

      const scheduledMs = combineDateAndTime(d.date, d.time).getTime();
      return nowMs >= scheduledMs && nowMs - scheduledMs < 2 * 60000;
    });

    if (dueDose) {
      firedAlarmsRef.current.add(dueDose.id);
      setActiveAlarmDose(dueDose);
      if (soundEnabled) playAlarmChime();
      showBrowserNotification(
        `Waktunya Minum Obat (${dueDose.time} WIB)`,
        `${dueDose.patientName} — ${dueDose.medicationName} ${dueDose.dosage} (${dueDose.instruction})`
      );
    }
  }, [now, doses, activeAlarmDose, soundEnabled]);

  const handleUpdateDoseStatus = useCallback(
    async (dose: EnrichedDose, status: DoseStatus) => {
      try {
        const res = await fetch(`/api/doses/${dose.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status,
            takenAt: status === "taken" ? new Date().toISOString() : null,
            alarmDismissed: status !== "pending",
          }),
        });
        if (!res.ok) throw new Error("Update failed");
        await fetchBootstrap();
        if (activeAlarmDose?.id === dose.id) {
          setActiveAlarmDose(null);
        }
        const msg =
          status === "taken"
            ? `${dose.patientName}: ${dose.medicationName} ditandai sudah minum`
            : status === "missed"
            ? `${dose.patientName}: ${dose.medicationName} ditandai terlewat`
            : `Status ${dose.medicationName} dikembalikan ke belum minum`;
        pushToast(msg, status === "missed" ? "info" : "success");
      } catch {
        pushToast("Gagal memperbarui status obat", "error");
      }
    },
    [activeAlarmDose, fetchBootstrap, pushToast]
  );

  const handleSnoozeDose = useCallback(
    async (dose: EnrichedDose, minutes: number) => {
      const snoozedUntil = new Date(Date.now() + minutes * 60000).toISOString();
      try {
        const res = await fetch(`/api/doses/${dose.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ snoozedUntil, alarmDismissed: false }),
        });
        if (!res.ok) throw new Error("Snooze failed");
        firedAlarmsRef.current.delete(dose.id);
        await fetchBootstrap();
        setActiveAlarmDose(null);
        pushToast(`Alarm ${dose.patientName} ditunda ${minutes} menit`, "info");
      } catch {
        pushToast("Gagal menunda alarm", "error");
      }
    },
    [fetchBootstrap, pushToast]
  );

  const handleDismissAlarm = useCallback(
    async (dose: EnrichedDose) => {
      setActiveAlarmDose(null);
      try {
        await fetch(`/api/doses/${dose.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ alarmDismissed: true }),
        });
        await fetchBootstrap();
      } catch {
        // ignore silent dismiss error
      }
    },
    [fetchBootstrap]
  );

  const handleCreateManualDose = useCallback(
    async (payload: {
      patientId: string;
      medicationName: string;
      dosage: string;
      form: MedicationSchedule["form"];
      instruction: string;
      date: string;
      time: string;
      status: DoseStatus;
      notes: string;
    }) => {
      try {
        const res = await fetch("/api/doses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Create dose failed");
        await fetchBootstrap();
        pushToast("Jadwal dosis manual berhasil ditambahkan", "success");
        return true;
      } catch {
        pushToast("Gagal menambahkan jadwal dosis", "error");
        return false;
      }
    },
    [fetchBootstrap, pushToast]
  );

  const handleSavePatient = useCallback(
    async (payload: Omit<Patient, "id" | "createdAt">, editingId?: string) => {
      try {
        const url = editingId ? `/api/patients/${editingId}` : "/api/patients";
        const method = editingId ? "PATCH" : "POST";
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Save patient failed");
        await fetchBootstrap();
        pushToast(
          editingId ? "Data pasien berhasil diperbarui" : "Pasien baru berhasil ditambahkan",
          "success"
        );
        return true;
      } catch {
        pushToast("Gagal menyimpan data pasien", "error");
        return false;
      }
    },
    [fetchBootstrap, pushToast]
  );

  const handleDeletePatient = useCallback(
    async (patient: Patient) => {
      if (!window.confirm(`Hapus pasien ${patient.name} beserta seluruh jadwal obatnya?`)) {
        return false;
      }
      try {
        const res = await fetch(`/api/patients/${patient.id}`, {
          method: "DELETE",
        });
        if (!res.ok) throw new Error("Delete failed");
        await fetchBootstrap();
        pushToast(`Pasien ${patient.name} telah dihapus`, "info");
        return true;
      } catch {
        pushToast("Gagal menghapus pasien", "error");
        return false;
      }
    },
    [fetchBootstrap, pushToast]
  );

  const handleSaveSchedule = useCallback(
    async (payload: Omit<MedicationSchedule, "id" | "createdAt">, editingId?: string) => {
      try {
        const url = editingId ? `/api/schedules/${editingId}` : "/api/schedules";
        const method = editingId ? "PATCH" : "POST";
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Save schedule failed");
        const json = await res.json();
        await fetchBootstrap();
        pushToast(
          editingId
            ? "Jadwal obat diperbarui & kalender disinkronkan"
            : `Jadwal disimpan (${json.generatedCount ?? 0} entri kalender dibuat)`,
          "success"
        );
        return true;
      } catch {
        pushToast("Gagal menyimpan jadwal obat. Periksa tanggal & jam.", "error");
        return false;
      }
    },
    [fetchBootstrap, pushToast]
  );

  const handleDeleteSchedule = useCallback(
    async (schedule: MedicationSchedule) => {
      if (!window.confirm(`Hapus jadwal obat ${schedule.medicationName}?`)) {
        return false;
      }
      try {
        const res = await fetch(`/api/schedules/${schedule.id}`, {
          method: "DELETE",
        });
        if (!res.ok) throw new Error("Delete schedule failed");
        await fetchBootstrap();
        pushToast(`Jadwal ${schedule.medicationName} dihapus`, "info");
        return true;
      } catch {
        pushToast("Gagal menghapus jadwal obat", "error");
        return false;
      }
    },
    [fetchBootstrap, pushToast]
  );

  const handleRequestNotification = useCallback(async () => {
    const result = await requestBrowserNotificationPermission();
    setNotificationPermission(result);
    if (result === "granted") {
      pushToast("Notifikasi browser berhasil diaktifkan", "success");
    } else if (result === "denied") {
      pushToast("Izin notifikasi ditolak oleh browser", "error");
    }
  }, [pushToast]);

  const handleResetDemo = useCallback(async () => {
    if (!window.confirm("Reset semua data ke contoh awal demo?")) return;
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      if (!res.ok) throw new Error("Reset failed");
      firedAlarmsRef.current.clear();
      await fetchBootstrap();
      pushToast("Data demo berhasil diperbarui", "success");
    } catch {
      pushToast("Gagal mereset data demo", "error");
    }
  }, [fetchBootstrap, pushToast]);

  const todayISO = now ? toISODate(now) : "";
  const pendingTodayCount = todayISO
    ? doses.filter((d) => d.date === todayISO && d.status === "pending").length
    : 0;
  const clockHHMM = now
    ? `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`
    : "--:--";

  const navItems: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: "overview", label: "Ringkasan", icon: LayoutDashboard },
    { id: "calendar", label: "Kalender", icon: CalendarDays },
    {
      id: "alarms",
      label: "Alarm",
      icon: BellRing,
      badge: pendingTodayCount > 0 ? pendingTodayCount : undefined,
    },
    { id: "patients", label: "Pasien & Jadwal", icon: Users },
    { id: "reports", label: "Laporan", icon: FileBarChart2 },
  ];

  return (
    <div className="min-h-screen flex bg-[#f4f7f6] text-[#12211b]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white border-r border-[#dfe6e3] sticky top-0 h-screen no-print">
        <div className="px-5 py-5 flex items-center gap-3 border-b border-[#edf2f0]">
          <BrandMark />
          <div className="min-w-0">
            <p className="text-base font-extrabold tracking-tight text-[#12211b] leading-tight">
              ObatTepat
            </p>
            <p className="text-[11px] text-[#52645d] font-medium truncate">
              Pengingat Obat Pasien
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Menu utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full h-11 px-3.5 rounded-xl flex items-center justify-between text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#e6f6f4] text-[#0f766e]"
                    : "text-[#52645d] hover:bg-[#f4f7f6] hover:text-[#12211b]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full ${
                      active
                        ? "bg-[#0f766e] text-white"
                        : "bg-[#fffbeb] text-[#92400e]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#edf2f0] space-y-3">
          <div className="rounded-xl bg-[#f4f7f6] p-3 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#758780]">
                Jam Lokal
              </p>
              <p className="text-lg font-bold font-mono tabular-nums text-[#12211b]">
                {clockHHMM} WIB
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playAlarmChime();
              }}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                soundEnabled
                  ? "bg-[#0f766e] text-white"
                  : "bg-[#dfe6e3] text-[#52645d]"
              }`}
              title={soundEnabled ? "Suara alarm aktif" : "Suara alarm mati"}
              aria-label={soundEnabled ? "Matikan suara alarm" : "Aktifkan suara alarm"}
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between px-1 text-[11px] text-[#758780]">
            <span>Mode: {storageMode === "file" ? "Server JSON" : "Cloud Memori"}</span>
            <button
              type="button"
              onClick={handleResetDemo}
              className="hover:text-[#0f766e] font-semibold inline-flex items-center gap-1 cursor-pointer"
              title="Reset data contoh"
            >
              <RefreshCw className="w-3 h-3" />
              Reset
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#dfe6e3] px-4 h-14 flex items-center justify-between no-print">
          <div className="flex items-center gap-2.5">
            <BrandMark className="w-8 h-8" />
            <span className="text-base font-extrabold tracking-tight text-[#12211b]">
              ObatTepat
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-[#0f766e] bg-[#e6f6f4] px-2.5 py-1 rounded-full">
              {clockHHMM}
            </span>
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playAlarmChime();
              }}
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                soundEnabled
                  ? "bg-[#0f766e] text-white"
                  : "bg-[#edf2f0] text-[#52645d]"
              }`}
              aria-label="Toggle suara alarm"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {loading || !now ? (
            <div className="space-y-5 animate-pulse">
              <div className="h-9 w-64 bg-[#dfe6e3] rounded-xl" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 bg-white border border-[#dfe6e3] rounded-2xl" />
                ))}
              </div>
              <div className="h-80 bg-white border border-[#dfe6e3] rounded-2xl" />
            </div>
          ) : error ? (
            <div className="bg-white rounded-2xl border border-[#fecdd3] p-8 text-center max-w-md mx-auto mt-12">
              <p className="text-base font-bold text-[#9f1239]">{error}</p>
              <button
                type="button"
                onClick={fetchBootstrap}
                className="mt-4 h-10 px-5 rounded-xl bg-[#0f766e] text-white text-sm font-semibold cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          ) : tab === "overview" ? (
            <OverviewView
              doses={doses}
              patients={patients}
              now={now}
              onUpdateDoseStatus={handleUpdateDoseStatus}
              onTriggerTestAlarm={(dose) => {
                if (soundEnabled) playAlarmChime();
                setActiveAlarmDose(dose);
              }}
              onNavigate={(nextTab) => setTab(nextTab)}
              onOpenNewSchedule={() => {
                setTab("patients");
                setScheduleTrigger((n) => n + 1);
              }}
            />
          ) : tab === "calendar" ? (
            <CalendarView
              doses={doses}
              patients={patients}
              onUpdateDoseStatus={handleUpdateDoseStatus}
              onCreateManualDose={handleCreateManualDose}
            />
          ) : tab === "alarms" ? (
            <AlarmsView
              doses={doses}
              now={now}
              soundEnabled={soundEnabled}
              notificationPermission={notificationPermission}
              onToggleSound={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playAlarmChime();
              }}
              onRequestNotification={handleRequestNotification}
              onUpdateDoseStatus={handleUpdateDoseStatus}
              onSnoozeDose={handleSnoozeDose}
              onTriggerTestAlarm={(dose) => {
                if (soundEnabled) playAlarmChime();
                setActiveAlarmDose(dose);
              }}
            />
          ) : tab === "patients" ? (
            <PatientsView
              patients={patients}
              schedules={schedules}
              doses={doses}
              openScheduleModalTrigger={scheduleTrigger}
              onSavePatient={handleSavePatient}
              onDeletePatient={handleDeletePatient}
              onSaveSchedule={handleSaveSchedule}
              onDeleteSchedule={handleDeleteSchedule}
            />
          ) : (
            <ReportsView
              doses={doses}
              patients={patients}
              onNotify={pushToast}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#dfe6e3] grid grid-cols-5 h-16 px-1 no-print"
        aria-label="Navigasi bawah"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                active ? "text-[#0f766e]" : "text-[#758780]"
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#d97706] text-white text-[9px] font-mono font-bold flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="truncate max-w-[64px]">
                {item.id === "patients" ? "Pasien" : item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Active Live Alarm Overlay */}
      <AlarmModal
        dose={activeAlarmDose}
        onMarkTaken={(d) => handleUpdateDoseStatus(d, "taken")}
        onSnooze={handleSnoozeDose}
        onDismiss={handleDismissAlarm}
      />

      {/* Toast Feedback */}
      <ToastStack
        toasts={toasts}
        onRemove={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
