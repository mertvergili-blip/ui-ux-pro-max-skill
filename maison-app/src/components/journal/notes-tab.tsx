"use client";

import { useState } from "react";
import { NotebookPen, Trash2 } from "lucide-react";
import { useStore, type AiNote, type SuggestionType } from "@/lib/store";
import { useUndoStore } from "@/lib/undo-toast";
import { dateKey, relativeDay } from "@/lib/dates";
import { Button, Empty, IconButton } from "@/components/ui";

const LABEL: Record<SuggestionType, string> = {
  note: "Not",
  idea: "Fikir",
  task: "Yapılacak",
  mood: "Ruh hali",
  deadline: "Teslim",
  calendar: "Randevu",
};

function Note({ note }: { note: AiNote }) {
  const { updateNote, removeNote, restoreNote, addTask } = useStore.getState();
  const showUndo = useUndoStore((s) => s.show);
  return (
    <li className="sheet px-4 pb-1.5 pt-3.5">
      <textarea
        aria-label="Not"
        defaultValue={note.content}
        onBlur={(e) => {
          const content = e.target.value.trim();
          if (content) updateNote(note.id, { content });
        }}
        className="field-sizing-content w-full resize-none bg-transparent focus:outline-none"
      />
      <div className="mt-2 flex items-center gap-1 text-[14px] text-ink-3">
        <select
          aria-label="Kategori"
          value={note.type}
          onChange={(e) => updateNote(note.id, { type: e.target.value as SuggestionType })}
          className="-ml-1 min-h-9 bg-transparent text-[15px] text-tint"
        >
          {Object.entries(LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <span className="ml-2 mr-auto">{relativeDay(dateKey(new Date(note.createdAt)))}</span>
        <Button
          variant="text"
          onClick={() => {
            removeNote(note.id);
            const id = addTask(note.content);
            showUndo("Göreve çevrildi", () => {
              useStore.getState().removeTask(id);
              restoreNote(note);
            });
          }}
        >
          Göreve çevir
        </Button>
        <IconButton label="Notu sil" onClick={() => { removeNote(note.id); showUndo("Not silindi", () => restoreNote(note)); }}>
          <Trash2 size={18} strokeWidth={1.7} className="text-ink-3" />
        </IconButton>
      </div>
    </li>
  );
}

export function NotesTab() {
  const notes = useStore((s) => s.notes);
  const setCaptureOpen = useStore((s) => s.setCaptureOpen);
  const [filter, setFilter] = useState<SuggestionType | null>(null);
  const types = [...new Set(notes.map((n) => n.type))];
  const shown = [...notes].reverse().filter((n) => !filter || !types.includes(filter) || n.type === filter);

  if (notes.length === 0) {
    return <Empty icon={<NotebookPen size={52} strokeWidth={1.3} />} title="Not yok" action={<Button variant="text" onClick={() => setCaptureOpen(true)}>Yeni not</Button>} />;
  }
  return (
    <>
      {types.length > 1 && (
        <div role="group" aria-label="Kategoriye göre süz" className="mb-4 flex flex-wrap gap-2">
          {[null, ...types].map((t) => (
            <button
              key={t ?? "all"}
              type="button"
              aria-pressed={filter === t}
              onClick={() => setFilter(t)}
              className={`min-h-11 rounded-full px-4 text-[15px] ${filter === t ? "bg-tint font-semibold text-white" : "bg-sheet"}`}
            >
              {t ? LABEL[t] : "Hepsi"}
            </button>
          ))}
        </div>
      )}
      <ul className="grid items-start gap-3 md:grid-cols-2">{shown.map((n) => <Note key={n.id} note={n} />)}</ul>
    </>
  );
}
