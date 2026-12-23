import { NextResponse } from "next/server";
import { createPatient, listPatients } from "@/lib/store";
import { createPatientSchema } from "@/lib/validation";

export async function GET() {
  return NextResponse.json({ data: listPatients() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createPatientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validasi gagal", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const patient = createPatient(parsed.data);
    return NextResponse.json({ data: patient }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Body JSON tidak valid" }, { status: 400 });
  }
}
