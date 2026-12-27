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
    <div className="-mx-2 mb-6 flex items-center lg:mx-0">
      <IconButton label="Önceki hafta" onClick={() => shift(-1)} className="!w-8">
        <ChevronLeft size={20} />
      </IconButton>
      <div
        className="grid flex-1 grid-cols-7"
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
              className="flex flex-col items-center gap-1 py-1"
            >
              <span className="text-[12px] font-medium text-ink-3">{format(day, { weekday: "short" })}</span>
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-full text-[20px] tabular-nums ${
                  active
                    ? day === today ? "bg-tint font-semibold text-white" : "bg-ink font-semibold text-paper"
                    : day === today ? "font-semibold text-tint" : ""
                }`}
              >
                {Number(day.slice(8))}
              </span>
              <span aria-hidden className={`h-[5px] w-[5px] rounded-full ${count ? "bg-ink-3" : ""}`} />
            </button>
          );
        })}
      </div>
      <IconButton label="Sonraki hafta" onClick={() => shift(1)} className="!w-8">
        <ChevronRight size={20} />
      </IconButton>
    </div>
  );
}
