import { CheckCircle2, Clock3, AlertTriangle, BellOff } from "lucide-react";
import type { DoseStatus } from "@/lib/types";

interface StatusBadgeProps {
  status: DoseStatus;
  snoozedUntil?: string | null;
  nowMs?: number;
  compact?: boolean;
}

export function StatusBadge({
  status,
  snoozedUntil,
  nowMs,
  compact = false,
}: StatusBadgeProps) {
  const isSnoozed =
    status === "pending" &&
    Boolean(snoozedUntil) &&
    (nowMs === undefined || new Date(snoozedUntil!).getTime() > nowMs);

  if (status === "taken") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap shrink-0 bg-[#ecfdf5] text-[#065f46] ring-1 ring-inset ring-[#a7f3d0]/80 ${
          compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        }`}
      >
        <CheckCircle2 className={compact ? "w-3 h-3 shrink-0" : "w-3.5 h-3.5 shrink-0"} />
        Sudah Minum
      </span>
    );
  }

  if (status === "missed") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap shrink-0 bg-[#fff1f2] text-[#9f1239] ring-1 ring-inset ring-[#fecdd3] ${
          compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        }`}
      >
        <AlertTriangle className={compact ? "w-3 h-3 shrink-0" : "w-3.5 h-3.5 shrink-0"} />
        Terlewat
      </span>
    );
  }

  if (isSnoozed) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap shrink-0 bg-[#f0f9ff] text-[#075985] ring-1 ring-inset ring-[#bae6fd] ${
          compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
        }`}
      >
        <BellOff className={compact ? "w-3 h-3 shrink-0" : "w-3.5 h-3.5 shrink-0"} />
        Ditunda
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap shrink-0 bg-[#fffbeb] text-[#92400e] ring-1 ring-inset ring-[#fde68a] ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      }`}
    >
      <Clock3 className={compact ? "w-3 h-3 shrink-0" : "w-3.5 h-3.5 shrink-0"} />
      Belum Minum
    </span>
  );
}
