"use client";

import { useMemo, useState } from "react";
import { useStore, eventKey } from "@/lib/store";
import { format } from "@/lib/dates";
import { Dialog } from "@/components/ui";

const fold = (s: string) => s.toLocaleLowerCase("tr");

export function Search() {
  const s = useStore();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return [];
    const hit = (...parts: (string | undefined)[]) => parts.some((p) => p && fold(p).includes(q));
    const long = { day: "numeric", month: "long" } as const;
    return [
      ...s.tasks.filter((t) => hit(t.text)).map((t) => ({
        id: t.id, kind: t.done ? "Biten görev" : "Görev", title: t.text, sub: t.dueDate && format(t.dueDate, long),
        go: () => { if (t.dueDate) s.setSelectedDate(t.dueDate); s.setView("today"); },
      })),
      ...s.calendarEvents.filter((e) => hit(e.text)).map((e) => ({
        id: e.id, kind: "Etkinlik", title: e.text, sub: format(eventKey(e), long),
        go: () => { s.setSelectedDate(eventKey(e)); s.setView("calendar"); },
      })),
      ...s.collections.filter((c) => hit(c.name, c.sub)).map((c) => ({
        id: c.id, kind: "Proje", title: c.name, sub: c.sub, go: () => s.openProject(c.id),
      })),
      ...s.projectNotes.filter((n) => hit(n.text)).map((n) => ({
        id: n.id, kind: "Proje notu", title: n.text, sub: s.collections.find((c) => c.id === n.collectionId)?.name,
        go: () => s.openProject(n.collectionId),
      })),
      ...s.notes.filter((n) => hit(n.content)).map((n) => ({
        id: n.id, kind: "Not", title: n.content, sub: undefined,
        go: () => { s.setJournalTab("notes"); s.setView("journal"); },
      })),
      ...s.journalEntries.filter((j) => hit(j.reflection)).map((j) => ({
        id: j.date, kind: "Günlük", title: j.reflection, sub: format(j.date, long),
        go: () => { s.setJournalTab("journal"); s.setSelectedDate(j.date); s.setView("journal"); },
      })),
      ...s.materials.filter((m) => hit(m.name, m.supplier)).map((m) => ({
        id: m.id, kind: "Malzeme", title: m.name, sub: m.supplier,
        go: () => { s.setView("projects"); s.setProjectsTab("materials"); },
      })),
    ].slice(0, 30);
  }, [query, s]);

  const close = () => s.setSearchOpen(false);

  return (
    <Dialog title="Ara" onClose={close}>
      <input
        autoFocus
        type="search"
        aria-label="Ara"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && results[0]) {
            results[0].go();
            close();
          }
        }}
        placeholder="Görev, etkinlik, proje, not"
        className="field text-[18px]"
      />
      <ul className="mt-3 min-h-[180px]">
        {results.map((r) => (
          <li key={r.kind + r.id}>
            <button
              type="button"
              onClick={() => {
                r.go();
                close();
              }}
              className="flex w-full items-baseline gap-3 rounded-control px-2 py-2.5 text-left hover:bg-sunk"
            >
              <span className="w-[92px] shrink-0 text-[13px] text-ink-3">{r.kind}</span>
              <span className="min-w-0 flex-1 truncate">{r.title}</span>
              {r.sub && <span className="max-w-[35%] shrink-0 truncate text-[13px] text-ink-3">{r.sub}</span>}
            </button>
          </li>
        ))}
        {query.trim() && results.length === 0 && (
          <li className="px-2 py-3 text-ink-2">“{query.trim()}” için sonuç yok.</li>
        )}
      </ul>
    </Dialog>
  );
}
