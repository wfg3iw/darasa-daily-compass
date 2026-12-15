import { addDays, parseISO } from "./plan";

const dayFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { weekday: "long" });
const dateFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { day: "numeric", month: "long" });

export function dayLabel(iso: string, today: string): string {
  if (iso === today) return "اليوم";
  if (iso === addDays(today, 1)) return "بكرة";
  return dayFmt.format(parseISO(iso));
}

export function dateLabel(iso: string): string {
  return dateFmt.format(parseISO(iso));
}

export function daysWord(n: number): string {
  if (n <= 0) return "اليوم";
  if (n === 1) return "يوم واحد";
  if (n === 2) return "يومين";
  if (n <= 10) return `${n} أيام`;
  return `${n} يوم`;
}

export function clock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
