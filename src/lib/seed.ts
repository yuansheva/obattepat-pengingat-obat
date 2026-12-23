import type { AppDatabase, DoseLog, MedicationSchedule, Patient } from "./types";
import { addDays, combineDateAndTime, enumerateDates, toHHMM, toISODate } from "./date-utils";

export function buildSeedDatabase(referenceDate: Date = new Date()): AppDatabase {
  const today = toISODate(referenceDate);
  const createdAt = referenceDate.toISOString();

  const patients: Patient[] = [
    {
      id: "pat-001",
      medicalRecordNo: "RM-2026-0142",
      name: "Budi Santoso",
      age: 58,
      gender: "L",
      phone: "081234567890",
      caregiverName: "Ratri Santoso (Istri)",
      condition: "Diabetes Melitus Tipe 2",
      room: "Rawat Jalan - Poli Dalam",
      allergies: "Tidak ada",
      notes: "Kontrol gula darah puasa setiap hari Minggu pagi.",
      active: true,
      createdAt,
    },
    {
      id: "pat-002",
      medicalRecordNo: "RM-2026-0189",
      name: "Siti Aminah",
      age: 64,
      gender: "P",
      phone: "081398765432",
      caregiverName: "Fahmi Hidayat (Anak)",
      condition: "Hipertensi Esensial",
      room: "Rawat Jalan - Poli Jantung",
      allergies: "Sulfa",
      notes: "Catat tekanan darah setiap pagi sebelum sarapan.",
      active: true,
      createdAt,
    },
    {
      id: "pat-003",
      medicalRecordNo: "RM-2026-0214",
      name: "Hendra Wijaya",
      age: 51,
      gender: "L",
      phone: "082112233445",
      caregiverName: "Lina Wijaya (Istri)",
      condition: "Dislipidemia & Hipertensi",
      room: "Rawat Jalan - Poli Umum",
      allergies: "Tidak ada",
      notes: "Hindari makanan berlemak tinggi saat malam hari.",
      active: true,
      createdAt,
    },
    {
      id: "pat-004",
      medicalRecordNo: "RM-2026-0256",
      name: "Dewi Lestari",
      age: 42,
      gender: "P",
      phone: "085611223399",
      caregiverName: "Mandiri",
      condition: "GERD Kronis",
      room: "Rawat Jalan - Gastro",
      allergies: "Aspirin",
      notes: "Jangan langsung berbaring 2 jam setelah minum obat malam.",
      active: true,
      createdAt,
    },
    {
      id: "pat-005",
      medicalRecordNo: "RM-2026-0301",
      name: "Agus Pratama",
      age: 70,
      gender: "L",
      phone: "081788990011",
      caregiverName: "Nisa Pratama (Anak)",
      condition: "Pasca Stroke & Jantung",
      room: "Kamar Melati 2B",
      allergies: "Penisilin",
      notes: "Butuh pendampingan keluarga saat jadwal minum obat sore.",
      active: true,
      createdAt,
    },
    {
      id: "pat-006",
      medicalRecordNo: "RM-2026-0338",
      name: "Rina Kusuma",
      age: 35,
      gender: "P",
      phone: "087855667788",
      caregiverName: "Mandiri",
      condition: "Anemia & Pemulihan Infeksi",
      room: "Rawat Jalan - Poli Umum",
      allergies: "Tidak ada",
      notes: "Konsumsi dengan air putih, hindari teh/kopi 1 jam sesudahnya.",
      active: true,
      createdAt,
    },
  ];

  // Put one medication time slightly ahead (~15 min from now) for immediate demo alarm visibility
  const upcomingDate = new Date(referenceDate.getTime() + 18 * 60 * 1000);
  const upcomingTime = toHHMM(upcomingDate);

  const schedules: MedicationSchedule[] = [
    {
      id: "sch-001",
      patientId: "pat-001",
      medicationName: "Metformin",
      dosage: "500 mg",
      form: "Tablet",
      instruction: "Sesudah makan",
      times: ["07:00", "19:00"],
      startDate: addDays(today, -10),
      endDate: addDays(today, 20),
      notes: "Telan utuh dengan air hangat",
      active: true,
      createdAt,
    },
    {
      id: "sch-002",
      patientId: "pat-001",
      medicationName: "Glimepiride",
      dosage: "2 mg",
      form: "Tablet",
      instruction: "Sebelum sarapan",
      times: ["06:30"],
      startDate: addDays(today, -10),
      endDate: addDays(today, 20),
      notes: "Pastikan segera makan setelah minum",
      active: true,
      createdAt,
    },
    {
      id: "sch-003",
      patientId: "pat-002",
      medicationName: "Amlodipine",
      dosage: "5 mg",
      form: "Tablet",
      instruction: "Sesudah makan pagi",
      times: ["08:00"],
      startDate: addDays(today, -12),
      endDate: addDays(today, 25),
      notes: "Cek tekanan darah terlebih dahulu",
      active: true,
      createdAt,
    },
    {
      id: "sch-004",
      patientId: "pat-002",
      medicationName: "Candesartan",
      dosage: "8 mg",
      form: "Tablet",
      instruction: "Sesudah makan malam",
      times: ["20:00"],
      startDate: addDays(today, -7),
      endDate: addDays(today, 25),
      notes: "Pengingat khusus keluarga",
      active: true,
      createdAt,
    },
    {
      id: "sch-005",
      patientId: "pat-003",
      medicationName: "Atorvastatin",
      dosage: "20 mg",
      form: "Tablet",
      instruction: "Sebelum tidur",
      times: ["21:00"],
      startDate: addDays(today, -10),
      endDate: addDays(today, 20),
      notes: "Efektif diminum malam hari",
      active: true,
      createdAt,
    },
    {
      id: "sch-006",
      patientId: "pat-003",
      medicationName: "Lisinopril",
      dosage: "10 mg",
      form: "Tablet",
      instruction: "Sesudah makan",
      times: [upcomingTime],
      startDate: addDays(today, -6),
      endDate: addDays(today, 14),
      notes: "Jadwal pengingat aktif terdekat",
      active: true,
      createdAt,
    },
    {
      id: "sch-007",
      patientId: "pat-004",
      medicationName: "Omeprazole",
      dosage: "20 mg",
      form: "Kapsul",
      instruction: "30 menit sebelum makan",
      times: ["06:45", "18:30"],
      startDate: addDays(today, -8),
      endDate: addDays(today, 12),
      notes: "Jangan membuka isi kapsul",
      active: true,
      createdAt,
    },
    {
      id: "sch-008",
      patientId: "pat-005",
      medicationName: "Clopidogrel",
      dosage: "75 mg",
      form: "Tablet",
      instruction: "Sesudah makan siang",
      times: ["13:00"],
      startDate: addDays(today, -12),
      endDate: addDays(today, 30),
      notes: "Wajib dipantau perawat/keluarga",
      active: true,
      createdAt,
    },
    {
      id: "sch-009",
      patientId: "pat-005",
      medicationName: "Insulin Glargine",
      dosage: "10 UI",
      form: "Injeksi",
      instruction: "Suntik subkutan malam",
      times: ["20:30"],
      startDate: addDays(today, -8),
      endDate: addDays(today, 22),
      notes: "Rotasi titik suntik setiap hari",
      active: true,
      createdAt,
    },
    {
      id: "sch-010",
      patientId: "pat-006",
      medicationName: "Sangobion / Zat Besi",
      dosage: "1 kapsul",
      form: "Kapsul",
      instruction: "Sesudah makan",
      times: ["09:00", "17:00"],
      startDate: addDays(today, -5),
      endDate: addDays(today, 15),
      notes: "Minum dengan segelas air putih",
      active: true,
      createdAt,
    },
  ];

  const doses: DoseLog[] = [];
  const nowMs = referenceDate.getTime();
  const minSeedDate = addDays(today, -12);
  const maxSeedDate = addDays(today, 14);

  schedules.forEach((sch, sIdx) => {
    const start = sch.startDate > minSeedDate ? sch.startDate : minSeedDate;
    const end = sch.endDate < maxSeedDate ? sch.endDate : maxSeedDate;
    const days = enumerateDates(start, end, 45);

    days.forEach((isoDate, dIdx) => {
      sch.times.forEach((time, tIdx) => {
        const scheduledDt = combineDateAndTime(isoDate, time);
        const diffMin = (scheduledDt.getTime() - nowMs) / 60000;
        const hash = (sIdx * 17 + dIdx * 31 + tIdx * 13) % 10;

        let status: DoseLog["status"] = "pending";
        let takenAt: string | null = null;
        let notes = "";

        if (isoDate < today) {
          // Past days: realistic ~85% adherence
          if (hash === 2 || (sch.id === "sch-004" && dIdx % 3 === 0) || (sch.id === "sch-007" && hash === 7)) {
            status = "missed";
            notes = "Pasien lupa atau sedang bepergian";
          } else {
            status = "taken";
            const delayMin = (hash % 4) * 5 + 2;
            takenAt = new Date(scheduledDt.getTime() + delayMin * 60000).toISOString();
          }
        } else if (isoDate === today) {
          if (diffMin < -45) {
            // Earlier today: mostly taken, one missed for demo realism
            if (sch.id === "sch-007" && tIdx === 0) {
              status = "missed";
              notes = "Terlewat saat jam sibuk pagi, harap konfirmasi ulang";
            } else {
              status = "taken";
              takenAt = new Date(scheduledDt.getTime() + 6 * 60000).toISOString();
            }
          } else {
            status = "pending";
          }
        } else {
          status = "pending";
        }

        doses.push({
          id: `dose-${sch.id}-${isoDate}-${time.replace(":", "")}`,
          scheduleId: sch.id,
          patientId: sch.patientId,
          medicationName: sch.medicationName,
          dosage: sch.dosage,
          form: sch.form,
          instruction: sch.instruction,
          date: isoDate,
          time,
          status,
          takenAt,
          snoozedUntil: null,
          alarmDismissed: status !== "pending",
          notes,
          createdAt,
          updatedAt: createdAt,
        });
      });
    });
  });

  doses.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  return {
    version: 1,
    patients,
    schedules,
    doses,
    updatedAt: createdAt,
  };
}
