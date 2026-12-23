import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type {
  AppDatabase,
  DailyReportPoint,
  DoseLog,
  EnrichedDose,
  MedicationSchedule,
  Patient,
  PatientReportRow,
  ReportSummary,
} from "./types";
import { buildSeedDatabase } from "./seed";
import { enumerateDates, formatDateShortID, toISODate } from "./date-utils";

const DATA_FILE =
  process.env.DATA_FILE_PATH ||
  (process.env.VERCEL
    ? path.join("/tmp", "obattepat-db.json")
    : path.join(process.cwd(), "data", "obattepat-db.json"));

type StorageMode = "file" | "memory";

interface StoreState {
  db: AppDatabase | null;
  mode: StorageMode;
}

const globalForStore = globalThis as unknown as {
  __obatTepatStore?: StoreState;
};

if (!globalForStore.__obatTepatStore) {
  globalForStore.__obatTepatStore = {
    db: null,
    mode: "file",
  };
}

const state = globalForStore.__obatTepatStore;

function ensureDir(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function writeDB(db: AppDatabase): void {
  db.updatedAt = new Date().toISOString();
  state.db = db;
  try {
    ensureDir(DATA_FILE);
    const tmp = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
    fs.renameSync(tmp, DATA_FILE);
    state.mode = "file";
  } catch {
    // Graceful fallback for read-only serverless runtimes (e.g. Vercel)
    state.mode = "memory";
  }
}

export function getStorageMode(): StorageMode {
  return state.mode;
}

export function getDB(): AppDatabase {
  if (state.db) {
    return state.db;
  }
  try {
    if (fs.existsSync(/*turbopackIgnore: true*/ DATA_FILE)) {
      const raw = fs.readFileSync(/*turbopackIgnore: true*/ DATA_FILE, "utf8");
      const parsed = JSON.parse(raw) as AppDatabase;
      if (parsed && Array.isArray(parsed.patients) && Array.isArray(parsed.doses)) {
        state.db = parsed;
        state.mode = "file";
        return parsed;
      }
    }
  } catch {
    // Ignore corrupt or inaccessible file and initialize fresh seed
  }
  const seeded = buildSeedDatabase();
  writeDB(seeded);
  return seeded;
}

export function resetDB(): AppDatabase {
  const seeded = buildSeedDatabase();
  writeDB(seeded);
  return seeded;
}

export function restoreDBSnapshot(snapshot: AppDatabase): AppDatabase {
  const normalized: AppDatabase = {
    version: snapshot.version || 1,
    patients: Array.isArray(snapshot.patients) ? snapshot.patients : [],
    schedules: Array.isArray(snapshot.schedules) ? snapshot.schedules : [],
    doses: Array.isArray(snapshot.doses) ? snapshot.doses : [],
    updatedAt: new Date().toISOString(),
  };
  writeDB(normalized);
  return normalized;
}

function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString("hex")}`;
}

export function generateDosesForSchedule(
  schedule: MedicationSchedule,
  existingDoses: DoseLog[]
): DoseLog[] {
  const dates = enumerateDates(schedule.startDate, schedule.endDate, 90);
  const existingKeys = new Set(
    existingDoses
      .filter((d) => d.scheduleId === schedule.id)
      .map((d) => `${d.date}__${d.time}`)
  );
  const now = new Date().toISOString();
  const created: DoseLog[] = [];

  for (const date of dates) {
    for (const time of schedule.times) {
      const key = `${date}__${time}`;
      if (existingKeys.has(key)) continue;
      created.push({
        id: generateId("dose"),
        scheduleId: schedule.id,
        patientId: schedule.patientId,
        medicationName: schedule.medicationName,
        dosage: schedule.dosage,
        form: schedule.form,
        instruction: schedule.instruction,
        date,
        time,
        status: "pending",
        takenAt: null,
        snoozedUntil: null,
        alarmDismissed: false,
        notes: "",
        createdAt: now,
        updatedAt: now,
      });
    }
  }
  return created;
}

export function sortDoses(doses: DoseLog[]): DoseLog[] {
  return [...doses].sort((a, b) =>
    `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
  );
}

export function enrichDoses(doses: DoseLog[], patients: Patient[]): EnrichedDose[] {
  const map = new Map(patients.map((p) => [p.id, p]));
  return doses.map((d) => {
    const p = map.get(d.patientId);
    return {
      ...d,
      patientName: p?.name ?? "Pasien Tidak Diketahui",
      patientPhone: p?.phone ?? "",
      patientMRN: p?.medicalRecordNo ?? "-",
      patientRoom: p?.room ?? "-",
      patientAllergies: p?.allergies ?? "Tidak ada",
    };
  });
}

// --- Patients ---

export function listPatients(): Patient[] {
  return getDB().patients;
}

export function getPatient(id: string): Patient | undefined {
  return getDB().patients.find((p) => p.id === id);
}

export function createPatient(input: Omit<Patient, "id" | "createdAt" | "medicalRecordNo"> & { medicalRecordNo?: string }): Patient {
  const db = getDB();
  const nextNum = String(db.patients.length + 340).padStart(4, "0");
  const patient: Patient = {
    ...input,
    id: generateId("pat"),
    medicalRecordNo: input.medicalRecordNo?.trim() || `RM-${new Date().getFullYear()}-${nextNum}`,
    createdAt: new Date().toISOString(),
  };
  db.patients.unshift(patient);
  writeDB(db);
  return patient;
}

export function updatePatient(id: string, patch: Partial<Omit<Patient, "id" | "createdAt">>): Patient | null {
  const db = getDB();
  const idx = db.patients.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  db.patients[idx] = { ...db.patients[idx], ...patch };
  writeDB(db);
  return db.patients[idx];
}

export function deletePatient(id: string): boolean {
  const db = getDB();
  const before = db.patients.length;
  db.patients = db.patients.filter((p) => p.id !== id);
  if (db.patients.length === before) return false;
  db.schedules = db.schedules.filter((s) => s.patientId !== id);
  db.doses = db.doses.filter((d) => d.patientId !== id);
  writeDB(db);
  return true;
}

// --- Schedules ---

export function listSchedules(patientId?: string | null): MedicationSchedule[] {
  const db = getDB();
  if (!patientId) return db.schedules;
  return db.schedules.filter((s) => s.patientId === patientId);
}

export function createSchedule(
  input: Omit<MedicationSchedule, "id" | "createdAt">
): { schedule: MedicationSchedule; generatedDoses: DoseLog[] } | null {
  const db = getDB();
  const exists = db.patients.some((p) => p.id === input.patientId);
  if (!exists) return null;

  const uniqueTimes = Array.from(new Set(input.times)).sort();
  const schedule: MedicationSchedule = {
    ...input,
    times: uniqueTimes,
    id: generateId("sch"),
    createdAt: new Date().toISOString(),
  };
  db.schedules.unshift(schedule);

  const generatedDoses = schedule.active ? generateDosesForSchedule(schedule, db.doses) : [];
  db.doses = sortDoses([...db.doses, ...generatedDoses]);
  writeDB(db);
  return { schedule, generatedDoses };
}

export function updateSchedule(
  id: string,
  patch: Partial<Omit<MedicationSchedule, "id" | "createdAt" | "patientId">>
): MedicationSchedule | null {
  const db = getDB();
  const idx = db.schedules.findIndex((s) => s.id === id);
  if (idx === -1) return null;

  const prev = db.schedules[idx];
  const updated: MedicationSchedule = {
    ...prev,
    ...patch,
    times: patch.times ? Array.from(new Set(patch.times)).sort() : prev.times,
  };
  db.schedules[idx] = updated;

  const today = toISODate();
  // Remove future pending doses from the previous schedule definition so edits apply cleanly
  db.doses = db.doses.filter(
    (d) =>
      !(
        d.scheduleId === id &&
        d.status === "pending" &&
        d.date >= today
      )
  );

  if (updated.active) {
    const startForRegen = updated.startDate > today ? updated.startDate : today;
    const regenSchedule = { ...updated, startDate: startForRegen };
    const newDoses = generateDosesForSchedule(regenSchedule, db.doses);
    db.doses = sortDoses([...db.doses, ...newDoses]);
  }

  writeDB(db);
  return updated;
}

export function deleteSchedule(id: string): boolean {
  const db = getDB();
  const before = db.schedules.length;
  db.schedules = db.schedules.filter((s) => s.id !== id);
  if (db.schedules.length === before) return false;
  const today = toISODate();
  // Keep historical taken/missed logs for reporting integrity; remove future pending doses
  db.doses = db.doses.filter(
    (d) => !(d.scheduleId === id && (d.status === "pending" || d.date >= today))
  );
  writeDB(db);
  return true;
}

// --- Doses ---

export interface DoseFilter {
  date?: string | null;
  from?: string | null;
  to?: string | null;
  patientId?: string | null;
  status?: string | null;
}

export function listDoses(filter: DoseFilter = {}): EnrichedDose[] {
  const db = getDB();
  let items = db.doses;
  if (filter.date) {
    items = items.filter((d) => d.date === filter.date);
  }
  if (filter.from) {
    items = items.filter((d) => d.date >= filter.from!);
  }
  if (filter.to) {
    items = items.filter((d) => d.date <= filter.to!);
  }
  if (filter.patientId) {
    items = items.filter((d) => d.patientId === filter.patientId);
  }
  if (filter.status && filter.status !== "all") {
    items = items.filter((d) => d.status === filter.status);
  }
  return enrichDoses(sortDoses(items), db.patients);
}

export function createManualDose(
  input: Omit<DoseLog, "id" | "scheduleId" | "takenAt" | "snoozedUntil" | "alarmDismissed" | "createdAt" | "updatedAt">
): DoseLog | null {
  const db = getDB();
  if (!db.patients.some((p) => p.id === input.patientId)) return null;
  const now = new Date().toISOString();
  const dose: DoseLog = {
    ...input,
    id: generateId("dose"),
    scheduleId: null,
    takenAt: input.status === "taken" ? now : null,
    snoozedUntil: null,
    alarmDismissed: input.status !== "pending",
    createdAt: now,
    updatedAt: now,
  };
  db.doses = sortDoses([...db.doses, dose]);
  writeDB(db);
  return dose;
}

export function updateDose(
  id: string,
  patch: Partial<Pick<DoseLog, "status" | "takenAt" | "snoozedUntil" | "alarmDismissed" | "notes" | "date" | "time">>
): DoseLog | null {
  const db = getDB();
  const idx = db.doses.findIndex((d) => d.id === id);
  if (idx === -1) return null;

  const existing = db.doses[idx];
  const nextStatus = patch.status ?? existing.status;
  let nextTakenAt = patch.takenAt !== undefined ? patch.takenAt : existing.takenAt;
  if (patch.status === "taken" && !nextTakenAt) {
    nextTakenAt = new Date().toISOString();
  }
  if (patch.status && patch.status !== "taken") {
    nextTakenAt = null;
  }

  const updated: DoseLog = {
    ...existing,
    ...patch,
    status: nextStatus,
    takenAt: nextTakenAt,
    snoozedUntil:
      patch.status === "taken" || patch.status === "missed"
        ? null
        : patch.snoozedUntil !== undefined
        ? patch.snoozedUntil
        : existing.snoozedUntil,
    alarmDismissed:
      patch.status === "taken" || patch.status === "missed"
        ? true
        : patch.alarmDismissed !== undefined
        ? patch.alarmDismissed
        : existing.alarmDismissed,
    updatedAt: new Date().toISOString(),
  };

  db.doses[idx] = updated;
  db.doses = sortDoses(db.doses);
  writeDB(db);
  return updated;
}

export function deleteDose(id: string): boolean {
  const db = getDB();
  const before = db.doses.length;
  db.doses = db.doses.filter((d) => d.id !== id);
  if (db.doses.length === before) return false;
  writeDB(db);
  return true;
}

// --- Reports ---

export function buildReport(from: string, to: string, patientId?: string | null): ReportSummary {
  const db = getDB();
  const records = listDoses({ from, to, patientId });

  const total = records.length;
  const taken = records.filter((r) => r.status === "taken").length;
  const missed = records.filter((r) => r.status === "missed").length;
  const pending = records.filter((r) => r.status === "pending").length;
  const completedBase = taken + missed;
  const adherenceRate = completedBase > 0 ? Math.round((taken / completedBase) * 100) : total > 0 ? 0 : 100;

  const dates = enumerateDates(from, to, 62);
  const daily: DailyReportPoint[] = dates.map((d) => {
    const dayItems = records.filter((r) => r.date === d);
    const dtaken = dayItems.filter((r) => r.status === "taken").length;
    const dmissed = dayItems.filter((r) => r.status === "missed").length;
    const dpending = dayItems.filter((r) => r.status === "pending").length;
    const dBase = dtaken + dmissed;
    return {
      date: d,
      label: formatDateShortID(d),
      taken: dtaken,
      pending: dpending,
      missed: dmissed,
      total: dayItems.length,
      adherenceRate: dBase > 0 ? Math.round((dtaken / dBase) * 100) : 0,
    };
  });

  const targetPatients = patientId
    ? db.patients.filter((p) => p.id === patientId)
    : db.patients;

  const byPatient: PatientReportRow[] = targetPatients.map((p) => {
    const pItems = records.filter((r) => r.patientId === p.id);
    const ptaken = pItems.filter((r) => r.status === "taken").length;
    const pmissed = pItems.filter((r) => r.status === "missed").length;
    const ppending = pItems.filter((r) => r.status === "pending").length;
    const pBase = ptaken + pmissed;
    const lastTaken = pItems
      .filter((r) => r.status === "taken" && r.takenAt)
      .sort((a, b) => (b.takenAt || "").localeCompare(a.takenAt || ""))[0]?.takenAt ?? null;

    return {
      patientId: p.id,
      medicalRecordNo: p.medicalRecordNo,
      name: p.name,
      condition: p.condition,
      room: p.room,
      phone: p.phone,
      total: pItems.length,
      taken: ptaken,
      pending: ppending,
      missed: pmissed,
      adherenceRate: pBase > 0 ? Math.round((ptaken / pBase) * 100) : 0,
      lastTakenAt: lastTaken,
    };
  });

  return {
    from,
    to,
    patientId: patientId || null,
    totals: {
      total,
      taken,
      pending,
      missed,
      adherenceRate,
    },
    daily,
    byPatient,
    records,
  };
}

export function reportToCSV(report: ReportSummary): string {
  const statusLabel: Record<string, string> = {
    taken: "Sudah Minum",
    pending: "Belum Minum",
    missed: "Terlewat",
  };
  const escape = (val: string | number | null | undefined) => {
    const str = String(val ?? "");
    if (/[",\n;]/.test(str)) {
      return `"${str.replaceAll('"', '""')}"`;
    }
    return str;
  };

  const headers = [
    "Tanggal",
    "Jam Jadwal",
    "No. RM",
    "Nama Pasien",
    "Ruangan",
    "Nama Obat",
    "Dosis",
    "Bentuk",
    "Aturan Pakai",
    "Status",
    "Waktu Konfirmasi Minum",
    "Catatan",
  ];

  const rows = report.records.map((r) => [
    r.date,
    r.time,
    r.patientMRN,
    r.patientName,
    r.patientRoom,
    r.medicationName,
    r.dosage,
    r.form,
    r.instruction,
    statusLabel[r.status] || r.status,
    r.takenAt ? new Date(r.takenAt).toLocaleString("id-ID") : "-",
    r.notes,
  ]);

  // UTF-8 BOM so Excel in Windows/Indonesia renders cleanly
  return "\uFEFF" + [headers, ...rows].map((row) => row.map(escape).join(",")).join("\r\n");
}
