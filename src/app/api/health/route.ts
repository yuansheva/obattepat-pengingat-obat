import { NextResponse } from "next/server";
import { getDB, getStorageMode } from "@/lib/store";

export async function GET() {
  const db = getDB();
  return NextResponse.json({
    status: "ok",
    service: "ObatTepat API",
    storageMode: getStorageMode(),
    counts: {
      patients: db.patients.length,
      schedules: db.schedules.length,
      doses: db.doses.length,
    },
    timestamp: new Date().toISOString(),
  });
}
