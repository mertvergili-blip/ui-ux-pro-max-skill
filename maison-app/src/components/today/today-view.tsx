"use client";

import { useMemo, useState } from "react";
import { useStore, byTime, eventKey, type Task } from "@/lib/store";
import { addDays, dateKey, daysBetween, daysLeft, format, relativeDay } from "@/lib/dates";
import { ChevronLeft, ListTree, Play, Settings, Shuffle } from "lucide-react";
import { Button, IconButton, PageHeader, SectionTitle } from "@/components/ui";
import { Dots, Ruler, Stat, glow } from "@/components/gauge";
import { DayEvents } from "@/components/calendar/day-events";
import { MoodPicker } from "@/components/journal/mood-picker";
import { AddTask, breakDown, Steps, TaskRow } from "./task-row";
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
    <section aria-label="Sıradaki" className="glow mb-2.5 p-5 lg:p-6" style={glow("var(--color-blue)")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 pt-1">
          <h2 className="text-[15px] font-medium text-white/85">Sıradaki</h2>
          <p className="mt-1 text-[27px] font-medium leading-[1.12] tracking-[-0.04em] lg:text-[36px]">{task.text}</p>
        </div>
        {tasks.length > 1 && (
          <IconButton label="Başka göster" onClick={() => setSkip((n) => n + 1)} className="bg-black/35"><Shuffle size={18} /></IconButton>
        )}
      </div>
      {task.subtasks?.length ? <div className="-ml-2.5 mt-3"><Steps task={task} /></div> : null}
      <p className="mt-4 flex items-baseline justify-center gap-2 lg:mt-8"><span className="dot text-[58px] lg:text-[72px]">15</span><span className="text-white/80">dk</span></p>
      <Ruler value={0.25} count={61} className="mt-2" />
      <div className="mt-4 flex items-center gap-2.5">
        <button type="button" onClick={() => startFocusTask(task.id, 15)} className="flex h-14 flex-1 items-center justify-between rounded-full bg-white/12 pl-6 shadow-[inset_0_1px_0.5px_rgb(255_255_255/0.2)] pr-1.5 text-[17px] font-medium transition-opacity active:opacity-60">
          Başla
          <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-black"><Play size={18} fill="currentColor" /></span>
        </button>
        {!task.subtasks?.length && (
          <IconButton label={busy ? "Bölünüyor" : "Adımlara böl"} onClick={split} disabled={busy} className="!h-14 !w-14 bg-white/12 shadow-[inset_0_1px_0.5px_rgb(255_255_255/0.2)]"><ListTree size={20} /></IconButton>
        )}
      </div>
      <div className="mt-2 flex justify-center">
        <Button variant="text" className="!text-white/85" onClick={() => toggleTask(task.id)}>Bunu bitirdim</Button>
      </div>
    </section>
  );
}

function useUpcoming() {
  const events = useStore((s) => s.calendarEvents);
  const projects = useStore((s) => s.collections);
  const today = dateKey();

  return useMemo(() => {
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
}

function Upcoming() {
  const items = useUpcoming();
  const openProject = useStore((s) => s.openProject);
  const setSelectedDate = useStore((s) => s.setSelectedDate);

  if (items.length === 0) return <p className="sheet px-5 py-4 text-ink-2">Önümüzdeki 30 gün boş</p>;
  return (
    <ul className="sheet">
      {items.map((i) => (
        <li key={i.id} className="ml-5 border-b border-rule last:border-0">
          <button
            type="button"
            onClick={() => (i.projectId ? openProject(i.projectId) : setSelectedDate(i.date))}
            className="flex min-h-12 w-full items-center gap-3 py-2.5 pr-5 text-left"
          >
            <span className="min-w-0 flex-1">{i.title}</span>
            <span className={`shrink-0 text-[15px] ${i.projectId ? "text-danger" : "text-ink-3"}`}>
              {i.projectId ? daysLeft(i.date) : [relativeDay(i.date), i.time].filter(Boolean).join(" ")}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

// The two figures worth knowing before the list: how far today is, and how
// close the next date is.
function Glance({ open, done }: { open: number; done: number }) {
  const next = useUpcoming()[0];
  const { openProject, setSelectedDate } = useStore.getState();
  const days = next ? daysBetween(dateKey(), next.date) : 0;
  return (
    <div className="mb-7 grid grid-cols-2 gap-2.5">
      <Stat rim="#55555f" label="Kalan görev" value={open} className={next ? "" : "col-span-2"}>
        <Dots done={done} total={open + done} />
      </Stat>
      {next && (
        <button type="button" onClick={() => (next.projectId ? openProject(next.projectId) : setSelectedDate(next.date))} className="grid text-left transition-transform active:scale-[0.98]">
          <Stat rim="#e8452a" label={next.title} value={Math.abs(days)} unit={days < 0 ? "gün geçti" : "gün"}>
            <Ruler value={1 - Math.max(0, days) / 30} count={31} className="!h-4" />
          </Stat>
        </button>
      )}
    </div>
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
        leading={isToday
          ? <IconButton label="Ayarlar" onClick={() => setView("settings")} className="bg-white/10 lg:hidden"><Settings size={19} /></IconButton>
          : <Button onClick={() => setSelected(today)} className="!pl-3.5"><ChevronLeft size={20} /> Bugün</Button>}
      />
      <WeekStrip />

      <div className="grid gap-x-6 gap-y-2 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          {isToday && <NextUp tasks={[...late, ...due, ...undated]} />}
          {isToday && <Glance open={late.length + due.length} done={done.length} />}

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
