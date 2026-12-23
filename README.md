# ObatTepat — Pengingat, Kalender & Laporan Minum Obat Pasien

Aplikasi web modern siap deploy berbasis **Next.js (App Router + TypeScript)**, **Tailwind CSS v4**, dan **HTTP REST API** untuk membantu klinik, perawat, keluarga, maupun caregiver memantau kepatuhan minum obat pasien.

## Fitur Utama

- **Ringkasan Hari Ini**: KPI kepatuhan harian, jumlah dosis sudah minum / belum minum / terlewat, kartu pengingat terdekat dengan hitung mundur real-time, lini masa jadwal hari ini, serta grafik tren 7 hari.
- **Kalender Interaktif**: Tampilan kalender bulanan dengan indikator warna status (`Sudah Minum`, `Belum Minum`, `Terlewat`) di setiap tanggal. Klik tanggal mana pun untuk melihat detail pasien, nama obat, dosis, jam minum, serta tombol konfirmasi cepat atau tambah dosis manual.
- **Alarm & Pengingat Aktif**:
  - Alarm suara otomatis berbasis **Web Audio API** (tanpa ketergantungan file MP3 eksternal).
  - Dukungan **Browser Notification API**.
  - Fitur **Tunda (Snooze) 10 / 30 menit**, **Tandai Sudah Minum**, **Tes Alarm**, serta kirim pengingat langsung ke **WhatsApp**.
- **Manajemen Pasien & Jadwal Obat**: Tambah/edit/hapus profil pasien (No. RM, usia, kontak WA, pendamping, diagnosis, ruangan, alergi) dan jadwal obat multi-jam (contoh: `07:00`, `13:00`, `19:00`) dengan periode tanggal mulai & selesai yang otomatis mengisi kalender.
- **Laporan Kepatuhan Pasien**: Filter rentang tanggal (`7/14/30 hari` atau kustom) dan per pasien, grafik batang harian & persentase kepatuhan per pasien (Recharts), tabel ringkasan & riwayat lengkap jam konfirmasi minum, **Unduh CSV (UTF-8 Excel)**, **Cetak / Simpan PDF** lengkap dengan kop & kolom tanda tangan, serta **Salin Ringkasan WhatsApp**.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

Build produksi:

```bash
npm run build
npm run start
```

## Endpoint HTTP REST API

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| `GET` | `/api/health` | Status server & mode penyimpanan (`file` / `memory`) |
| `GET` | `/api/bootstrap` | Mengambil seluruh data awal (pasien, jadwal, dosis) dalam 1 panggilan HTTP |
| `GET / POST` | `/api/patients` | Daftar pasien / tambah pasien baru |
| `GET / PATCH / DELETE` | `/api/patients/:id` | Detail, ubah, atau hapus pasien |
| `GET / POST` | `/api/schedules` | Daftar jadwal / buat jadwal obat (otomatis generate dosis kalender) |
| `PATCH / DELETE` | `/api/schedules/:id` | Ubah atau hapus jadwal obat |
| `GET / POST` | `/api/doses` | Filter dosis (`?date=`, `?from=`, `?to=`, `?patientId=`, `?status=`) / tambah dosis manual |
| `PATCH / DELETE` | `/api/doses/:id` | Tandai sudah minum, terlewat, tunda (snooze), atau hapus dosis |
| `GET` | `/api/reports` | Laporan JSON atau `?format=csv` untuk unduh file CSV |
| `POST` | `/api/reset` | Reset data ke contoh awal demo |

## Deploy

### 1. Vercel (Rekomendasi Tercepat)
```bash
npx vercel
```
Konfigurasi `vercel.json` sudah mengarah ke region Singapura (`sin1`) untuk latensi rendah di Indonesia.

### 2. Docker / VPS / Railway / Render
```bash
docker build -t obattepat .
docker run -p 3000:3000 -v $(pwd)/data:/app/data obattepat
```
Volume `/app/data` menyimpan file JSON secara persisten lintas restart container.

## Catatan Penyimpanan
- Pada Node.js / Docker / VPS, data otomatis tersimpan di `./data/obattepat-db.json` (dapat diubah via `DATA_FILE_PATH`).
- Pada runtime serverless *read-only* (seperti Vercel), API otomatis melakukan fallback aman ke penyimpanan memori sekaligus mencadangkan snapshot di `localStorage` browser.
- Untuk skala produksi multi-cabang/multi-pengguna, lapisan `src/lib/store.ts` mudah dihubungkan ke PostgreSQL (Prisma/Drizzle) atau Supabase tanpa mengubah komponen UI maupun kontrak API.
