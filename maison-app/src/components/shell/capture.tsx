"use client";

import { useMemo, useState } from "react";
import { useStore, type SuggestionType } from "@/lib/store";
import { localClassify } from "@/lib/classify";
import { parseCapture } from "@/lib/parse-capture";
import { useSpeechRecognition } from "@/lib/use-speech-recognition";
import { useUndoStore } from "@/lib/undo-toast";
import { haptics } from "@/lib/haptics";
import { addDays, dateKey, relativeDay } from "@/lib/dates";
import { Button, Dialog } from "@/components/ui";
import { Mic, Square } from "lucide-react";

type Kind = "task" | "event" | "note";

const KINDS: { value: Kind; label: string }[] = [
  { value: "task", label: "Görev" },
  { value: "event", label: "Etkinlik" },
  { value: "note", label: "Not" },
];

function guessKind(text: string, hasTime: boolean): Kind {
  if (hasTime) return "event";
  const { type } = localClassify(text);
  if (type === "calendar") return "event";
  if (type === "idea" || type === "mood") return "note";
  return "task";
}

const chip = (active: boolean) =>
  `min-h-11 rounded-full border px-4 text-[15px] font-medium transition-colors ${
    active ? "border-chalk bg-chalk text-white" : "border-rule-strong bg-sheet text-ink hover:border-ink"
  }`;

// The note is saved the moment it is sent; the category arrives afterwards.
// A slow or failed AI call can delay a label but never lose the text.
async function categorise(id: string, text: string) {
  try {
    const res = await fetch("/api/classify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) return;
    const { type } = (await res.json()) as { type?: SuggestionType };
    if (type) useStore.getState().updateNote(id, { type });
  } catch {
    // keeps the local category
  }
}

export function Capture() {
  const close = () => useStore.getState().setCaptureOpen(false);
  const view = useStore((s) => s.currentView);
  const selectedDate = useStore((s) => s.selectedDate);
  const projectId = useStore((s) => s.openProjectId);
  const showUndo = useUndoStore((s) => s.show);

  const [text, setText] = useState("");
  const [pickedKind, setPickedKind] = useState<Kind | null>(null);
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [pickedTime, setPickedTime] = useState<string | null>(null);
  const { isSupported, listening, start, stop } = useSpeechRecognition(setText);

  const today = dateKey();
  const parsed = useMemo(() => parseCapture(text), [text]);
  const kind = pickedKind ?? guessKind(text, Boolean(parsed.time));
  const contextDate = view === "today" || view === "calendar" ? selectedDate : today;
  const date = pickedDate ?? parsed.date ?? (kind === "task" && projectId ? "" : contextDate);
  const time = pickedTime ?? parsed.time ?? "";

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (listening) stop();
    haptics.success();
    const store = useStore.getState();
    if (kind === "task") {
      const id = store.addTask(parsed.text, {
        dueDate: date || undefined,
        projectId: projectId ?? undefined,
      });
      showUndo(date ? `Görev eklendi: ${relativeDay(date)}` : "Görev eklendi", () => store.removeTask(id));
    } else if (kind === "event") {
      const day = date || today;
      const id = store.addCalendarEvent(day, parsed.text, time || undefined);
      showUndo(`Etkinlik eklendi: ${relativeDay(day)}`, () => store.removeCalendarEvent(id));
    } else {
      const content = text.trim();
      const id = store.addNote(content, localClassify(content).type);
      void categorise(id, content);
      showUndo("Not kaydedildi", () => store.removeNote(id));
    }
    close();
  };

  const dates = [
    { value: today, label: "Bugün" },
    { value: addDays(today, 1), label: "Yarın" },
    ...(kind === "task" ? [{ value: "", label: "Tarihsiz" }] : []),
  ];

  return (
    <Dialog title="Ekle" onClose={close}>
      <form onSubmit={save}>
        <div className="relative">
          <textarea
            autoFocus
            aria-label="Ne eklemek istiyorsun?"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) save(e);
            }}
            rows={3}
            placeholder={listening ? "Dinliyorum…" : "Yarın 14:30 dişçi"}
            className={`field resize-none text-[18px] ${isSupported ? "pr-14" : ""}`}
          />
          {isSupported && (
            <button
              type="button"
              onClick={() => (listening ? stop() : start(text))}
              aria-label={listening ? "Dinlemeyi durdur" : "Sesle yaz"}
              className={`absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center rounded-control ${
                listening ? "bg-danger text-white" : "text-ink-2 hover:bg-sunk"
              }`}
            >
              {listening ? <Square size={17} /> : <Mic size={20} />}
            </button>
          )}
        </div>

        <div role="group" aria-label="Tür" className="mt-3 flex gap-2">
          {KINDS.map((k) => (
            <button key={k.value} type="button" aria-pressed={kind === k.value} onClick={() => setPickedKind(k.value)} className={chip(kind === k.value)}>
              {k.label}
            </button>
          ))}
        </div>

        {kind !== "note" && (
          <div role="group" aria-label="Tarih" className="mt-4 flex flex-wrap items-center gap-2 border-t border-rule pt-4">
            {dates.map((d) => (
              <button key={d.label} type="button" aria-pressed={date === d.value} onClick={() => setPickedDate(d.value)} className={chip(date === d.value)}>
                {d.label}
              </button>
            ))}
            <input
              type="date"
              aria-label="Tarih seç"
              value={date}
              onChange={(e) => setPickedDate(e.target.value)}
              className="field !w-auto"
            />
            {kind === "event" && (
              <label className="flex items-center gap-2 text-[15px] font-medium">
                Saat
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setPickedTime(e.target.value)}
                  className="field !w-auto"
                />
              </label>
            )}
          </div>
        )}

        <Button type="submit" variant="primary" disabled={!text.trim()} className="mt-5 min-h-12 w-full">
          {KINDS.find((k) => k.value === kind)!.label} ekle
        </Button>
      </form>
    </Dialog>
  );
}
