"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useStore } from "@/lib/store";
import { IconButton } from "@/components/ui";

export function FocusTimer() {
  const task = useStore((s) => s.tasks.find((t) => t.id === s.focusTaskId));
  const endsAt = useStore((s) => s.focusEndsAt);
  const { toggleTask, extendFocusTimer, stopFocus } = useStore.getState();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(interval);
  }, []);

  if (!task || task.done || !endsAt) return null;
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  return (
    <section
      aria-label="Odak sayacı"
      className="sticky top-[max(0.5rem,env(safe-area-inset-top))] z-10 mb-5 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-card bg-ink py-2 pl-5 pr-2 text-white"
    >
      <span className="text-[28px] font-semibold tabular-nums leading-none">{left ? clock : "Süre doldu"}</span>
      <span className="min-w-0 flex-1 truncate text-[15px] text-white/80">{task.text}</span>
      <div className="flex items-center">
        <button type="button" onClick={() => extendFocusTimer(5)} className="min-h-11 rounded-control px-3 text-[15px] font-semibold hover:bg-white/10">
          +5 dk
        </button>
        <button
          type="button"
          onClick={() => {
            toggleTask(task.id);
            stopFocus();
          }}
          className="min-h-11 rounded-control px-3 text-[15px] font-semibold hover:bg-white/10"
        >
          Bitti
        </button>
        <IconButton label="Sayacı kapat" onClick={stopFocus} className="text-white hover:bg-white/10 hover:text-white">
          <X size={19} />
        </IconButton>
      </div>
    </section>
  );
}
