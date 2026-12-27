"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useStore, eventKey } from "@/lib/store";
import { addDays, dateKey, format, weekOf } from "@/lib/dates";
import { IconButton } from "@/components/ui";

export function WeekTape() {
  const selected = useStore((s) => s.selectedDate);
  const setSelected = useStore((s) => s.setSelectedDate);
  const tasks = useStore((s) => s.tasks);
  const events = useStore((s) => s.calendarEvents);
  const today = dateKey();

  const load = (day: string) =>
    tasks.filter((t) => !t.done && t.dueDate === day).length + events.filter((e) => eventKey(e) === day).length;

  return (
    <div className="mb-6 flex items-center gap-1 max-sm:-mx-3 max-sm:gap-0">
      <IconButton label="Önceki hafta" onClick={() => setSelected(addDays(selected, -7))} className="max-sm:!w-8">
        <ChevronLeft size={20} />
      </IconButton>
      <div className="sheet min-w-0 flex-1 overflow-hidden">
        <div className="tape-ticks" aria-hidden />
        <div className="grid grid-cols-7">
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
                className={`flex h-[74px] flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? "bg-chalk text-white" : "hover:bg-sunk"
                }`}
              >
                <span className={`text-[13px] ${active ? "text-white/85" : day === today ? "font-semibold text-chalk" : "text-ink-3"}`}>
                  {format(day, { weekday: "short" })}
                </span>
                <span className="text-[20px] font-semibold tabular-nums leading-none">{Number(day.slice(8))}</span>
                <span aria-hidden className="flex h-2 items-end gap-[3px]">
                  {Array.from({ length: Math.min(count, 4) }, (_, i) => (
                    <span key={i} className={`h-1.5 w-[2px] ${active ? "bg-white" : "bg-ink-2"}`} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <IconButton label="Sonraki hafta" onClick={() => setSelected(addDays(selected, 7))} className="max-sm:!w-8">
        <ChevronRight size={20} />
      </IconButton>
    </div>
  );
}
