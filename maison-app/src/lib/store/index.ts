"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { dbStorage, setBaseline } from "../db-storage";

import { createShellSlice, type ShellSlice } from "./shell-slice";
import { createTasksSlice, type TasksSlice } from "./tasks-slice";
import { createJournalSlice, type JournalSlice } from "./journal-slice";
import { createCollectionsSlice, type CollectionsSlice } from "./collections-slice";
import { createMaterialsSlice, type MaterialsSlice } from "./materials-slice";
import { createCalendarSlice, type CalendarSlice } from "./calendar-slice";
import { createRunwaySlice, type RunwaySlice } from "./runway-slice";
import { createNotesSlice, type NotesSlice } from "./notes-slice";
import { createMiscSlice, type MiscSlice } from "./misc-slice";
import { migrate } from "./migrate";
import { useSaveStatus } from "../save-status";

export { selectEntry } from "./journal-slice";
export { eventKey, byTime } from "./calendar-slice";
export { MOOD_LABEL, MOOD_COLOR } from "./types";
export type * from "./types";

export interface MaisonStore
  extends ShellSlice,
    TasksSlice,
    JournalSlice,
    CollectionsSlice,
    MaterialsSlice,
    CalendarSlice,
    RunwaySlice,
    NotesSlice,
    MiscSlice {}

const VERSION = 1;

const partialize = (s: MaisonStore) => ({
  tasks: s.tasks,
  notes: s.notes,
  journalEntries: s.journalEntries,
  streak: s.streak,
  bestStreak: s.bestStreak,
  materials: s.materials,
  iterationLogs: s.iterationLogs,
  projectNotes: s.projectNotes,
  completedCapsuleIds: s.completedCapsuleIds,
  quarterlyReviewText: s.quarterlyReviewText,
  quarterlyReviewGeneratedAt: s.quarterlyReviewGeneratedAt,
  collections: s.collections,
  calendarEvents: s.calendarEvents,
  runwayPhotos: s.runwayPhotos,
  focusTaskId: s.focusTaskId,
  focusEndsAt: s.focusEndsAt,
});

export const useStore = create<MaisonStore>()(
  persist(
    (...a) => ({
      ...createShellSlice(...a),
      ...createTasksSlice(...a),
      ...createJournalSlice(...a),
      ...createCollectionsSlice(...a),
      ...createMaterialsSlice(...a),
      ...createCalendarSlice(...a),
      ...createRunwaySlice(...a),
      ...createNotesSlice(...a),
      ...createMiscSlice(...a),
    }),
    {
      name: "maison-storage",
      version: VERSION,
      storage: createJSONStorage(() => dbStorage),
      migrate,
      partialize,
      onRehydrateStorage: () => (state, error) => {
        // Postgres reorders JSON keys, so the loaded text never equals what
        // we would write. Record our own form or opening the app would
        // count as an edit.
        if (state) setBaseline(JSON.stringify({ state: partialize(state), version: VERSION }));
        useSaveStatus.getState().setLoad(error ? "failed" : "ready");
      },
    }
  )
);
