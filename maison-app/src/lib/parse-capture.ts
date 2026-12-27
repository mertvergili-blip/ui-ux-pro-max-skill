import { addDays, dateKey, fromKey } from "./dates";

const WEEKDAYS = ["pazar", "pazartesi", "salı", "çarşamba", "perşembe", "cuma", "cumartesi"];
const MONTHS = [
  "ocak", "şubat", "mart", "nisan", "mayıs", "haziran",
  "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık",
];

export interface ParsedCapture {
  text: string;
  date?: string;
  time?: string;
}

// \b is ASCII-only in JS, so "salı" or "çarşamba" need explicit edges.
const word = (source: string) => new RegExp(`(^|\\s)(?:${source})(?=$|[\\s,.!?])`, "i");

// Reads "yarın 14:30 dişçi" as { text: "dişçi", date, time }. Only phrases
// that are unambiguously a date are lifted out of the text.
export function parseCapture(input: string, today = dateKey()): ParsedCapture {
  let text = input;
  let date: string | undefined;
  let time: string | undefined;

  const take = (re: RegExp, accept: (m: RegExpMatchArray) => boolean) => {
    const m = text.match(re);
    if (m && accept(m)) text = text.replace(re, " ");
  };

  const setTime = (m: RegExpMatchArray) => {
    time = `${m[2].padStart(2, "0")}:${m[3]}`;
    return true;
  };
  take(/(^|\s)(?:saat\s+)?([01]?\d|2[0-3]):([0-5]\d)(?=$|[\s,.!?])/i, setTime);
  if (!time) take(/(^|\s)saat\s+([01]?\d|2[0-3])\.([0-5]\d)(?=$|[\s,!?])/i, setTime);
  if (!time) {
    take(/(^|\s)saat\s+([01]?\d|2[0-3])(?=$|[\s,.!?])/i, (m) => {
      time = `${m[2].padStart(2, "0")}:00`;
      return true;
    });
  }

  take(new RegExp(`(^|\\s)(\\d{1,2})\\s+(${MONTHS.join("|")})(?=$|[\\s,.!?])`, "i"), (m) => {
    const month = MONTHS.indexOf(m[3].toLocaleLowerCase("tr"));
    const now = fromKey(today);
    const candidate = new Date(now.getFullYear(), month, Number(m[2]));
    if (month < 0 || candidate.getMonth() !== month) return false;
    if (dateKey(candidate) < today) candidate.setFullYear(candidate.getFullYear() + 1);
    date = dateKey(candidate);
    return true;
  });

  const relative: [string, number][] = [
    ["öbür gün|ertesi gün", 2],
    ["yarın", 1],
    ["bugün", 0],
    ["haftaya", 7],
  ];
  for (const [source, offset] of relative) {
    if (date) break;
    take(word(source), () => {
      date = addDays(today, offset);
      return true;
    });
  }

  if (!date) {
    take(word(`(${WEEKDAYS.slice().sort((a, b) => b.length - a.length).join("|")})(?: günü)?`), (m) => {
      const target = WEEKDAYS.indexOf(m[2].toLocaleLowerCase("tr"));
      if (target < 0) return false;
      const diff = (target - fromKey(today).getDay() + 7) % 7 || 7;
      date = addDays(today, diff);
      return true;
    });
  }

  // "18.00" is also how prices are written, so it needs a day beside it.
  if (date && !time) take(/(^|\s)([01]?\d|2[0-3])\.([0-5]\d)(?=$|[\s,!?])/, setTime);
  if (time && !date) date = today;
  const cleaned = text.replace(/\s+/g, " ").trim().replace(/^[,.]\s*/, "");
  const kept = cleaned || input.trim();
  return { text: kept.charAt(0).toLocaleUpperCase("tr") + kept.slice(1), date, time };
}
