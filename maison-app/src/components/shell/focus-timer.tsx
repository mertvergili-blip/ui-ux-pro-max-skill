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
      className="mt-2 flex items-center gap-x-3 rounded-[22px] bg-[#1c1c1e] py-1.5 pl-5 pr-1 text-white"
    >
      <span className="text-[24px] font-semibold tabular-nums leading-none text-[#ff9f0a]">{left ? clock : "Süre doldu"}</span>
      <span className="min-w-0 flex-1 truncate text-[15px] text-white/80">{task.text}</span>
      <div className="flex items-center">
        <button type="button" onClick={() => extendFocusTimer(5)} className="min-h-11 px-2 text-[15px] font-semibold active:opacity-50">
          +5 dk
        </button>
        <button
          type="button"
          onClick={() => {
            toggleTask(task.id);
            stopFocus();
          }}
          className="min-h-11 px-2 text-[15px] font-semibold active:opacity-50"
        >
          Bitti
        </button>
        <IconButton label="Sayacı kapat" onClick={stopFocus} className="!text-white/70">
          <X size={19} />
        </IconButton>
      </div>
    </section>
  );
}
