"use client";

import { useStore, selectEntry, MOOD_COLOR, MOOD_LABEL, type MoodKey } from "@/lib/store";
import { haptics } from "@/lib/haptics";

export function MoodPicker({ date }: { date: string }) {
  const mood = useStore((s) => selectEntry(s.journalEntries, date).mood);
  const setJournalDay = useStore((s) => s.setJournalDay);

  return (
    <div role="group" aria-label="Ruh hali" className="flex gap-1.5">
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
            style={active ? { background: MOOD_COLOR[key], borderColor: MOOD_COLOR[key] } : undefined}
            className={`flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-control border py-2.5 text-[13px] font-medium ${
              active ? "text-white" : "border-rule text-ink-2 hover:border-ink-3"
            }`}
          >
            <span
              aria-hidden
              className="h-5 w-5 rounded-full"
              style={{ background: active ? "white" : MOOD_COLOR[key] }}
            />
            {MOOD_LABEL[key]}
          </button>
        );
      })}
    </div>
  );
}
