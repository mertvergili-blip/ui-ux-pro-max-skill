"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { useSaveStatus } from "@/lib/save-status";
import { hasPendingWrite } from "@/lib/db-storage";
import { dateKey } from "@/lib/dates";
import { useHashRoute } from "@/lib/use-hash-route";
import { IntroScreen } from "@/components/intro/intro-screen";
import { BottomNav, SaveError, Sidebar } from "@/components/shell/nav";
import { Capture } from "@/components/shell/capture";
import { Search } from "@/components/shell/search";
import { Toasts } from "@/components/shell/toasts";
import { FocusTimer } from "@/components/shell/focus-timer";
import { TodayView } from "@/components/today/today-view";
import { CalendarView } from "@/components/calendar/calendar-view";
import { ProjectsView } from "@/components/projects/projects-view";
import { JournalView } from "@/components/journal/journal-view";
import { DiscoverView } from "@/components/discover/discover-view";
import { SettingsView } from "@/components/settings/settings-view";
import { Button } from "@/components/ui";

const VIEWS = {
  today: TodayView,
  calendar: CalendarView,
  projects: ProjectsView,
  journal: JournalView,
  discover: DiscoverView,
  settings: SettingsView,
};

const STALE_MS = 60_000;

function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useStore.getState();
      if (s.captureOpen || s.searchOpen || document.querySelector("dialog[open]")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        s.setSearchOpen(true);
        return;
      }
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || el.closest("input, textarea, select")) return;
      if (e.key === "/") {
        e.preventDefault();
        s.setSearchOpen(true);
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        s.setCaptureOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

// Coming back to an app left open on another device or overnight: pick up
// what changed elsewhere, and move on to the new day.
function useFreshOnReturn() {
  useEffect(() => {
    let hiddenAt = 0;
    let day = dateKey();
    const onChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      if (dateKey() !== day) {
        day = dateKey();
        useStore.getState().setSelectedDate(day);
      }
      if (Date.now() - hiddenAt > STALE_MS && !hasPendingWrite()) void useStore.persist.rehydrate();
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
}

function App() {
  const view = useStore((s) => s.currentView);
  const captureOpen = useStore((s) => s.captureOpen);
  const searchOpen = useStore((s) => s.searchOpen);
  useHashRoute();
  useShortcuts();
  useFreshOnReturn();
  const View = VIEWS[view];

  return (
    <div className="flex">
      <Sidebar />
      <main className="mx-auto min-w-0 max-w-[1240px] flex-1 px-4 pb-[calc(var(--nav-h)+72px)] lg:px-10">
        <SaveError />
        <FocusTimer />
        <div key={view} className="settle">
          <View />
        </div>
      </main>
      <BottomNav />
      <Toasts />
      {captureOpen && <Capture />}
      {searchOpen && <Search />}
    </div>
  );
}

export default function Home() {
  const load = useSaveStatus((s) => s.load);
  const introVisible = useStore((s) => s.introVisible);

  return (
    <>
      <IntroScreen />
      {!introVisible && load === "ready" && <App />}
      {!introVisible && load === "loading" && (
        <p role="status" className="flex min-h-dvh items-center justify-center text-ink-2">Yükleniyor…</p>
      )}
      {!introVisible && load === "failed" && (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
          <h1 className="text-[22px] font-semibold">Kayıtlarına ulaşılamadı</h1>
          <p className="text-ink-2">Verilerin sunucuda duruyor. Bağlantını kontrol edip tekrar dene.</p>
          <Button variant="primary" onClick={() => window.location.reload()}>Tekrar dene</Button>
        </main>
      )}
    </>
  );
}
