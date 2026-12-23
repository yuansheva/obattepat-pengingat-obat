import { NextResponse } from "next/server";
import { deleteDose, updateDose } from "@/lib/store";
import { updateDoseSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = updateDoseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validasi gagal", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const updated = updateDose(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Catatan dosis tidak ditemukan" }, { status: 404 });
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
  const deleted = deleteDose(id);
  if (!deleted) {
    return NextResponse.json({ error: "Catatan dosis tidak ditemukan" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
