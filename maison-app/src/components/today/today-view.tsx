"use client";

import { useMemo, useState } from "react";
import { useStore, byTime, eventKey, type Task } from "@/lib/store";
import { addDays, dateKey, daysLeft, format, relativeDay } from "@/lib/dates";
import { ChevronLeft, Settings } from "lucide-react";
import { Button, IconButton, PageHeader, SectionTitle } from "@/components/ui";
import { DayEvents } from "@/components/calendar/day-events";
import { MoodPicker } from "@/components/journal/mood-picker";
import { AddTask, breakDown, CheckCircle, Steps, TaskRow } from "./task-row";
import { FinancePulse } from "./finance-pulse";
import { WeekStrip } from "./week-strip";

// One task at a time, with the smallest possible first move. Choosing from
// a list is the part that stalls; this skips it.
function NextUp({ tasks }: { tasks: Task[] }) {
  const { toggleTask, startFocusTask } = useStore.getState();
  const focusing = useStore((s) => Boolean(s.focusTaskId));
  const [skip, setSkip] = useState(0);
  const [busy, setBusy] = useState(false);
  if (tasks.length === 0 || focusing) return null;
  const task = tasks[skip % tasks.length];

  const split = async () => {
    setBusy(true);
    await breakDown(task).catch(() => {});
    setBusy(false);
  };

  return (
    <section className="mb-7">
      <SectionTitle
        action={tasks.length > 1 && <Button variant="text" onClick={() => setSkip((n) => n + 1)}>Başka göster</Button>}
      >
        Sıradaki
      </SectionTitle>
      <div className="sheet p-4">
        <div className="-ml-2.5 -mt-1.5 flex items-start">
          <CheckCircle done={false} label={`${task.text}, bitti`} onClick={() => toggleTask(task.id)} />
          <p className="min-w-0 flex-1 pt-2 text-[20px] font-semibold leading-snug tracking-[-0.015em]">{task.text}</p>
        </div>
        {task.subtasks?.length ? <div className="-ml-2.5"><Steps task={task} /></div> : null}
        <div className="mt-3 flex gap-2.5">
          <Button variant="primary" onClick={() => startFocusTask(task.id, 15)} className="flex-1">15 dk başla</Button>
          {!task.subtasks?.length && (
            <Button onClick={split} disabled={busy} className="flex-1">{busy ? "Bölünüyor…" : "Adımlara böl"}</Button>
          )}
        </div>
      </div>
    </section>
  );
}

function Upcoming() {
  const events = useStore((s) => s.calendarEvents);
  const projects = useStore((s) => s.collections);
  const openProject = useStore((s) => s.openProject);
  const setSelectedDate = useStore((s) => s.setSelectedDate);
  const today = dateKey();

  const items = useMemo(() => {
    const until = addDays(today, 30);
    return [
      ...events
        .map((e) => ({ id: e.id, date: eventKey(e), time: e.time, title: e.text, projectId: undefined as string | undefined }))
        .filter((e) => e.date > today && e.date <= until),
      ...projects
        .filter((p) => p.status !== "Archived" && p.deadlineDate && p.deadlineDate <= until)
        .map((p) => ({ id: p.id, date: p.deadlineDate!, time: undefined, title: `${p.name} teslimi`, projectId: p.id })),
    ]
      .sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")))
      .slice(0, 6);
  }, [events, projects, today]);

  if (items.length === 0) return <p className="sheet px-4 py-3 text-ink-2">Önümüzdeki 30 gün boş</p>;
  return (
    <ul className="sheet">
      {items.map((i) => (
        <li key={i.id} className="ml-4 border-b border-rule last:border-0">
          <button
            type="button"
            onClick={() => (i.projectId ? openProject(i.projectId) : setSelectedDate(i.date))}
            className="flex min-h-11 w-full items-center gap-3 py-2.5 pr-4 text-left"
          >
            <span className="min-w-0 flex-1">{i.title}</span>
            <span className={`shrink-0 text-[15px] ${i.projectId ? "font-semibold text-danger" : "text-ink-3"}`}>
              {i.projectId ? daysLeft(i.date) : [relativeDay(i.date), i.time].filter(Boolean).join(" ")}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function TodayView() {
  const tasks = useStore((s) => s.tasks);
  const events = useStore((s) => s.calendarEvents);
  const selected = useStore((s) => s.selectedDate);
  const setSelected = useStore((s) => s.setSelectedDate);
  const setView = useStore((s) => s.setView);
  const today = dateKey();
  const isToday = selected === today;
  const [showDone, setShowDone] = useState(false);

  const late = tasks.filter((t) => !t.done && t.dueDate && t.dueDate < today);
  const due = tasks.filter((t) => !t.done && t.dueDate === selected);
  const undated = tasks.filter((t) => !t.done && !t.dueDate);
  const done = tasks.filter((t) => t.done && (t.completedOn ?? t.dueDate) === selected);
  const dayEvents = events.filter((e) => eventKey(e) === selected).sort(byTime);

  return (
    <>
      <PageHeader
        title={isToday ? "Bugün" : format(selected, { weekday: "long" })}
        eyebrow={format(selected, isToday ? { day: "numeric", month: "long", weekday: "long" } : { day: "numeric", month: "long", year: "numeric" })}
        leading={isToday
          ? <IconButton label="Ayarlar" onClick={() => setView("settings")} className="lg:hidden"><Settings size={22} /></IconButton>
          : <Button variant="text" onClick={() => setSelected(today)}><ChevronLeft size={22} className="-mx-1" /> Bugün</Button>}
      />
      <WeekStrip />

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0">
          {isToday && <NextUp tasks={[...late, ...due, ...undated]} />}

          {dayEvents.length > 0 && (
            <section className="mb-7">
              <SectionTitle>Etkinlikler</SectionTitle>
              <DayEvents events={dayEvents} />
            </section>
          )}

          {isToday && late.length > 0 && (
            <section className="mb-7">
              <SectionTitle
                action={
                  <Button
                    variant="text"
                    onClick={() => late.forEach((t) => useStore.getState().updateTask(t.id, { dueDate: today }))}
                  >
                    Bugüne al
                  </Button>
                }
              >
                Geciken
              </SectionTitle>
              <ul className="sheet">{late.map((t) => <TaskRow key={t.id} task={t} />)}</ul>
            </section>
          )}

          <section className="mb-7">
            <SectionTitle>Görevler</SectionTitle>
            <div className="sheet">
              <ul>{due.map((t) => <TaskRow key={t.id} task={t} />)}</ul>
              <div className={due.length ? "border-t border-rule" : ""}><AddTask dueDate={selected} /></div>
            </div>
            {done.length > 0 && (
              <>
                <Button variant="text" aria-expanded={showDone} onClick={() => setShowDone((v) => !v)} className="mt-1">
                  {done.length} görev bitti
                </Button>
                {showDone && <ul className="sheet">{done.map((t) => <TaskRow key={t.id} task={t} />)}</ul>}
              </>
            )}
          </section>

          {isToday && undated.length > 0 && (
            <section className="mb-7">
              <SectionTitle>Tarihsiz</SectionTitle>
              <ul className="sheet">{undated.map((t) => <TaskRow key={t.id} task={t} />)}</ul>
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-7">
          {selected <= today && (
            <section>
              <SectionTitle>{isToday ? "Nasılsın?" : "Nasıldın?"}</SectionTitle>
              <MoodPicker date={selected} />
            </section>
          )}
          <section>
            <SectionTitle>Yaklaşan</SectionTitle>
            <Upcoming />
          </section>
          <section>
            <SectionTitle>Kripto</SectionTitle>
            <FinancePulse />
          </section>
        </div>
      </div>
    </>
  );
}
