"use client";

import { useEffect } from "react";
import { useUndoStore } from "@/lib/undo-toast";

function Toast({ id, label }: { id: number; label: string }) {
  const dismiss = useUndoStore((s) => s.dismiss);
  const runUndo = useUndoStore((s) => s.runUndo);
  useEffect(() => {
    const timer = setTimeout(() => dismiss(id), 6000);
    return () => clearTimeout(timer);
  }, [id, dismiss]);

  return (
    <div className="rise flex items-center gap-2 rounded-control bg-ink py-1 pl-4 pr-1 text-[15px] text-white shadow-lg">
      <span className="min-w-0 truncate">{label}</span>
      <button
        type="button"
        onClick={() => runUndo(id)}
        className="min-h-11 shrink-0 rounded-[8px] px-3 font-semibold text-[#b9c6ff] hover:bg-white/10"
      >
        Geri al
      </button>
    </div>
  );
}

export function Toasts() {
  const queue = useUndoStore((s) => s.queue);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-[calc(var(--nav-h)+16px)] left-4 right-[88px] z-30 flex flex-col items-start gap-2 *:pointer-events-auto *:max-w-full lg:left-1/2 lg:right-auto lg:-translate-x-1/2"
    >
      {queue.slice(-2).map((p) => (
        <Toast key={p.id} id={p.id} label={p.label} />
      ))}
    </div>
  );
}
