"use client";

import { useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { useStore, type Task } from "@/lib/store";
import { useUndoStore } from "@/lib/undo-toast";
import { haptics } from "@/lib/haptics";
import { addDays, dateKey, daysBetween, relativeDay } from "@/lib/dates";
import { uid } from "@/lib/uid";
import { Button } from "@/components/ui";

export function CheckCircle({
  done,
  label,
  onClick,
  small,
}: {
  done: boolean;
  label: string;
  onClick: () => void;
  small?: boolean;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={label}
      onClick={() => {
        haptics.tap();
        onClick();
      }}
      className="group flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
    >
      <span
        className={`flex items-center justify-center rounded-full border-[1.5px] transition-colors ${
          small ? "h-5 w-5" : "h-6 w-6"
        } ${done ? "border-tint bg-tint text-black" : "border-ink-3/60 group-hover:border-tint"}`}
      >
        {done && <Check size={small ? 12 : 15} strokeWidth={3} />}
      </span>
    </button>
  );
}

export async function breakDown(task: Task) {
  const res = await fetch("/api/task-breakdown", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: task.text }),
  });
  if (!res.ok) throw new Error("breakdown failed");
  const { steps, estimatedMinutes } = (await res.json()) as {
    steps?: string[];
    estimatedMinutes?: number;
  };
  const store = useStore.getState();
  if (steps?.length) {
    store.setTaskSubtasks(task.id, steps.map((text) => ({ id: uid("sub"), text, done: false })));
  }
  if (estimatedMinutes) store.updateTask(task.id, { estimatedMinutes });
}

export function Steps({ task }: { task: Task }) {
  const toggleSubtask = useStore((s) => s.toggleSubtask);
  if (!task.subtasks?.length) return null;
  return (
    <ul>
      {task.subtasks.map((st) => (
        <li key={st.id} className="flex items-center">
          <CheckCircle small done={st.done} label={st.text} onClick={() => toggleSubtask(task.id, st.id)} />
          <span className={`text-[15px] ${st.done ? "text-ink-3 line-through" : ""}`}>{st.text}</span>
        </li>
      ))}
    </ul>
  );
}

function Editor({ task, onClose }: { task: Task; onClose: () => void }) {
  const { updateTask, removeTask, restoreTask, startFocusTask } = useStore.getState();
  const projects = useStore((s) => s.collections);
  const showUndo = useUndoStore((s) => s.show);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const today = dateKey();

  const remove = () => {
    const index = useStore.getState().tasks.findIndex((t) => t.id === task.id);
    removeTask(task.id);
    showUndo("Görev silindi", () => restoreTask(task, index));
  };

  const split = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await breakDown(task);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-3 pb-4 pl-11 pr-3">
      <input
        aria-label="Görev adı"
        defaultValue={task.text}
        onBlur={(e) => {
          const text = e.target.value.trim();
          if (text && text !== task.text) updateTask(task.id, { text });
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.currentTarget.blur();
            onClose();
          }
        }}
        className="field"
      />
      <div className="flex flex-wrap gap-2">
        <Button aria-pressed={task.dueDate === today} onClick={() => updateTask(task.id, { dueDate: today })}>Bugün</Button>
        <Button onClick={() => updateTask(task.id, { dueDate: addDays(today, 1) })}>Yarın</Button>
        <input
          type="date"
          aria-label="Tarih"
          value={task.dueDate ?? ""}
          onChange={(e) => updateTask(task.id, { dueDate: e.target.value || undefined })}
          className="field !w-auto"
        />
        {projects.length > 0 && (
          <select
            aria-label="Proje"
            value={task.projectId ?? ""}
            onChange={(e) => updateTask(task.id, { projectId: e.target.value || undefined })}
            className="field !w-auto max-w-full"
          >
            <option value="">Proje yok</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        )}
      </div>
      <div className="-ml-2 flex flex-wrap gap-x-3">
        <Button variant="text" onClick={() => startFocusTask(task.id, 15)}>15 dk odaklan</Button>
        <Button variant="text" onClick={split} disabled={busy}>{busy ? "Bölünüyor…" : "Adımlara böl"}</Button>
        <Button variant="danger" onClick={remove}>Sil</Button>
      </div>
      {failed && <p className="text-[14px] text-danger">Adımlara bölünemedi, tekrar dene.</p>}
    </div>
  );
}

export function TaskRow({ task, showProject = true }: { task: Task; showProject?: boolean }) {
  const toggleTask = useStore((s) => s.toggleTask);
  const project = useStore((s) => s.collections.find((c) => c.id === task.projectId));
  const [open, setOpen] = useState(false);
  const today = dateKey();
  const late = !task.done && task.dueDate && daysBetween(task.dueDate, today) > 0;
  const steps = task.subtasks ?? [];

  const meta = [
    late && task.dueDate ? relativeDay(task.dueDate) : null,
    steps.length ? `${steps.filter((s) => s.done).length}/${steps.length} adım` : null,
    task.estimatedMinutes ? `${task.estimatedMinutes} dk` : null,
  ].filter(Boolean);

  return (
    <li className="overflow-hidden">
      <div className="flex items-center pl-1.5">
        <CheckCircle done={task.done} label={task.text} onClick={() => toggleTask(task.id)} />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex min-h-13 min-w-0 flex-1 items-center gap-3 py-2.5 pr-3.5 text-left"
        >
          <span className="min-w-0 flex-1">
            <span className={`block ${task.done ? "text-ink-3 line-through" : ""}`}>{task.text}</span>
            {(meta.length > 0 || (showProject && project)) && (
              <span className={`block text-[15px] ${late ? "text-danger" : "text-ink-3"}`}>
                {[...meta, showProject ? project?.name : null].filter(Boolean).join(" · ")}
              </span>
            )}
          </span>
          <ChevronDown size={18} className={`shrink-0 text-ink-3/70 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      {open && (
        <>
          <div className="pb-2 pl-9"><Steps task={task} /></div>
          <Editor task={task} onClose={() => setOpen(false)} />
        </>
      )}
    </li>
  );
}

export function AddTask({ dueDate, projectId }: { dueDate?: string; projectId?: string }) {
  const addTask = useStore((s) => s.addTask);
  const [text, setText] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        addTask(text.trim(), { dueDate, projectId });
        setText("");
      }}
      className="flex min-h-13 items-center rounded-[26px] pl-1.5 pr-2 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] focus-within:shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.55)]"
    >
      <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center text-ink-3"><Plus size={22} /></span>
      <input
        aria-label="Görev ekle"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Görev ekle"
        enterKeyHint="done"
        className="min-h-12 min-w-0 flex-1 bg-transparent placeholder:text-ink-3 focus:outline-none"
      />
      {text.trim() && <Button type="submit" variant="text" className="font-semibold">Ekle</Button>}
    </form>
  );
}
