import { NextRequest, NextResponse } from "next/server";
import { createManualDose, listDoses } from "@/lib/store";
import { createDoseSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const data = listDoses({
    date: sp.get("date"),
    from: sp.get("from"),
    to: sp.get("to"),
    patientId: sp.get("patientId"),
    status: sp.get("status"),
  });
  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createDoseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validasi gagal", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const created = createManualDose(parsed.data);
    if (!created) {
      return NextResponse.json({ error: "Pasien tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ data: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Body JSON tidak valid" }, { status: 400 });
  }
}
