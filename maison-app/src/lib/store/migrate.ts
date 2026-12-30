import type { MaisonStore } from "./index";
import { selectCurrentStreak, selectLongestStreak } from "../streak";

// Version 0 shipped with placeholder content (and a made-up 12-day streak)
// saved as if it were real. Drop each placeholder only while it is still
// exactly as shipped; anything edited or built on stays.
const SAMPLE_TASKS: Record<string, string> = {
  t1: "Brief · Croquis taslaklarını tamamla",
  t2: "Ritual · Sabah moodboard incelemesi",
  t3: "Creative Challenge · 3 yeni referans topla",
};
const SAMPLE_EVENTS: Record<string, string> = {
  ce1: "Brief · Croquis taslakları",
  ce2: "Ritual · Sabah incelemesi",
  ce3: "Deadline · Koleksiyon III",
  ce4: "Creative Challenge",
  ce5: "Fitting · Prova günü",
};
const SAMPLE_PROJECTS: Record<string, string> = {
  "terre-or": "Koleksiyon III — Terre & Or",
  "verre-bleu": "Koleksiyon II — Verre Bleu",
  "rose-poudre": "Koleksiyon I — Rosé Poudré",
};

export function migrate(persisted: unknown, version: number): MaisonStore {
  const s = persisted as MaisonStore;
  if (version >= 1) return s;

  const used = new Set([
    ...(s.projectNotes ?? []).map((n) => n.collectionId),
    ...(s.iterationLogs ?? []).map((l) => l.collectionId),
    ...(s.materials ?? []).flatMap((m) => m.linkedCollectionIds ?? []),
  ]);
  const entries = s.journalEntries ?? [];

  return {
    ...s,
    tasks: (s.tasks ?? []).filter((t) => SAMPLE_TASKS[t.id] !== t.text || t.subtasks?.length),
    calendarEvents: (s.calendarEvents ?? []).filter((e) => SAMPLE_EVENTS[e.id] !== e.text),
    collections: (s.collections ?? []).filter(
      (c) => SAMPLE_PROJECTS[c.id] !== c.name || c.images?.length || used.has(c.id)
    ),
    streak: selectCurrentStreak(entries),
    bestStreak: selectLongestStreak(entries),
  };
}
