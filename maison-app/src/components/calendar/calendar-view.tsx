"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useStore, byTime, eventKey } from "@/lib/store";
import { addDays, dateKey, format, fromKey, weekOf } from "@/lib/dates";
import { parseCapture } from "@/lib/parse-capture";
import { Button, IconButton, PageHeader, SectionTitle } from "@/components/ui";
import { AddTask, TaskRow } from "@/components/today/task-row";
import { DayEvents } from "./day-events";

interface Item {
  id: string;
  text: string;
  kind: "event" | "task" | "deadline";
}

const ITEM_STYLE = {
  event: "bg-chalk-soft text-chalk-deep",
  task: "bg-sunk text-ink",
  deadline: "bg-danger text-white",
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
      className="flex flex-wrap gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        const parsed = time ? { text: text.trim(), time } : parseCapture(text);
        useStore.getState().addCalendarEvent(date, parsed.text, parsed.time);
        setText("");
        setTime("");
      }}
    >
      <input aria-label="Etkinlik" value={text} onChange={(e) => setText(e.target.value)} placeholder="Etkinlik ekle" className="field min-w-0 !w-auto flex-1" />
      <label className="flex items-center gap-2 text-[15px]">
        Saat
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="field !w-auto" />
      </label>
      {text.trim() && <Button type="submit" variant="primary">Ekle</Button>}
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
      <PageHeader title={format(month, { month: "long", year: "numeric" })}>
        <div className="flex items-center gap-1">
          <IconButton label="Önceki ay" onClick={() => shiftMonth(-1)}><ChevronLeft size={22} /></IconButton>
          <Button onClick={() => setSelected(today)}>Bugün</Button>
          <IconButton label="Sonraki ay" onClick={() => shiftMonth(1)}><ChevronRight size={22} /></IconButton>
        </div>
      </PageHeader>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="sheet h-fit min-w-0 overflow-hidden">
          <div aria-hidden className="grid grid-cols-7 border-b border-rule">
            {weekOf(today).map((d) => (
              <span key={d} className="py-2 text-center text-[13px] text-ink-3">{format(d, { weekday: "short" })}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-px bg-rule">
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
                  className={`relative flex h-[58px] min-w-0 flex-col items-center gap-1 p-1 sm:h-[104px] sm:items-stretch sm:p-1.5 ${
                    outside ? "bg-paper text-ink-3" : "bg-sheet"
                  } ${active ? "z-[1] outline-2 -outline-offset-2 outline-chalk" : "hover:bg-chalk-soft/50"}`}
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-[15px] tabular-nums ${
                      day === today ? "bg-chalk font-semibold text-white" : ""
                    }`}
                  >
                    {Number(day.slice(8))}
                  </span>
                  <span aria-hidden className="flex gap-[3px] sm:hidden">
                    {items.slice(0, 4).map((i) => (
                      <span key={i.id} className={`h-1.5 w-1.5 rounded-full ${i.kind === "deadline" ? "bg-danger" : i.kind === "event" ? "bg-chalk" : "bg-ink-3"}`} />
                    ))}
                  </span>
                  <span aria-hidden className="hidden flex-col gap-0.5 sm:flex">
                    {items.slice(0, items.length > 2 ? 1 : 2).map((i) => (
                      <span key={i.id} className={`truncate rounded-[5px] px-1.5 py-0.5 text-left text-[13px] leading-snug ${ITEM_STYLE[i.kind]}`}>{i.text}</span>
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
              <button key={p.id} type="button" onClick={() => openProject(p.id)} className="rounded-control bg-danger px-4 py-3 text-left font-semibold text-white">
                {p.name} teslimi
              </button>
            ))}
            {dayEvents.length > 0 && <DayEvents events={dayEvents} />}
            <AddEvent key={selected} date={selected} />
            <div className="sheet">
              <ul>{dayTasks.map((t) => <TaskRow key={t.id} task={t} />)}</ul>
              <div className={dayTasks.length ? "border-t border-rule" : ""}><AddTask dueDate={selected} /></div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
