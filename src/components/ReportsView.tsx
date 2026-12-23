"use client";

import { useMemo, useState } from "react";
import {
  Download,
  Printer,
  Copy,
  Check,
  FileBarChart2,
  CheckCircle2,
  AlertTriangle,
  Clock3,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import type { EnrichedDose, Patient } from "@/lib/types";
import {
  addDays,
  enumerateDates,
  formatDateID,
  formatDateShortID,
  formatDateTimeFromISO,
  formatTimeFromISO,
  toISODate,
} from "@/lib/date-utils";
import { StatusBadge } from "./StatusBadge";

interface ReportsViewProps {
  doses: EnrichedDose[];
  patients: Patient[];
  onNotify: (message: string, tone?: "success" | "error" | "info") => void;
}

export function ReportsView({ doses, patients, onNotify }: ReportsViewProps) {
  const todayISO = toISODate();
  const [fromDate, setFromDate] = useState(addDays(todayISO, -6));
  const [toDate, setToDate] = useState(todayISO);
  const [patientFilter, setPatientFilter] = useState("all");
  const [copied, setCopied] = useState(false);

  const report = useMemo(() => {
    const records = doses
      .filter((d) => {
        if (d.date < fromDate || d.date > toDate) return false;
        if (patientFilter !== "all" && d.patientId !== patientFilter) return false;
        return true;
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));

    const total = records.length;
    const taken = records.filter((r) => r.status === "taken").length;
    const missed = records.filter((r) => r.status === "missed").length;
    const pending = records.filter((r) => r.status === "pending").length;
    const base = taken + missed;
    const adherenceRate = base > 0 ? Math.round((taken / base) * 100) : total > 0 ? 0 : 100;

    const dates = enumerateDates(fromDate, toDate, 62);
    const daily = dates.map((iso) => {
      const items = records.filter((r) => r.date === iso);
      return {
        date: iso,
        label: formatDateShortID(iso),
        sudah: items.filter((r) => r.status === "taken").length,
        belum: items.filter((r) => r.status === "pending").length,
        terlewat: items.filter((r) => r.status === "missed").length,
      };
    });

    const targetPatients =
      patientFilter === "all"
        ? patients
        : patients.filter((p) => p.id === patientFilter);

    const byPatient = targetPatients.map((p) => {
      const items = records.filter((r) => r.patientId === p.id);
      const pt = items.filter((r) => r.status === "taken").length;
      const pm = items.filter((r) => r.status === "missed").length;
      const pp = items.filter((r) => r.status === "pending").length;
      const pb = pt + pm;
      const lastTaken =
        items
          .filter((r) => r.status === "taken" && r.takenAt)
          .sort((a, b) => (b.takenAt || "").localeCompare(a.takenAt || ""))[0]
          ?.takenAt ?? null;
      return {
        patient: p,
        total: items.length,
        taken: pt,
        pending: pp,
        missed: pm,
        adherenceRate: pb > 0 ? Math.round((pt / pb) * 100) : 0,
        lastTaken,
      };
    });

    return { records, total, taken, missed, pending, adherenceRate, daily, byPatient };
  }, [doses, patients, fromDate, toDate, patientFilter]);

  function applyPreset(daysBack: number) {
    setFromDate(addDays(todayISO, -daysBack));
    setToDate(todayISO);
  }

  function exportCSV() {
    // Use HTTP API CSV route when possible, with direct client fallback so filtered data always exports accurately
    const statusLabel: Record<string, string> = {
      taken: "Sudah Minum",
      pending: "Belum Minum",
      missed: "Terlewat",
    };
    const escape = (val: string | number | null | undefined) => {
      const str = String(val ?? "");
      return /[",\n;]/.test(str) ? `"${str.replaceAll('"', '""')}"` : str;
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
      "Waktu Minum Sebenarnya",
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
      r.takenAt ? formatDateTimeFromISO(r.takenAt) : "-",
      r.notes,
    ]);
    const csv =
      "\uFEFF" + [headers, ...rows].map((row) => row.map(escape).join(",")).join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-obat-${fromDate}-sd-${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("File CSV laporan berhasil diunduh", "success");
  }

  async function copyWhatsAppSummary() {
    const scopeName =
      patientFilter === "all"
        ? "Semua Pasien"
        : patients.find((p) => p.id === patientFilter)?.name || "Pasien";
    const lines = [
      `*LAPORAN KEPATUHAN MINUM OBAT - ObatTepat*`,
      `Periode: ${formatDateID(fromDate)} s/d ${formatDateID(toDate)}`,
      `Pasien: ${scopeName}`,
      ``,
      `• Tingkat Kepatuhan: *${report.adherenceRate}%*`,
      `• Total Dosis: ${report.total}`,
      `• Sudah Minum: ${report.taken}`,
      `• Belum Minum: ${report.pending}`,
      `• Terlewat: ${report.missed}`,
      ``,
      `*Ringkasan Per Pasien:*`,
      ...report.byPatient.map(
        (r) =>
          `- ${r.patient.name}: ${r.adherenceRate}% (${r.taken} sudah, ${r.missed} terlewat)`
      ),
    ].join("\n");

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      onNotify("Ringkasan laporan disalin ke clipboard", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify("Gagal menyalin teks ke clipboard", "error");
    }
  }

  return (
    <div className="space-y-5 print-container">
      {/* Formal Print Header (visible only when printing / saving PDF) */}
      <div className="print-only border-b-2 border-[#12211b] pb-4 mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-[#12211b]">
              ObatTepat — Laporan Kepatuhan Minum Obat Pasien
            </h1>
            <p className="text-xs text-[#52645d] mt-1">
              Periode Laporan: {formatDateID(fromDate)} s/d {formatDateID(toDate)}
            </p>
          </div>
          <p className="text-xs text-[#52645d] text-right">
            Dicetak: {new Date().toLocaleString("id-ID")}
          </p>
        </div>
      </div>

      {/* Screen Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#0f766e]">
            Analitik &amp; Dokumentasi Medis
          </p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#12211b] mt-1">
            Laporan Kepatuhan Pasien
          </h1>
          <p className="text-sm text-[#52645d] mt-1">
            Rekapitulasi jadwal, jam konfirmasi minum obat, persentase kepatuhan, serta ekspor CSV/PDF.
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={copyWhatsAppSummary}
            className="h-10 px-3.5 rounded-xl bg-white border border-[#dfe6e3] hover:bg-[#edf2f0] text-xs font-semibold text-[#12211b] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <Check className="w-4 h-4 text-[#059669] shrink-0" />
            ) : (
              <Copy className="w-4 h-4 text-[#0f766e] shrink-0" />
            )}
            {copied ? "Tersalin" : "Salin Ringkasan"}
          </button>
          <button
            type="button"
            onClick={exportCSV}
            className="h-10 px-3.5 rounded-xl bg-white border border-[#dfe6e3] hover:bg-[#edf2f0] text-xs font-semibold text-[#12211b] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#0f766e] shrink-0" />
            Unduh CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-10 px-4 rounded-xl bg-[#0f766e] hover:bg-[#0d625c] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0" />
            Cetak / PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-[#dfe6e3] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: "7 Hari", days: 6 },
            { label: "14 Hari", days: 13 },
            { label: "30 Hari", days: 29 },
          ].map((preset) => {
            const active =
              fromDate === addDays(todayISO, -preset.days) && toDate === todayISO;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset.days)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#e6f6f4] text-[#0f766e] ring-1 ring-inset ring-[#99f6e4]"
                    : "bg-[#f4f7f6] hover:bg-[#e6f6f4] hover:text-[#0f766e] text-[#12211b]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="Dari tanggal"
            className="h-9 px-3 rounded-xl border border-[#dfe6e3] text-xs font-mono"
          />
          <span className="text-xs text-[#758780]">s/d</span>
          <input
            type="date"
            value={toDate}
            min={fromDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="Sampai tanggal"
            className="h-9 px-3 rounded-xl border border-[#dfe6e3] text-xs font-mono"
          />
          <select
            value={patientFilter}
            onChange={(e) => setPatientFilter(e.target.value)}
            aria-label="Filter pasien laporan"
            className="h-9 px-3 rounded-xl border border-[#dfe6e3] text-xs font-semibold bg-white"
          >
            <option value="all">Semua Pasien</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-[#dfe6e3] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#52645d]">
            <FileBarChart2 className="w-4 h-4 text-[#0f766e]" />
            Tingkat Kepatuhan
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-[#0f766e] mt-2">
            {report.adherenceRate}%
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#dfe6e3] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#52645d]">
            <CheckCircle2 className="w-4 h-4 text-[#059669]" />
            Sudah Minum
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-[#065f46] mt-2">
            {report.taken}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#dfe6e3] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#52645d]">
            <Clock3 className="w-4 h-4 text-[#d97706]" />
            Belum Minum
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-[#92400e] mt-2">
            {report.pending}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#dfe6e3] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#52645d]">
            <AlertTriangle className="w-4 h-4 text-[#e11d48]" />
            Terlewat
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-mono text-[#9f1239] mt-2">
            {report.missed}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 no-print">
        <div className="xl:col-span-7 bg-white rounded-2xl border border-[#dfe6e3] p-5">
          <h2 className="text-sm font-bold text-[#12211b]">
            Statistik Minum Obat Harian
          </h2>
          <p className="text-xs text-[#52645d] mb-4">
            Distribusi dosis sudah minum, belum, dan terlewat per tanggal
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.daily} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#edf2f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#52645d" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#758780" }}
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
                <Bar dataKey="sudah" name="Sudah Minum" stackId="s" fill="#059669" />
                <Bar dataKey="belum" name="Belum Minum" stackId="s" fill="#f59e0b" />
                <Bar dataKey="terlewat" name="Terlewat" stackId="s" fill="#e11d48" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white rounded-2xl border border-[#dfe6e3] p-5">
          <h2 className="text-sm font-bold text-[#12211b]">
            Kepatuhan per Pasien (%)
          </h2>
          <p className="text-xs text-[#52645d] mb-4">
            Persentase dosis yang diminum tepat sesuai jadwal
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={report.byPatient.map((r) => ({
                  name: r.patient.name.split(" ")[0],
                  fullName: r.patient.name,
                  rate: r.adherenceRate,
                }))}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#edf2f0" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: "#758780" }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#12211b", fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip
                  formatter={(value) => [`${value}%`, "Kepatuhan"]}
                  contentStyle={{
                    backgroundColor: "#12211b",
                    border: "none",
                    borderRadius: "10px",
                    color: "#ffffff",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="rate" radius={[0, 6, 6, 0]} barSize={20}>
                  {report.byPatient.map((row) => (
                    <Cell
                      key={row.patient.id}
                      fill={
                        row.adherenceRate >= 85
                          ? "#059669"
                          : row.adherenceRate >= 65
                          ? "#d97706"
                          : "#e11d48"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Summary per Patient Table */}
      <section className="bg-white rounded-2xl border border-[#dfe6e3] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e8eeeb]">
          <h2 className="text-base font-bold text-[#12211b]">
            Ringkasan Kepatuhan per Pasien
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f7f6] border-b border-[#e8eeeb] text-[11px] font-bold uppercase tracking-wider text-[#52645d]">
                <th className="py-3 px-4">Pasien</th>
                <th className="py-3 px-4">Kondisi</th>
                <th className="py-3 px-4 text-center">Total</th>
                <th className="py-3 px-4 text-center">Sudah</th>
                <th className="py-3 px-4 text-center">Belum</th>
                <th className="py-3 px-4 text-center">Terlewat</th>
                <th className="py-3 px-4">Kepatuhan</th>
                <th className="py-3 px-4">Terakhir Minum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f0] text-sm">
              {report.byPatient.map((row) => (
                <tr key={row.patient.id} className="hover:bg-[#f9fbfa]">
                  <td className="py-3 px-4">
                    <p className="font-bold text-[#12211b]">{row.patient.name}</p>
                    <p className="text-[11px] font-mono text-[#758780]">
                      {row.patient.medicalRecordNo}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#52645d]">
                    {row.patient.condition}
                  </td>
                  <td className="py-3 px-4 text-center font-mono font-semibold">
                    {row.total}
                  </td>
                  <td className="py-3 px-4 text-center font-mono font-bold text-[#065f46]">
                    {row.taken}
                  </td>
                  <td className="py-3 px-4 text-center font-mono font-bold text-[#92400e]">
                    {row.pending}
                  </td>
                  <td className="py-3 px-4 text-center font-mono font-bold text-[#9f1239]">
                    {row.missed}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 min-w-[110px]">
                      <div className="flex-1 h-2 rounded-full bg-[#edf2f0] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            row.adherenceRate >= 85
                              ? "bg-[#059669]"
                              : row.adherenceRate >= 65
                              ? "bg-[#d97706]"
                              : "bg-[#e11d48]"
                          }`}
                          style={{ width: `${row.adherenceRate}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono font-bold w-10 text-right">
                        {row.adherenceRate}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs font-mono text-[#52645d]">
                    {formatDateTimeFromISO(row.lastTaken)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Detailed Log Table */}
      <section className="bg-white rounded-2xl border border-[#dfe6e3] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e8eeeb] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#12211b]">
              Riwayat Detail Jadwal &amp; Konfirmasi Obat
            </h2>
            <p className="text-xs text-[#52645d]">
              Menampilkan {report.records.length} catatan pada periode terpilih
            </p>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[520px] print:max-h-none">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-[#f4f7f6] z-10">
              <tr className="border-b border-[#e8eeeb] text-[11px] font-bold uppercase tracking-wider text-[#52645d]">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Jam</th>
                <th className="py-3 px-4">Pasien</th>
                <th className="py-3 px-4">Obat &amp; Dosis</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Jam Minum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f0] text-xs sm:text-sm">
              {report.records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#52645d]">
                    Tidak ada catatan pada rentang tanggal ini.
                  </td>
                </tr>
              ) : (
                report.records.map((r) => (
                  <tr key={r.id} className="hover:bg-[#f9fbfa]">
                    <td className="py-2.5 px-4 font-mono text-xs whitespace-nowrap">
                      {formatDateID(r.date)}
                    </td>
                    <td className="py-2.5 px-4 font-mono font-bold text-xs">
                      {r.time}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-[#12211b]">
                      {r.patientName}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#52645d]">
                      <span className="font-semibold text-[#0f766e]">
                        {r.medicationName}
                      </span>{" "}
                      {r.dosage} · {r.instruction}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusBadge status={r.status} compact />
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-[#52645d]">
                      {r.takenAt ? `${formatTimeFromISO(r.takenAt)} WIB` : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Print Signature Block */}
      <div className="print-only pt-10 grid grid-cols-2 gap-12 text-xs text-[#12211b]">
        <div className="text-center">
          <p>Mengetahui, Dokter / Penanggung Jawab</p>
          <div className="h-16" />
          <p className="border-t border-[#12211b] pt-1 mx-8">( _________________________ )</p>
        </div>
        <div className="text-center">
          <p>Petugas / Perawat Pemantau</p>
          <div className="h-16" />
          <p className="border-t border-[#12211b] pt-1 mx-8">( _________________________ )</p>
        </div>
      </div>
    </div>
  );
}
