export type DoseStatus = "pending" | "taken" | "missed";

export interface Patient {
  id: string;
  medicalRecordNo: string;
  name: string;
  age: number;
  gender: "L" | "P";
  phone: string;
  caregiverName: string;
  condition: string;
  room: string;
  allergies: string;
  notes: string;
  active: boolean;
  createdAt: string;
}

export interface MedicationSchedule {
  id: string;
  patientId: string;
  medicationName: string;
  dosage: string;
  form: "Tablet" | "Kapsul" | "Sirup" | "Injeksi" | "Tetes" | "Sachet";
  instruction: string;
  times: string[]; // e.g. ["07:00", "13:00", "19:00"]
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  notes: string;
  active: boolean;
  createdAt: string;
}

export interface DoseLog {
  id: string;
  scheduleId: string | null;
  patientId: string;
  medicationName: string;
  dosage: string;
  form: MedicationSchedule["form"];
  instruction: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  status: DoseStatus;
  takenAt: string | null; // ISO timestamp
  snoozedUntil: string | null; // ISO timestamp
  alarmDismissed: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppDatabase {
  version: number;
  patients: Patient[];
  schedules: MedicationSchedule[];
  doses: DoseLog[];
  updatedAt: string;
}

export interface EnrichedDose extends DoseLog {
  patientName: string;
  patientPhone: string;
  patientMRN: string;
  patientRoom: string;
  patientAllergies: string;
}

export interface PatientReportRow {
  patientId: string;
  medicalRecordNo: string;
  name: string;
  condition: string;
  room: string;
  phone: string;
  total: number;
  taken: number;
  pending: number;
  missed: number;
  adherenceRate: number;
  lastTakenAt: string | null;
}

export interface DailyReportPoint {
  date: string;
  label: string;
  taken: number;
  pending: number;
  missed: number;
  total: number;
  adherenceRate: number;
}

export interface ReportSummary {
  from: string;
  to: string;
  patientId: string | null;
  totals: {
    total: number;
    taken: number;
    pending: number;
    missed: number;
    adherenceRate: number;
  };
  daily: DailyReportPoint[];
  byPatient: PatientReportRow[];
  records: EnrichedDose[];
}
