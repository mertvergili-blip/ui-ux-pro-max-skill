"use client";

import { useStore, selectEntry, MOOD_COLOR, MOOD_LABEL, type MoodKey } from "@/lib/store";
import { haptics } from "@/lib/haptics";
import { glow } from "@/components/gauge";

export function MoodPicker({ date }: { date: string }) {
  const mood = useStore((s) => selectEntry(s.journalEntries, date).mood);
  const setJournalDay = useStore((s) => s.setJournalDay);

  return (
    <div role="group" aria-label="Ruh hali" className="glow flex px-2 py-5 transition-shadow duration-300" style={glow(mood ? MOOD_COLOR[mood] : "#3a3a42")}>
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
            className={`flex min-w-0 flex-1 flex-col items-center gap-2 text-[13px] ${active ? "font-semibold" : "text-white/80"}`}
          >
            <span
              aria-hidden
              className={`h-11 w-11 rounded-full transition-[outline-color] ${active ? "outline-2 outline-offset-[3px] outline-white" : "outline-2 outline-offset-[3px] outline-transparent"}`}
              style={{ background: `radial-gradient(circle at 34% 28%, color-mix(in oklab, ${MOOD_COLOR[key]} 45%, white), ${MOOD_COLOR[key]} 42%, color-mix(in oklab, ${MOOD_COLOR[key]} 35%, black) 100%)` }}
            />
            {MOOD_LABEL[key]}
          </button>
        );
      })}
    </div>
  );
}
