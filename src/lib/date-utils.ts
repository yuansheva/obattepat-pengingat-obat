const DAYS_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const DAYS_FULL_ID = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];
const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const MONTHS_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function toISODate(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function toHHMM(date: Date = new Date()): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function combineDateAndTime(isoDate: string, time: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
}

export function addDays(isoDate: string, days: number): string {
  const dt = parseISODate(isoDate);
  dt.setDate(dt.getDate() + days);
  return toISODate(dt);
}

export function enumerateDates(startDate: string, endDate: string, maxDays = 90): string[] {
  const result: string[] = [];
  if (!startDate || !endDate || startDate > endDate) return result;
  let current = startDate;
  let count = 0;
  while (current <= endDate && count < maxDays) {
    result.push(current);
    current = addDays(current, 1);
    count += 1;
  }
  return result;
}

export function formatDateID(isoDate: string, includeDay = false): string {
  const dt = parseISODate(isoDate);
  const base = `${dt.getDate()} ${MONTHS_ID[dt.getMonth()]} ${dt.getFullYear()}`;
  return includeDay ? `${DAYS_FULL_ID[dt.getDay()]}, ${base}` : base;
}

export function formatDateShortID(isoDate: string): string {
  const dt = parseISODate(isoDate);
  return `${dt.getDate()} ${MONTHS_SHORT_ID[dt.getMonth()]}`;
}

export function formatMonthYearID(year: number, monthIndex: number): string {
  return `${MONTHS_ID[monthIndex]} ${year}`;
}

export function formatTimeFromISO(isoTimestamp: string | null): string {
  if (!isoTimestamp) return "-";
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return "-";
  return `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
}

export function formatDateTimeFromISO(isoTimestamp: string | null): string {
  if (!isoTimestamp) return "-";
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return "-";
  return `${dt.getDate()} ${MONTHS_SHORT_ID[dt.getMonth()]} ${dt.getFullYear()}, ${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
}

export function getWeekdayLabels(): string[] {
  return ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
}

export function getDayShort(isoDate: string): string {
  return DAYS_ID[parseISODate(isoDate).getDay()];
}

export interface CalendarCell {
  iso: string;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
}

export function getMonthGrid(year: number, monthIndex: number, todayISO: string): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1, 12, 0, 0);
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const startDate = new Date(year, monthIndex, 1 - startOffset, 12, 0, 0);
  const cells: CalendarCell[] = [];

  for (let i = 0; i < 42; i += 1) {
    const dt = new Date(startDate);
    dt.setDate(startDate.getDate() + i);
    const iso = toISODate(dt);
    cells.push({
      iso,
      day: dt.getDate(),
      inCurrentMonth: dt.getMonth() === monthIndex,
      isToday: iso === todayISO,
    });
  }
  return cells;
}

export function formatCountdown(targetDate: Date, now: Date): string {
  const diffMs = targetDate.getTime() - now.getTime();
  const absSec = Math.floor(Math.abs(diffMs) / 1000);
  const hrs = Math.floor(absSec / 3600);
  const mins = Math.floor((absSec % 3600) / 60);
  const secs = absSec % 60;

  if (diffMs <= 0) {
    if (hrs > 0) return `Lewat ${hrs}j ${mins}m`;
    if (mins > 0) return `Lewat ${mins}m`;
    return "Sekarang";
  }
  if (hrs > 0) return `${hrs} jam ${mins} mnt`;
  if (mins > 0) return `${mins} mnt ${pad2(secs)} dtk`;
  return `${secs} detik`;
}
