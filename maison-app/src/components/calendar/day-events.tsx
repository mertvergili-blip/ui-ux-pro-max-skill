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
        <li key={e.id} className="flex min-h-[52px] items-center gap-3 border-b border-rule pl-4 pr-1 last:border-0">
          <span className="w-12 shrink-0 text-[15px] font-semibold tabular-nums">{e.time ?? "Gün"}</span>
          <span className="min-w-0 flex-1 py-2">{e.text}</span>
          <IconButton
            label={`${e.text} etkinliğini sil`}
            onClick={() => {
              removeCalendarEvent(e.id);
              showUndo("Etkinlik silindi", () => restoreCalendarEvent(e));
            }}
          >
            <Trash2 size={18} />
          </IconButton>
        </li>
      ))}
    </ul>
  );
}
