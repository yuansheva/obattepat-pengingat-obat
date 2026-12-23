import { NextResponse } from "next/server";
import { enrichDoses, getStorageMode, resetDB } from "@/lib/store";

export async function POST() {
  const db = resetDB();
  return NextResponse.json({
    patients: db.patients,
    schedules: db.schedules,
    doses: enrichDoses(db.doses, db.patients),
    updatedAt: db.updatedAt,
    storageMode: getStorageMode(),
  });
}
