import type { EnrichedDose } from "./types";
import { formatDateID } from "./date-utils";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Plays a gentle, clear 3-tone clinical reminder chime using Web Audio API.
 * Works offline without external MP3 assets.
 */
export function playAlarmChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [
    { freq: 587.33, start: 0, dur: 0.24 }, // D5
    { freq: 880.0, start: 0.2, dur: 0.28 }, // A5
    { freq: 1174.66, start: 0.42, dur: 0.45 }, // D6
    { freq: 880.0, start: 0.95, dur: 0.24 }, // A5
    { freq: 1174.66, start: 1.15, dur: 0.55 }, // D6
  ];

  notes.forEach((n) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(n.freq, now + n.start);

    gain.gain.setValueAtTime(0.0001, now + n.start);
    gain.gain.exponentialRampToValueAtTime(0.18, now + n.start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + n.start);
    osc.stop(now + n.start + n.dur + 0.05);
  });
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

export function showBrowserNotification(title: string, body: string): void {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    new Notification(title, {
      body,
      tag: `obattepat-${title}`,
      requireInteraction: true,
    });
  } catch {
    // Ignore if blocked by OS/browser policy
  }
}

export function normalizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  return digits;
}

export function buildWhatsAppReminderMessage(dose: EnrichedDose): string {
  const statusMap = {
    taken: "SUDAH DIMINUM",
    pending: "BELUM DIMINUM",
    missed: "TERLEWAT",
  };
  return [
    `*Pengingat Minum Obat - ObatTepat*`,
    ``,
    `Halo Bapak/Ibu / Pendamping dari *${dose.patientName}* (${dose.patientMRN}),`,
    `Mohon konfirmasi jadwal obat berikut:`,
    `• Obat: *${dose.medicationName} ${dose.dosage}* (${dose.form})`,
    `• Tanggal: ${formatDateID(dose.date, true)}`,
    `• Jam: *${dose.time} WIB*`,
    `• Aturan Pakai: ${dose.instruction}`,
    `• Status Saat Ini: *${statusMap[dose.status]}*`,
    ``,
    `Terima kasih. Semoga lekas sehat.`,
  ].join("\n");
}

export function openWhatsAppReminder(dose: EnrichedDose): void {
  const phone = normalizePhoneForWhatsApp(dose.patientPhone);
  const text = encodeURIComponent(buildWhatsAppReminderMessage(dose));
  const url = phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
  window.open(url, "_blank", "noopener,noreferrer");
}
