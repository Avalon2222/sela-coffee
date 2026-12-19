import { site } from "../content/site.ts";

/** Jakarta has no daylight saving time, so WIB is always UTC+7. */
const WIB_OFFSET = 7 * 60;

export type JakartaTime = { day: number; minutes: number; dateKey: string };

/** Day of week (0 = Sunday) and minutes since midnight in Asia/Jakarta. */
export function jakartaNow(now: Date = new Date()): JakartaTime {
  const shifted = new Date(now.getTime() + WIB_OFFSET * 60_000);
  const y = shifted.getUTCFullYear();
  const mo = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return { day: shifted.getUTCDay(), minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(), dateKey: `${y}${mo}${d}` };
}

export type OpenStatus =
  | { open: true; closesAt: number; lastOrderAt: number; closingSoon: boolean }
  | { open: false; opensAt: number; opensDay: number; today: boolean };

export function openStatus(now: Date = new Date(), hours = site.hours): OpenStatus {
  const { day, minutes } = jakartaNow(now);
  const today = hours[day];
  if (minutes >= today.open && minutes < today.close) {
    const lastOrderAt = today.close - site.lastOrder;
    return { open: true, closesAt: today.close, lastOrderAt, closingSoon: today.close - minutes <= 60 };
  }
  if (minutes < today.open) return { open: false, opensAt: today.open, opensDay: day, today: true };
  const next = (day + 1) % 7;
  return { open: false, opensAt: hours[next].open, opensDay: next, today: false };
}

/**
 * Pickup times for a takeaway order: every 15 minutes, starting 15 minutes from now
 * (rounded up), until last order. When the café is closed, the slots start at the
 * next opening so people can pre-order.
 */
export function pickupSlots(now: Date = new Date(), hours = site.hours, max = 16): { minutes: number; nextDay: boolean }[] {
  const { day, minutes } = jakartaNow(now);
  const step = 15;
  const build = (from: number, until: number, nextDay: boolean) => {
    const out: { minutes: number; nextDay: boolean }[] = [];
    for (let t = Math.ceil(from / step) * step; t <= until && out.length < max; t += step) out.push({ minutes: t, nextDay });
    return out;
  };
  const today = hours[day];
  const lastToday = today.close - site.lastOrder;
  const earliest = Math.max(minutes + 15, today.open + 15);
  if (minutes < lastToday - 15) return build(earliest, lastToday, false);
  const next = hours[(day + 1) % 7];
  return build(next.open + 15, next.close - site.lastOrder, true);
}
