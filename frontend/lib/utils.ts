import clsx, { type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/* ──────────────────────────────────────────────────────────────── Numbers */

const eurFmt = new Intl.NumberFormat("hr-HR", { style: "currency", currency: "EUR" });
const numFmt = new Intl.NumberFormat("hr-HR");

export function formatEur(amount: number): string {
  return eurFmt.format(amount);
}

export function formatNumber(n: number): string {
  return numFmt.format(n);
}

export function formatPoints(p: number): string {
  return `${numFmt.format(p)} bod.`;
}

/** Loyalty conversion used across parking + courts: 100 bodova = 1 €. */
const POINTS_PER_EUR = 100;

export function eurToPoints(eur: number): number {
  return Math.round(eur * POINTS_PER_EUR);
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/* ────────────────────────────────────────────────────────────────── Dates */

/**
 * The API serialises naive UTC timestamps (`2026-08-27T09:15:00`, no offset).
 * `new Date()` would read those as *local* time, which silently shifts every
 * timestamp in the UI by the timezone offset. Append `Z` when no zone is given.
 */
export function parseApiDate(iso: string | Date): Date {
  if (iso instanceof Date) return iso;
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(iso);
  return new Date(hasZone ? iso : `${iso}Z`);
}

const dateTimeFmt = new Intl.DateTimeFormat("hr-HR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});
const timeFmt = new Intl.DateTimeFormat("hr-HR", { hour: "2-digit", minute: "2-digit" });

export function formatDateTime(iso: string | Date): string {
  return dateTimeFmt.format(parseApiDate(iso));
}

export function formatTime(iso: string | Date): string {
  return timeFmt.format(parseApiDate(iso));
}

/** "prije 5 min" / "za 2 h" / "upravo". */
export function relativeTime(iso: string | Date): string {
  const then = parseApiDate(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diff = Date.now() - then;
  const future = diff < 0;
  const abs = Math.abs(diff);

  const m = Math.floor(abs / 60_000);
  if (m < 1) return "upravo";

  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  const value = m < 60 ? `${m} min` : h < 24 ? `${h} h` : d < 30 ? `${d} d` : `${Math.floor(d / 30)} mj`;

  return future ? `za ${value}` : `prije ${value}`;
}

export function isFuture(iso: string | Date): boolean {
  return parseApiDate(iso).getTime() > Date.now();
}

export const DOW_SHORT = ["Pon", "Uto", "Sri", "Čet", "Pet", "Sub", "Ned"];
export function hourLabel(h: number): string {
  return `${String(h).padStart(2, "0")}:00`;
}

/* ───────────────────────────────────────────────────────────────── Domain */

export const SPORT_LABEL: Record<string, string> = {
  tenis: "Tenis",
  košarka: "Košarka",
  nogomet: "Mali nogomet",
  odbojka: "Odbojka",
  padel: "Padel",
};

export const SEVERITY_LABEL: Record<string, string> = {
  low: "Nizak",
  medium: "Srednji",
  high: "Visok",
  critical: "Kritično",
};

export const STATUS_LABEL: Record<string, string> = {
  open: "Otvoreno",
  in_progress: "U radu",
  resolved: "Riješeno",
};

export const CATEGORY_LABEL: Record<string, string> = {
  smeće: "Smeće",
  rasvjeta: "Rasvjeta",
  vandalizam: "Vandalizam",
  infrastruktura: "Infrastruktura",
  zelenilo: "Zelenilo",
  voda: "Voda",
  parking: "Parking",
  buka: "Buka",
  životinje: "Životinje",
  ostalo: "Ostalo",
};

export const RESERVATION_STATUS_LABEL: Record<string, string> = {
  confirmed: "Potvrđeno",
  completed: "Odrađeno",
  cancelled: "Otkazano",
};

