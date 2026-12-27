"use client";

import { BookOpen, CalendarDays, Compass, Folder, Plus, Search, Settings, CircleCheck } from "lucide-react";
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
    <div role="alert" className="sticky top-16 z-30 mb-4 mt-2 flex items-center gap-3 rounded-full bg-white pl-5 pr-3 text-black">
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
      className={`flex min-h-11 w-full items-center gap-3 rounded-full px-4 text-[16px] transition-colors ${
        current === view ? "bg-white font-semibold text-black" : "text-ink-2 hover:text-ink"
      }`}
    >
      <IconEl size={19} strokeWidth={1.9} />
      {label}
    </button>
  );

  return (
    <aside className="sticky top-0 hidden h-dvh w-[232px] shrink-0 flex-col px-4 py-5 lg:flex">
      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        title="Kısayol: /"
        className="mb-6 flex min-h-11 items-center gap-3 rounded-full bg-white/10 px-4 text-[16px] text-ink-2"
      >
        <Search size={18} /> Ara
      </button>
      <nav aria-label="Ana gezinme" className="flex flex-col gap-1">
        {VIEWS.map((v) => item(v.view, v.label, v.icon))}
      </nav>
      <div className="mt-auto">{item("settings", "Ayarlar", Settings)}</div>
    </aside>
  );
}

// Only the buttons take taps; the gap around them passes through to the page.
export function BottomNav() {
  const current = useStore((s) => s.currentView);
  const setView = useStore((s) => s.setView);
  const setCaptureOpen = useStore((s) => s.setCaptureOpen);
  const index = VIEWS.findIndex((v) => v.view === current);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex h-[calc(var(--nav-h)+36px)] items-end justify-center gap-2.5 bg-gradient-to-t from-black from-40% to-transparent px-4 pb-[calc(12px+env(safe-area-inset-bottom))] lg:hidden">
      <nav aria-label="Alt gezinme" className="glass pointer-events-auto relative flex rounded-full p-1.5">
        <span
          aria-hidden
          className={`absolute left-1.5 top-1.5 h-12 w-[clamp(44px,13vw,52px)] rounded-full bg-white transition-[transform,opacity] duration-[420ms] ease-(--spring) ${index < 0 ? "opacity-0" : ""}`}
          style={{ transform: `translateX(${Math.max(0, index) * 100}%)` }}
        />
        {VIEWS.map(({ view, label, icon: IconEl }) => (
          <button
            key={view}
            type="button"
            aria-label={label}
            onClick={() => {
              if (current === view) window.scrollTo({ top: 0, behavior: "smooth" });
              setView(view);
            }}
            aria-current={current === view ? "page" : undefined}
            className={`relative flex h-12 w-[clamp(44px,13vw,52px)] items-center justify-center rounded-full transition-colors ${
              current === view ? "text-black" : "text-ink-2"
            }`}
          >
            <IconEl size={21} strokeWidth={1.9} />
          </button>
        ))}
      </nav>
      <button
        type="button"
        aria-label="Ekle"
        onClick={() => setCaptureOpen(true)}
        className="pointer-events-auto flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full bg-tint text-black shadow-[inset_0_1px_0.5px_rgb(255_255_255/0.8),0_12px_32px_rgb(0_0_0/0.5)] transition-transform duration-200 active:scale-92"
      >
        <Plus size={26} strokeWidth={2.2} />
      </button>
    </div>
  );
}
