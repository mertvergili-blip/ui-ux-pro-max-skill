"use client";

import { useStore, selectEntry, MOOD_COLOR, MOOD_LABEL, type MoodKey } from "@/lib/store";
import { haptics } from "@/lib/haptics";

export function MoodPicker({ date }: { date: string }) {
  const mood = useStore((s) => selectEntry(s.journalEntries, date).mood);
  const setJournalDay = useStore((s) => s.setJournalDay);

  return (
    <div role="group" aria-label="Ruh hali" className="sheet flex px-1 py-3">
      {(Object.keys(MOOD_LABEL) as MoodKey[]).map((key) => {
        const active = mood === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            onClick={() => {
              haptics.tap();
              setJournalDay(date, { mood: active ? null : key });
            }}
            className={`flex min-w-0 flex-1 flex-col items-center gap-2 text-[13px] ${active ? "font-semibold" : "text-ink-2"}`}
          >
            <span
              aria-hidden
              className="flex h-9 w-9 items-center justify-center rounded-full transition-shadow"
              style={{ boxShadow: active ? `0 0 0 2px var(--cell), 0 0 0 4.5px ${MOOD_COLOR[key]}` : "none", background: MOOD_COLOR[key] }}
            />
            {MOOD_LABEL[key]}
          </button>
        );
      })}
    </div>
  );
}
