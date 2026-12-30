"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useStore, byTime, eventKey } from "@/lib/store";
import { addDays, dateKey, format, fromKey, weekOf } from "@/lib/dates";
import { parseCapture } from "@/lib/parse-capture";
import { Button, IconButton, PageHeader, SectionTitle } from "@/components/ui";
import { AddTask, TaskRow } from "@/components/today/task-row";
import { glow } from "@/components/gauge";
import { DayEvents } from "./day-events";

interface Item {
  id: string;
  text: string;
  kind: "event" | "task" | "deadline";
}

const ITEM_STYLE = {
  event: "bg-blue/45",
  task: "bg-white/10",
  deadline: "bg-[#c93520]",
};

function monthDays(month: string): string[] {
  const start = weekOf(month)[0];
  const next = fromKey(month);
  next.setMonth(next.getMonth() + 1);
  const end = addDays(dateKey(next), -1);
  const days: string[] = [];
  for (let d = start; d <= end || days.length % 7 !== 0; d = addDays(d, 1)) days.push(d);
  return days;
}

function AddEvent({ date }: { date: string }) {
  const [text, setText] = useState("");
  const [time, setTime] = useState("");
  return (
    <form
      className="flex min-h-13 items-center gap-2 rounded-[26px] pl-1.5 pr-2 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] focus-within:shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.55)]"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        const parsed = time ? { text: text.trim(), time } : parseCapture(text);
        useStore.getState().addCalendarEvent(date, parsed.text, parsed.time);
        setText("");
        setTime("");
      }}
    >
      <span aria-hidden className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-ink-3"><Plus size={22} /></span>
      <input aria-label="Etkinlik ekle" value={text} onChange={(e) => setText(e.target.value)} placeholder="Etkinlik ekle" className="min-h-12 min-w-0 flex-1 bg-transparent placeholder:text-ink-3 focus:outline-none" />
      {text.trim() && (
        <>
          <input type="time" aria-label="Saat" value={time} onChange={(e) => setTime(e.target.value)} className="field !min-h-9 !w-auto !py-1" />
          <Button type="submit" variant="text" className="font-semibold">Ekle</Button>
        </>
      )}
    </form>
  );
}

export function CalendarView() {
  const selected = useStore((s) => s.selectedDate);
  const setSelected = useStore((s) => s.setSelectedDate);
  const events = useStore((s) => s.calendarEvents);
  const tasks = useStore((s) => s.tasks);
  const projects = useStore((s) => s.collections);
  const openProject = useStore((s) => s.openProject);
  const today = dateKey();
  const month = `${selected.slice(0, 7)}-01`;

  const byDay = useMemo(() => {
    const map = new Map<string, Item[]>();
    const push = (day: string, item: Item) => map.set(day, [...(map.get(day) ?? []), item]);
    projects.forEach((p) => {
      if (p.deadlineDate && p.status !== "Archived") push(p.deadlineDate, { id: p.id, text: p.name, kind: "deadline" });
    });
    [...events].sort(byTime).forEach((e) =>
      push(eventKey(e), { id: e.id, text: e.time ? `${e.time} ${e.text}` : e.text, kind: "event" })
    );
    tasks.forEach((t) => t.dueDate && !t.done && push(t.dueDate, { id: t.id, text: t.text, kind: "task" }));
    return map;
  }, [events, tasks, projects]);

  const shiftMonth = (delta: number) => {
    const d = fromKey(month);
    d.setMonth(d.getMonth() + delta);
    const key = dateKey(d);
    setSelected(key.slice(0, 7) === today.slice(0, 7) ? today : key);
  };

  const dayEvents = events.filter((e) => eventKey(e) === selected).sort(byTime);
  const dayTasks = tasks.filter((t) => t.dueDate === selected);
  const deadlines = projects.filter((p) => p.deadlineDate === selected && p.status !== "Archived");

  return (
    <>
      <PageHeader
        title={format(month, { month: "long", year: "numeric" })}
        leading={
          <div className="-ml-3 flex">
            <IconButton label="Önceki ay" onClick={() => shiftMonth(-1)}><ChevronLeft size={20} /></IconButton>
            <IconButton label="Sonraki ay" onClick={() => shiftMonth(1)}><ChevronRight size={20} /></IconButton>
          </div>
        }
        actions={<Button variant="text" onClick={() => setSelected(today)}>Bugün</Button>}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="sheet h-fit min-w-0 overflow-hidden px-1.5 pb-3 pt-2 sm:px-3">
          <div aria-hidden className="grid grid-cols-7">
            {weekOf(today).map((d) => (
              <span key={d} className="py-2 text-center text-[12px] font-medium text-ink-3">{format(d, { weekday: "short" })}</span>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthDays(month).map((day) => {
              const items = byDay.get(day) ?? [];
              const outside = day.slice(0, 7) !== month.slice(0, 7);
              const active = day === selected;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelected(day)}
                  aria-pressed={active}
                  aria-label={`${format(day, { day: "numeric", month: "long", weekday: "long" })}${items.length ? `, ${items.length} kayıt` : ""}`}
                  className={`relative flex h-[54px] min-w-0 flex-col items-center gap-0.5 p-0.5 sm:h-[108px] sm:border-t sm:border-rule sm:items-stretch sm:p-1.5 ${
                    outside ? "text-ink-3" : ""
                  } `}
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-[17px] tabular-nums sm:h-7 sm:w-7 sm:text-[15px] ${
                      active ? "bg-white font-semibold text-black" : day === today ? "font-semibold text-tint" : outside ? "opacity-60" : ""
                    }`}
                  >
                    {Number(day.slice(8))}
                  </span>
                  <span aria-hidden className="flex gap-[3px] sm:hidden">
                    {items.slice(0, 4).map((i) => (
                      <span key={i.id} className={`h-[5px] w-[5px] rounded-full ${i.kind === "deadline" ? "bg-danger" : i.kind === "event" ? "bg-[#6f93ff]" : "bg-ink-3"}`} />
                    ))}
                  </span>
                  <span aria-hidden className="hidden flex-col gap-0.5 sm:flex">
                    {items.slice(0, items.length > 2 ? 1 : 2).map((i) => (
                      <span key={i.id} className={`truncate rounded-full px-1.5 py-0.5 text-left text-[12px] leading-snug text-ink ${ITEM_STYLE[i.kind]}`}>{i.text}</span>
                    ))}
                    {items.length > 2 && <span className="px-1.5 text-left text-[13px] text-ink-2">+{items.length - 1} kayıt</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <section className="min-w-0">
          <SectionTitle>{format(selected, { day: "numeric", month: "long", weekday: "long" })}</SectionTitle>
          <div className="flex flex-col gap-4">
            {deadlines.map((p) => (
              <button key={p.id} type="button" onClick={() => openProject(p.id)} className="glow flex min-h-16 items-center gap-3 px-5 text-left text-[17px] font-semibold" style={glow("#e8452a")}>
                {p.name} teslimi
              </button>
            ))}
            {dayEvents.length > 0 && <DayEvents events={dayEvents} />}
            <AddEvent key={selected} date={selected} />
            <div>
              {dayTasks.length > 0 && <ul className="rows mb-1.5">{dayTasks.map((t) => <TaskRow key={t.id} task={t} />)}</ul>}
              <AddTask dueDate={selected} />
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
