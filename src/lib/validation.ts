import { z } from "zod";

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const medicationFormSchema = z.enum([
  "Tablet",
  "Kapsul",
  "Sirup",
  "Injeksi",
  "Tetes",
  "Sachet",
]);

export const doseStatusSchema = z.enum(["pending", "taken", "missed"]);

export const createPatientSchema = z.object({
  medicalRecordNo: z.string().trim().min(2).max(32).optional(),
  name: z.string().trim().min(2, "Nama pasien minimal 2 karakter").max(100),
  age: z.coerce.number().int().min(0).max(130),
  gender: z.enum(["L", "P"]),
  phone: z.string().trim().min(6, "Nomor telepon wajib diisi").max(30),
  caregiverName: z.string().trim().max(100).optional().default(""),
  condition: z.string().trim().min(2, "Kondisi/diagnosis wajib diisi").max(120),
  room: z.string().trim().max(60).optional().default("Rawat Jalan"),
  allergies: z.string().trim().max(160).optional().default("Tidak ada"),
  notes: z.string().trim().max(400).optional().default(""),
  active: z.boolean().optional().default(true),
});

export const updatePatientSchema = createPatientSchema.partial();

export const createScheduleSchema = z
  .object({
    patientId: z.string().trim().min(1, "Pasien wajib dipilih"),
    medicationName: z.string().trim().min(2, "Nama obat wajib diisi").max(120),
    dosage: z.string().trim().min(1, "Dosis wajib diisi").max(60),
    form: medicationFormSchema.default("Tablet"),
    instruction: z.string().trim().min(1).max(120).default("Sesudah makan"),
    times: z
      .array(z.string().regex(timeRegex, "Format jam harus HH:mm"))
      .min(1, "Minimal 1 jam minum obat")
      .max(8, "Maksimal 8 jadwal per hari"),
    startDate: z.string().regex(dateRegex, "Format tanggal harus YYYY-MM-DD"),
    endDate: z.string().regex(dateRegex, "Format tanggal harus YYYY-MM-DD"),
    notes: z.string().trim().max(300).optional().default(""),
    active: z.boolean().optional().default(true),
  })
  .refine((v) => v.startDate <= v.endDate, {
    message: "Tanggal selesai harus sama atau setelah tanggal mulai",
    path: ["endDate"],
  });

export const updateScheduleSchema = z.object({
  medicationName: z.string().trim().min(2).max(120).optional(),
  dosage: z.string().trim().min(1).max(60).optional(),
  form: medicationFormSchema.optional(),
  instruction: z.string().trim().min(1).max(120).optional(),
  times: z.array(z.string().regex(timeRegex)).min(1).max(8).optional(),
  startDate: z.string().regex(dateRegex).optional(),
  endDate: z.string().regex(dateRegex).optional(),
  notes: z.string().trim().max(300).optional(),
  active: z.boolean().optional(),
});

export const createDoseSchema = z.object({
  patientId: z.string().trim().min(1),
  medicationName: z.string().trim().min(2).max(120),
  dosage: z.string().trim().min(1).max(60),
  form: medicationFormSchema.default("Tablet"),
  instruction: z.string().trim().max(120).optional().default("Sesudah makan"),
  date: z.string().regex(dateRegex),
  time: z.string().regex(timeRegex),
  status: doseStatusSchema.optional().default("pending"),
  notes: z.string().trim().max(300).optional().default(""),
});

export const updateDoseSchema = z.object({
  status: doseStatusSchema.optional(),
  takenAt: z.string().nullable().optional(),
  snoozedUntil: z.string().nullable().optional(),
  alarmDismissed: z.boolean().optional(),
  notes: z.string().trim().max(300).optional(),
  time: z.string().regex(timeRegex).optional(),
  date: z.string().regex(dateRegex).optional(),
});
