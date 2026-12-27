// Every date in the app is a local-calendar "YYYY-MM-DD" key. Never derive
// one from toISOString(): that is UTC, so in Turkey "today" would stay on
// yesterday until 03:00.
export function dateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, n: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((fromKey(to).getTime() - fromKey(from).getTime()) / 86400000);
}

export function weekOf(key: string): string[] {
  const lead = (fromKey(key).getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => addDays(key, i - lead));
}

export function format(key: string, options: Intl.DateTimeFormatOptions): string {
  return fromKey(key).toLocaleDateString("tr-TR", options);
}

export function relativeDay(key: string): string {
  const diff = daysBetween(dateKey(), key);
  if (diff === 0) return "Bugün";
  if (diff === 1) return "Yarın";
  if (diff === -1) return "Dün";
  if (diff > 1 && diff < 7) return format(key, { weekday: "long" });
  return format(key, { day: "numeric", month: "short" });
}

export function daysLeft(key: string): string {
  const diff = daysBetween(dateKey(), key);
  if (diff === 0) return "bugün";
  if (diff < 0) return `${-diff} gün geçti`;
  return `${diff} gün kaldı`;
}
