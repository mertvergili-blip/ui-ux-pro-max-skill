"use client";

import { BookOpen, CalendarDays, Compass, Folder, Search, Settings, CircleCheck } from "lucide-react";
import { useStore, type ViewName } from "@/lib/store";
import { useSaveStatus } from "@/lib/save-status";
import { flushPendingWrite } from "@/lib/db-storage";

type Icon = typeof Folder;

const VIEWS: { view: ViewName; label: string; icon: Icon }[] = [
  { view: "today", label: "Bugün", icon: CircleCheck },
  { view: "calendar", label: "Takvim", icon: CalendarDays },
  { view: "projects", label: "Projeler", icon: Folder },
  { view: "journal", label: "Günlük", icon: BookOpen },
  { view: "discover", label: "Keşfet", icon: Compass },
];

// Saving is expected to work, so only a failure is worth a word.
export function SaveError() {
  const status = useSaveStatus((s) => s.status);
  if (status !== "error") return null;
  return (
    <div role="alert" style={{ background: "var(--raised)" }} className="sheet sticky top-14 z-30 mb-4 mt-2 flex items-center gap-3 pl-4 pr-2 shadow-[0_4px_20px_rgb(0_0_0/0.18)]">
      <p className="min-w-0 flex-1 py-2.5 text-[15px]">Son değişiklikler kaydedilemedi.</p>
      <button type="button" onClick={() => void flushPendingWrite()} className="min-h-11 px-2 font-semibold">
        Tekrar dene
      </button>
    </div>
  );
}

export function Sidebar() {
  const current = useStore((s) => s.currentView);
  const setView = useStore((s) => s.setView);
  const setSearchOpen = useStore((s) => s.setSearchOpen);

  const item = (view: ViewName, label: string, IconEl: Icon) => (
    <button
      key={view}
      type="button"
      onClick={() => setView(view)}
      aria-current={current === view ? "page" : undefined}
      className={`flex min-h-9 w-full items-center gap-2.5 rounded-[8px] px-2.5 text-[15px] ${
        current === view ? "bg-sunk font-semibold" : ""
      }`}
    >
      <IconEl size={18} strokeWidth={1.9} className="text-tint" />
      {label}
    </button>
  );

  return (
    <aside className="sticky top-0 hidden h-dvh w-[240px] shrink-0 flex-col border-r border-rule bg-(--sidebar) px-3 py-4 lg:flex">
      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        title="Kısayol: /"
        className="mb-4 flex min-h-9 items-center gap-2 rounded-[8px] bg-sunk px-2.5 text-[15px] text-ink-2"
      >
        <Search size={16} /> Ara
      </button>
      <nav aria-label="Ana gezinme" className="flex flex-col gap-0.5">
        {VIEWS.map((v) => item(v.view, v.label, v.icon))}
      </nav>
      <div className="mt-auto">{item("settings", "Ayarlar", Settings)}</div>
    </aside>
  );
}

export function BottomNav() {
  const current = useStore((s) => s.currentView);
  const setView = useStore((s) => s.setView);
  return (
    <nav
      aria-label="Alt gezinme"
      className="bar fixed inset-x-0 bottom-0 z-20 flex h-[var(--nav-h)] items-start shadow-[0_-0.5px_0_var(--separator)] lg:hidden"
    >
      {VIEWS.map(({ view, label, icon: IconEl }) => (
        <button
          key={view}
          type="button"
          onClick={() => {
            if (current === view) window.scrollTo({ top: 0, behavior: "smooth" });
            setView(view);
          }}
          aria-current={current === view ? "page" : undefined}
          className={`flex h-[52px] flex-1 flex-col items-center justify-center gap-[3px] text-[11px] font-medium tracking-normal ${
            current === view ? "text-tint" : "text-ink-3"
          }`}
        >
          <IconEl size={24} strokeWidth={current === view ? 2.1 : 1.7} />
          {label}
        </button>
      ))}
    </nav>
  );
}
