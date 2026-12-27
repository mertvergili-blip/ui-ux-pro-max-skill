import type { StateCreator } from "zustand";
import type { MaisonStore } from "./index";
import type { JournalDay } from "./types";
import { selectCurrentStreak, selectBestStreak } from "../streak";

export interface JournalSlice {
  journalEntries: JournalDay[];
  setJournalDay: (date: string, patch: Partial<Omit<JournalDay, "date">>) => void;

  // Stored for the evening notification, which reads it on the server.
  streak: number;
  bestStreak: number;

  quarterlyReviewText: string | null;
  quarterlyReviewGeneratedAt: number | null;
  setQuarterlyReview: (text: string) => void;
}

export function selectEntry(entries: JournalDay[], date: string): JournalDay {
  return entries.find((e) => e.date === date) ?? { date, mood: null, reflection: "" };
}

export const createJournalSlice: StateCreator<MaisonStore, [], [], JournalSlice> = (set) => ({
  journalEntries: [],
  setJournalDay: (date, patch) =>
    set((s) => {
      const journalEntries = [
        ...s.journalEntries.filter((e) => e.date !== date),
        { ...selectEntry(s.journalEntries, date), ...patch },
      ]
        .filter((e) => e.mood || e.reflection.trim())
        .sort((a, b) => (a.date < b.date ? -1 : 1));
      return {
        journalEntries,
        streak: selectCurrentStreak(journalEntries),
        bestStreak: selectBestStreak(journalEntries, s.bestStreak),
      };
    }),

  streak: 0,
  bestStreak: 0,

  quarterlyReviewText: null,
  quarterlyReviewGeneratedAt: null,
  setQuarterlyReview: (text) =>
    set({ quarterlyReviewText: text, quarterlyReviewGeneratedAt: Date.now() }),
});
