import { NextResponse } from "next/server";
import { deletePatient, getPatient, updatePatient } from "@/lib/store";
import { updatePatientSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const patient = getPatient(id);
  if (!patient) {
    return NextResponse.json({ error: "Pasien tidak ditemukan" }, { status: 404 });
  }
  return NextResponse.json({ data: patient });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = updatePatientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validasi gagal", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const updated = updatePatient(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Pasien tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: "Body JSON tidak valid" }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const deleted = deletePatient(id);
  if (!deleted) {
    return NextResponse.json({ error: "Pasien tidak ditemukan" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
