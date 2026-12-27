"use client";

import { useMemo, useState } from "react";
import { useStore, byTime, eventKey, type Task } from "@/lib/store";
import { addDays, dateKey, daysLeft, format, relativeDay } from "@/lib/dates";
import { Button, PageHeader, SectionTitle } from "@/components/ui";
import { DayEvents } from "@/components/calendar/day-events";
import { MoodPicker } from "@/components/journal/mood-picker";
import { AddTask, breakDown, Steps, TaskRow } from "./task-row";
import { FinancePulse } from "./finance-pulse";
import { WeekTape } from "./week-tape";

// One task at a time, with the smallest possible first move. Choosing from
// a list is the part that stalls; this skips it.
function NextUp({ tasks }: { tasks: Task[] }) {
  const { toggleTask, startFocusTask } = useStore.getState();
  const focusing = useStore((s) => Boolean(s.focusTaskId));
  const [skip, setSkip] = useState(0);
  const [busy, setBusy] = useState(false);
  if (tasks.length === 0 || focusing) return null;
  const task = tasks[skip % tasks.length];

  return (
    <section aria-label="Sıradaki görev" className="mb-6 rounded-card bg-chalk p-5 text-white sm:p-6">
      <p className="text-[15px] text-white/85">Şimdi sadece bunu yap</p>
      <p className="mb-5 mt-1 text-[24px] font-semibold leading-snug tracking-[-0.01em] sm:text-[28px]">{task.text}</p>
      {task.subtasks?.length ? (
        <div className="mb-4 rounded-control bg-white p-1 text-ink"><Steps task={task} /></div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => startFocusTask(task.id, 15)}
          className="min-h-12 rounded-control bg-white px-5 font-semibold text-chalk hover:bg-chalk-soft"
        >
          15 dakika başla
        </button>
        {[
          { label: "Bitti", run: () => toggleTask(task.id) },
          ...(task.subtasks?.length
            ? []
            : [{
                label: busy ? "Bölünüyor…" : "Adımlara böl",
                run: async () => {
                  setBusy(true);
                  await breakDown(task).catch(() => {});
                  setBusy(false);
                },
              }]),
          ...(tasks.length > 1 ? [{ label: "Başka göster", run: () => setSkip((n) => n + 1) }] : []),
        ].map((a) => (
          <button
            key={a.label}
            type="button"
            disabled={busy}
            onClick={a.run}
            className="min-h-12 rounded-control border border-white/50 px-4 font-semibold hover:bg-white/10"
          >
            {a.label}
          </button>
        ))}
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

  if (items.length === 0) return <p className="text-ink-2">Önümüzdeki 30 gün boş.</p>;
  return (
    <ul>
      {items.map((i) => (
        <li key={i.id} className="border-b border-rule last:border-0">
          <button
            type="button"
            onClick={() => (i.projectId ? openProject(i.projectId) : setSelectedDate(i.date))}
            className="flex w-full items-baseline gap-3 py-2.5 text-left hover:text-chalk"
          >
            <span className="min-w-0 flex-1">{i.title}</span>
            <span className={`shrink-0 text-[14px] ${i.projectId ? "font-semibold text-danger" : "text-ink-3"}`}>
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
      <PageHeader title={format(selected, { weekday: "long", day: "numeric", month: "long" })}>
        {!isToday && <Button onClick={() => setSelected(today)}>Bugüne dön</Button>}
      </PageHeader>
      <WeekTape />

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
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
                    Hepsini bugüne al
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

        <div className="flex min-w-0 flex-col gap-8">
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
