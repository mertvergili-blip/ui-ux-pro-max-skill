"use client";

import { useMemo, useState } from "react";
import { useStore, type SuggestionType } from "@/lib/store";
import { localClassify } from "@/lib/classify";
import { parseCapture } from "@/lib/parse-capture";
import { useSpeechRecognition } from "@/lib/use-speech-recognition";
import { useUndoStore } from "@/lib/undo-toast";
import { haptics } from "@/lib/haptics";
import { addDays, dateKey, relativeDay } from "@/lib/dates";
import { Button, Dialog, IconButton, Segmented } from "@/components/ui";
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
    <Dialog
      title="Yeni"
      closeLabel="Vazgeç"
      onClose={close}
      action={<Button type="submit" form="capture" variant="text" disabled={!text.trim()} className="font-semibold">Ekle</Button>}
    >
      <form id="capture" onSubmit={save} className="flex flex-col gap-4">
        <Segmented label="Tür" value={kind} options={KINDS} onChange={setPickedKind} />
        <div className="sheet relative">
          <textarea
            autoFocus
            aria-label="Ne eklemek istiyorsun?"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) save(e);
            }}
            rows={3}
            enterKeyHint="done"
            placeholder={listening ? "Dinliyorum…" : "Yarın 14:30 dişçi"}
            className={`block w-full resize-none bg-transparent px-4 py-3 placeholder:text-ink-3 focus:outline-none ${isSupported ? "pr-12" : ""}`}
          />
          {isSupported && (
            <IconButton
              label={listening ? "Dinlemeyi durdur" : "Sesle yaz"}
              onClick={() => (listening ? stop() : start(text))}
              className={`absolute bottom-0 right-0 ${listening ? "!text-danger" : ""}`}
            >
              {listening ? <Square size={18} fill="currentColor" /> : <Mic size={20} />}
            </IconButton>
          )}
        </div>

        {kind !== "note" && (
          <div className="sheet pl-4">
            <label className="flex min-h-12 items-center justify-between gap-3 pr-2">
              Tarih
              <input type="date" value={date} onChange={(e) => setPickedDate(e.target.value)} className="field !min-h-9 !w-auto !py-1" />
            </label>
            {kind === "event" && (
              <label className="flex min-h-12 items-center justify-between gap-3 border-t border-rule pr-2">
                Saat
                <input type="time" value={time} onChange={(e) => setPickedTime(e.target.value)} className="field !min-h-9 !w-auto !py-1" />
              </label>
            )}
            <div role="group" aria-label="Hızlı tarih" className="-ml-2 flex border-t border-rule">
              {dates.map((d) => (
                <Button key={d.label} variant="text" aria-pressed={date === d.value} onClick={() => setPickedDate(d.value)} className={date === d.value ? "font-semibold" : ""}>
                  {d.label}
                </Button>
              ))}
            </div>
          </div>
        )}
      </form>
    </Dialog>
  );
}
