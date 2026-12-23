import { NextResponse } from "next/server";
import {
  enrichDoses,
  getDB,
  getStorageMode,
  restoreDBSnapshot,
} from "@/lib/store";
import type { AppDatabase } from "@/lib/types";

export async function GET() {
  const db = getDB();
  return NextResponse.json({
    patients: db.patients,
    schedules: db.schedules,
    doses: enrichDoses(db.doses, db.patients),
    updatedAt: db.updatedAt,
    storageMode: getStorageMode(),
    serverTime: new Date().toISOString(),
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AppDatabase;
    if (!body || !Array.isArray(body.patients) || !Array.isArray(body.doses)) {
      return NextResponse.json(
        { error: "Snapshot database tidak valid" },
        { status: 400 }
      );
    }
    const db = restoreDBSnapshot(body);
    return NextResponse.json({
      patients: db.patients,
      schedules: db.schedules,
      doses: enrichDoses(db.doses, db.patients),
      updatedAt: db.updatedAt,
      storageMode: getStorageMode(),
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses snapshot JSON" },
      { status: 400 }
    );
  }
}
