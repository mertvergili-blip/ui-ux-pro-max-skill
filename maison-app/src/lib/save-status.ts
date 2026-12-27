"use client";

import { create } from "zustand";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

interface SaveStatusStore {
  status: SaveStatus;
  lastSavedAt: number | null;
  setStatus: (status: SaveStatus) => void;
  load: "loading" | "ready" | "failed";
  setLoad: (load: "loading" | "ready" | "failed") => void;
}

// Not persisted — this reflects the health of the *current* session's
// writes, not something to remember across reloads.
export const useSaveStatus = create<SaveStatusStore>((set) => ({
  status: "idle",
  lastSavedAt: null,
  load: "loading",
  setLoad: (load) => set({ load }),
  setStatus: (status) =>
    set((s) => ({
      status,
      lastSavedAt: status === "saved" ? Date.now() : s.lastSavedAt,
    })),
}));
