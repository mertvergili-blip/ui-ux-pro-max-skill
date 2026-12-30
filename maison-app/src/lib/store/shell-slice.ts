import type { StateCreator } from "zustand";
import type { MaisonStore } from "./index";
import type { JournalTab, ProjectsTab, ViewName } from "./types";
import { markIntroSeen } from "../intro-seen";
import { dateKey } from "../dates";

export interface ShellSlice {
  currentView: ViewName;
  setView: (view: ViewName) => void;
  projectsTab: ProjectsTab;
  setProjectsTab: (tab: ProjectsTab) => void;
  journalTab: JournalTab;
  setJournalTab: (tab: JournalTab) => void;
  openProjectId: string | null;
  openProject: (id: string | null) => void;

  // Shared by the week tape on Bugün and the month grid on Takvim, so
  // moving between them keeps the same day in hand.
  selectedDate: string;
  setSelectedDate: (date: string) => void;

  captureOpen: boolean;
  setCaptureOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;

  introVisible: boolean;
  dismissIntro: () => void;
}

export const createShellSlice: StateCreator<MaisonStore, [], [], ShellSlice> = (set) => ({
  currentView: "today",
  setView: (view) => set({ currentView: view, openProjectId: null }),
  projectsTab: "projects",
  setProjectsTab: (projectsTab) => set({ projectsTab, openProjectId: null }),
  journalTab: "journal",
  setJournalTab: (journalTab) => set({ journalTab }),
  openProjectId: null,
  openProject: (id) =>
    set(id ? { openProjectId: id, currentView: "projects", projectsTab: "projects" } : { openProjectId: null }),

  selectedDate: dateKey(),
  setSelectedDate: (selectedDate) => set({ selectedDate }),

  captureOpen: false,
  setCaptureOpen: (captureOpen) => set({ captureOpen }),
  searchOpen: false,
  setSearchOpen: (searchOpen) => set({ searchOpen }),

  introVisible: true,
  dismissIntro: () => {
    markIntroSeen();
    set({ introVisible: false });
  },
});
