"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useStore, eventKey } from "@/lib/store";
import { addDays, dateKey, format, weekOf } from "@/lib/dates";
import { IconButton } from "@/components/ui";

export function WeekStrip() {
  const selected = useStore((s) => s.selectedDate);
  const setSelected = useStore((s) => s.setSelectedDate);
  const tasks = useStore((s) => s.tasks);
  const events = useStore((s) => s.calendarEvents);
  const startX = useRef<number | null>(null);
  const today = dateKey();

  const load = (day: string) =>
    tasks.filter((t) => !t.done && t.dueDate === day).length + events.filter((e) => eventKey(e) === day).length;
  const shift = (weeks: number) => setSelected(addDays(selected, weeks * 7));

  return (
    <div className="mb-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-ink-2">{format(selected, { day: "numeric", month: "long", weekday: "long" })}</p>
        <div className="-mr-2 flex">
          <IconButton label="Önceki hafta" onClick={() => shift(-1)}><ChevronLeft size={20} /></IconButton>
          <IconButton label="Sonraki hafta" onClick={() => shift(1)}><ChevronRight size={20} /></IconButton>
        </div>
      </div>
      <div
        className="flex justify-between lg:justify-start lg:gap-3"
        onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - (startX.current ?? 0);
          if (Math.abs(dx) > 60) shift(dx < 0 ? 1 : -1);
        }}
      >
        {weekOf(selected).map((day) => {
          const active = day === selected;
          const count = load(day);
          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelected(day)}
              aria-pressed={active}
              aria-label={`${format(day, { weekday: "long", day: "numeric", month: "long" })}${count ? `, ${count} iş` : ""}`}
              className={`flex h-[64px] w-[clamp(42px,12.4vw,52px)] flex-col items-center justify-center gap-1 rounded-full transition-colors ${
                active ? "bg-white text-black" : `shadow-[inset_0_0_0_1px_rgb(255_255_255/0.2)] ${day === today ? "text-tint" : ""}`
              }`}
            >
              <span className={`text-[12px] ${active ? "text-black/70" : "text-ink-3"}`}>{format(day, { weekday: "short" })}</span>
              <span className="text-[18px] font-medium leading-none tabular-nums">{Number(day.slice(8))}</span>
              <span aria-hidden className={`h-1 w-1 rounded-full ${count ? "bg-current" : ""}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
