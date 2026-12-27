"use client";

import { Trash2 } from "lucide-react";
import { useStore, type CalendarEvent } from "@/lib/store";
import { useUndoStore } from "@/lib/undo-toast";
import { IconButton } from "@/components/ui";

export function DayEvents({ events }: { events: CalendarEvent[] }) {
  const { removeCalendarEvent, restoreCalendarEvent } = useStore.getState();
  const showUndo = useUndoStore((s) => s.show);
  return (
    <ul className="sheet">
      {events.map((e) => (
        <li key={e.id} className="ml-5 flex min-h-12 items-center gap-3 border-b border-rule last:border-0">
          <span aria-hidden className="h-6 w-[3px] shrink-0 rounded-full bg-[#6f93ff]" />
          <span className="min-w-0 flex-1 py-2.5">{e.text}</span>
          <span className="shrink-0 text-[15px] tabular-nums text-ink-2">{e.time ?? "tüm gün"}</span>
          <IconButton
            label={`${e.text} etkinliğini sil`}
            onClick={() => {
              removeCalendarEvent(e.id);
              showUndo("Etkinlik silindi", () => restoreCalendarEvent(e));
            }}
          >
            <Trash2 size={18} strokeWidth={1.7} className="text-ink-3" />
          </IconButton>
        </li>
      ))}
    </ul>
  );
}
