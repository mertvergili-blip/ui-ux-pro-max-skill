"use client";

import { useEffect } from "react";
import { useStore, type ViewName } from "./store";

const PATHS: Record<ViewName, string> = {
  today: "bugun",
  calendar: "takvim",
  projects: "projeler",
  journal: "gunluk",
  discover: "kesfet",
  settings: "ayarlar",
};

function apply() {
  const [path, id] = window.location.hash.slice(1).split("/");
  const view = (Object.keys(PATHS) as ViewName[]).find((v) => PATHS[v] === path) ?? "today";
  const s = useStore.getState();
  if (view === "projects" && id) {
    if (s.openProjectId !== id) s.openProject(id);
  } else if (s.currentView !== view || s.openProjectId) {
    s.setView(view);
  }
}

// Keeps the browser's back button, reload and bookmarks working across
// what is otherwise a single page.
export function useHashRoute() {
  const view = useStore((s) => s.currentView);
  const project = useStore((s) => s.openProjectId);

  useEffect(() => {
    apply();
    window.addEventListener("popstate", apply);
    return () => window.removeEventListener("popstate", apply);
  }, []);

  useEffect(() => {
    // The first run sees the store's default, not where apply() just went.
    const s = useStore.getState();
    const hash = `#${PATHS[s.currentView]}${s.openProjectId ? `/${s.openProjectId}` : ""}`;
    if (window.location.hash === hash) return;
    if (window.location.hash) window.history.pushState(null, "", hash);
    else window.history.replaceState(null, "", hash);
    window.scrollTo(0, 0);
  }, [view, project]);
}
