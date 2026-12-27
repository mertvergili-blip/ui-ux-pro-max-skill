import type { StateCreator } from "zustand";
import type { MaisonStore } from "./index";
import type { Subtask, Task } from "./types";
import { dateKey } from "../dates";
import { uid } from "../uid";

export interface TasksSlice {
  tasks: Task[];
  addTask: (text: string, extra?: Pick<Task, "dueDate" | "projectId">) => string;
  updateTask: (id: string, patch: Partial<Omit<Task, "id">>) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
  restoreTask: (task: Task, index: number) => void;
  setTaskSubtasks: (id: string, subtasks: Subtask[]) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;

  // An absolute end time, so a reload or a closed tab picks the session up
  // exactly where real time says it should be.
  focusTaskId: string | null;
  focusEndsAt: number | null;
  startFocusTask: (id: string, minutes: number) => void;
  extendFocusTimer: (minutes: number) => void;
  stopFocus: () => void;
}

export const createTasksSlice: StateCreator<MaisonStore, [], [], TasksSlice> = (set) => ({
  tasks: [],
  addTask: (text, extra) => {
    const id = uid("t");
    set((s) => ({ tasks: [...s.tasks, { id, text, done: false, ...extra }] }));
    return id;
  },
  updateTask: (id, patch) =>
    set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
  toggleTask: (id) =>
    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === id ? { ...t, done: !t.done, completedOn: t.done ? undefined : dateKey() } : t
      ),
    })),
  removeTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
  restoreTask: (task, index) =>
    set((s) => {
      const next = [...s.tasks];
      next.splice(Math.min(index, next.length), 0, task);
      return { tasks: next };
    }),
  setTaskSubtasks: (id, subtasks) =>
    set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, subtasks } : t)) })),
  toggleSubtask: (taskId, subtaskId) =>
    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: (t.subtasks ?? []).map((st) =>
                st.id === subtaskId ? { ...st, done: !st.done } : st
              ),
            }
          : t
      ),
    })),

  focusTaskId: null,
  focusEndsAt: null,
  startFocusTask: (id, minutes) =>
    set({ focusTaskId: id, focusEndsAt: Date.now() + minutes * 60000 }),
  extendFocusTimer: (minutes) =>
    set((s) => ({
      focusEndsAt: Math.max(Date.now(), s.focusEndsAt ?? Date.now()) + minutes * 60000,
    })),
  stopFocus: () => set({ focusTaskId: null, focusEndsAt: null }),
});
