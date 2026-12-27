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
    <div className="rise flex items-center rounded-full bg-[#2c2c2e] pl-5 pr-2 text-[15px] text-white shadow-[0_8px_28px_rgb(0_0_0/0.28)]">
      <span className="min-w-0 truncate">{label}</span>
      <button type="button" onClick={() => runUndo(id)} className="min-h-11 shrink-0 px-3 font-semibold text-[#409cff]">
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
      className="pointer-events-none fixed inset-x-4 bottom-[calc(var(--nav-h)+14px)] z-30 flex justify-center *:pointer-events-auto *:max-w-full"
    >
      {queue.slice(-1).map((p) => (
        <Toast key={p.id} id={p.id} label={p.label} />
      ))}
    </div>
  );
}
