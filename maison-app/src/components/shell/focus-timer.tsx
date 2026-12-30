"use client";

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button, IconButton } from "@/components/ui";
import { Countdown, glow } from "@/components/gauge";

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
  const clock = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;

  return (
    <section aria-label="Odak sayacı" className="glow alive mt-3 p-5" style={glow("var(--color-rose)")}>
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 pt-2.5 text-[17px] font-medium leading-snug">{task.text}</p>
        <IconButton label="Sayacı kapat" onClick={stopFocus} className="bg-black/35"><X size={19} /></IconButton>
      </div>
      <div className="pt-4"><Countdown seconds={left} text={clock} /></div>
      <div className="mt-5 flex items-center justify-between gap-2.5">
        <Button onClick={() => extendFocusTimer(5)}>+5 dk</Button>
        {left === 0 && <p role="status" className="text-[15px]">Süre doldu</p>}
        <Button
          variant="primary"
          onClick={() => {
            toggleTask(task.id);
            stopFocus();
          }}
        >
          <Check size={18} strokeWidth={2.6} /> Bitti
        </Button>
      </div>
    </section>
  );
}
