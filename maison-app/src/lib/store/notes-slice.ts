import type { StateCreator } from "zustand";
import type { MaisonStore } from "./index";
import type { AiNote, SuggestionType } from "./types";
import { uid } from "../uid";

export interface NotesSlice {
  notes: AiNote[];
  addNote: (content: string, type?: SuggestionType) => string;
  updateNote: (id: string, patch: Partial<Pick<AiNote, "content" | "type">>) => void;
  removeNote: (id: string) => void;
  restoreNote: (note: AiNote) => void;
}

export const createNotesSlice: StateCreator<MaisonStore, [], [], NotesSlice> = (set) => ({
  notes: [],
  addNote: (content, type = "note") => {
    const id = uid("n");
    set((s) => ({ notes: [...s.notes, { id, type, content, createdAt: Date.now() }] }));
    return id;
  },
  updateNote: (id, patch) =>
    set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)) })),
  removeNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),
  restoreNote: (note) =>
    set((s) => ({ notes: [...s.notes, note].sort((a, b) => a.createdAt - b.createdAt) })),
});
