"use client";

import { BookOpen, CalendarDays, Compass, FolderOpen, Plus, Search, Settings, Sun } from "lucide-react";
import { useStore, type ViewName } from "@/lib/store";
import { useSaveStatus } from "@/lib/save-status";
import { flushPendingWrite } from "@/lib/db-storage";
import { Button, IconButton } from "@/components/ui";

const VIEWS: { view: ViewName; label: string; icon: typeof Sun }[] = [
  { view: "today", label: "Bugün", icon: Sun },
  { view: "calendar", label: "Takvim", icon: CalendarDays },
  { view: "projects", label: "Projeler", icon: FolderOpen },
  { view: "journal", label: "Günlük", icon: BookOpen },
  { view: "discover", label: "Keşfet", icon: Compass },
];

function SaveState() {
  const status = useSaveStatus((s) => s.status);
  if (status === "error") {
    return (
      <button
        type="button"
        onClick={() => void flushPendingWrite()}
        className="min-h-11 rounded-control px-2 text-left text-[14px] font-medium text-danger hover:bg-danger/10"
      >
        Kaydedilemedi. Tekrar dene
      </button>
    );
  }
  return (
    <span role="status" className="px-2 text-[14px] text-ink-3">
      {status === "saving" ? "Kaydediliyor…" : status === "saved" ? "Kaydedildi" : ""}
    </span>
  );
}

export function Sidebar() {
  const current = useStore((s) => s.currentView);
  const setView = useStore((s) => s.setView);
  const setCaptureOpen = useStore((s) => s.setCaptureOpen);
  const setSearchOpen = useStore((s) => s.setSearchOpen);

  const item = (view: ViewName, label: string, Icon: typeof Sun) => (
    <button
      key={view}
      type="button"
      onClick={() => setView(view)}
      aria-current={current === view ? "page" : undefined}
      className={`flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-[16px] font-medium transition-colors ${
        current === view ? "bg-sheet text-ink shadow-[0_0_0_1px_var(--color-rule)]" : "text-ink-2 hover:bg-sunk hover:text-ink"
      }`}
    >
      <Icon size={20} strokeWidth={1.8} className={current === view ? "text-chalk" : ""} />
      {label}
    </button>
  );

  return (
    <aside className="sticky top-0 hidden h-dvh w-[232px] shrink-0 flex-col border-r border-rule px-4 py-6 lg:flex">
      <p className="mb-6 px-3 font-serif text-[30px] italic leading-none">Maison</p>
      <Button variant="primary" onClick={() => setCaptureOpen(true)} title="Kısayol: N" className="mb-2 w-full">
        <Plus size={19} /> Ekle
      </Button>
      <Button onClick={() => setSearchOpen(true)} title="Kısayol: /" className="mb-6 w-full">
        <Search size={17} /> Ara
      </Button>
      <nav aria-label="Ana gezinme" className="flex flex-col gap-1">
        {VIEWS.map((v) => item(v.view, v.label, v.icon))}
      </nav>
      <div className="mt-auto flex flex-col gap-2">
        <SaveState />
        {item("settings", "Ayarlar", Settings)}
      </div>
    </aside>
  );
}

export function MobileHeader() {
  const setView = useStore((s) => s.setView);
  const setSearchOpen = useStore((s) => s.setSearchOpen);
  return (
    <div className="mb-3 flex items-center justify-between pt-[max(0.5rem,env(safe-area-inset-top))] lg:hidden">
      <p className="font-serif text-[26px] italic leading-none">Maison</p>
      <div className="-mr-2 flex items-center">
        <SaveState />
        <IconButton label="Ara" onClick={() => setSearchOpen(true)}>
          <Search size={21} />
        </IconButton>
        <IconButton label="Ayarlar" onClick={() => setView("settings")}>
          <Settings size={21} />
        </IconButton>
      </div>
    </div>
  );
}

export function BottomNav() {
  const current = useStore((s) => s.currentView);
  const setView = useStore((s) => s.setView);
  const setCaptureOpen = useStore((s) => s.setCaptureOpen);
  return (
    <>
      <button
        type="button"
        onClick={() => setCaptureOpen(true)}
        aria-label="Ekle"
        className="fixed bottom-[calc(var(--nav-h)+14px)] right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-chalk text-white shadow-[0_6px_18px_rgb(31_63_208/0.35)] active:bg-chalk-deep lg:hidden"
      >
        <Plus size={26} />
      </button>
      <nav
        aria-label="Alt gezinme"
        className="fixed inset-x-0 bottom-0 z-20 flex h-[var(--nav-h)] items-start border-t border-rule bg-sheet pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {VIEWS.map(({ view, label, icon: Icon }) => (
          <button
            key={view}
            type="button"
            onClick={() => setView(view)}
            aria-current={current === view ? "page" : undefined}
            className={`flex h-[60px] flex-1 flex-col items-center justify-center gap-0.5 text-[12px] font-medium ${
              current === view ? "text-chalk" : "text-ink-3"
            }`}
          >
            <Icon size={22} strokeWidth={current === view ? 2.2 : 1.7} />
            {label}
          </button>
        ))}
      </nav>
    </>
  );
}
