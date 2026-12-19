import { DAYS, dayLabel } from "./types";

export function todayStr(): string {
  const d = new Date();
  return toISODate(d);
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function dayName(d: Date): string {
  const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return names[d.getDay()];
}

export function dayNameFr(d: Date): string {
  return dayLabel(dayName(d));
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function startOfWeek(d: Date): Date {
  // Monday
  const r = new Date(d);
  const dow = r.getDay(); // 0 Sun
  const diff = dow === 0 ? -6 : 1 - dow;
  r.setDate(r.getDate() + diff);
  r.setHours(0, 0, 0, 0);
  return r;
}

export function nextOccurrence(day: string, from: Date = new Date()): Date {
  const idx = DAYS.indexOf(day);
  if (idx === -1) return from;
  // DAYS: Mon=0..Sun=6; JS getDay: Sun=0..Sat=6
  const jsDay = idx === 6 ? 0 : idx + 1;
  const r = new Date(from);
  r.setHours(0, 0, 0, 0);
  const diff = (jsDay - r.getDay() + 7) % 7;
  if (diff === 0) {
    // today; if time already passed? caller may adjust; keep today
    return r;
  }
  r.setDate(r.getDate() + diff);
  return r;
}

export function formatTime(t: string): string {
  // HH:mm -> 12h
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, "0")} ${ampm}`;
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function weekDates(base: Date): { day: string; date: string }[] {
  const start = startOfWeek(base);
  return DAYS.map((day, i) => {
    const d = addDays(start, i);
    return { day, date: toISODate(d) };
  });
}

export function isSameDate(a: string, b: string): boolean {
  return a === b;
}
