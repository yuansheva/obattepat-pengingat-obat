import { NextRequest, NextResponse } from "next/server";
import { buildReport, reportToCSV } from "@/lib/store";
import { addDays, toISODate } from "@/lib/date-utils";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const today = toISODate();
  const from = sp.get("from") || addDays(today, -6);
  const to = sp.get("to") || today;
  const patientId = sp.get("patientId") || null;
  const format = sp.get("format") || "json";

  const report = buildReport(from, to, patientId === "all" ? null : patientId);

  if (format === "csv") {
    const csv = reportToCSV(report);
    const filename = `laporan-obat-${from}-sd-${to}.csv`;
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  return NextResponse.json({ data: report });
}
