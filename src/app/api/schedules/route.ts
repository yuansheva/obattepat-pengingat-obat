import { NextRequest, NextResponse } from "next/server";
import { createSchedule, listSchedules } from "@/lib/store";
import { createScheduleSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const patientId = request.nextUrl.searchParams.get("patientId");
  return NextResponse.json({ data: listSchedules(patientId) });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createScheduleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validasi gagal", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const created = createSchedule(parsed.data);
    if (!created) {
      return NextResponse.json({ error: "Pasien tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json(
      {
        data: created.schedule,
        generatedCount: created.generatedDoses.length,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Body JSON tidak valid" }, { status: 400 });
  }
}
