"use client";

import { useState } from "react";
import { ChevronLeft, Trash2 } from "lucide-react";
import { useStore, type CollectionFolder } from "@/lib/store";
import { useUndoStore } from "@/lib/undo-toast";
import { STUDIO_TEAM, type PersonaFeedback } from "@/lib/studio-team";
import { dateKey, daysBetween, format } from "@/lib/dates";
import { Button, IconButton, SectionTitle } from "@/components/ui";
import { AddTask, TaskRow } from "@/components/today/task-row";
import { Dots, glow } from "@/components/gauge";
import { AccentPicker } from "./projects-view";
import { Gallery } from "./gallery";
import { ProjectPoster } from "./project-poster";

const post = async (url: string, body: unknown) => {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(url);
  return res.json();
};

function Notes({ project }: { project: CollectionFolder }) {
  const all = useStore((s) => s.projectNotes);
  const { addProjectNote, removeProjectNote, restoreProjectNote } = useStore.getState();
  const showUndo = useUndoStore((s) => s.show);
  const [text, setText] = useState("");
  const [asking, setAsking] = useState<string | null>(null);
  const [answers, setAnswers] = useState<{ id: string; feedback: PersonaFeedback[] | null } | null>(null);
  const notes = all.filter((n) => n.collectionId === project.id);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    addProjectNote({ collectionId: project.id, text: text.trim() });
    setText("");
  };

  const ask = async (id: string, note: string) => {
    setAsking(id);
    setAnswers(null);
    const data = await post("/api/studio-team", { text: note }).catch(() => null);
    setAnswers({ id, feedback: data?.source === "gemini" ? data.feedback : null });
    setAsking(null);
  };

  return (
    <section>
      <SectionTitle>Notlar</SectionTitle>
      <form onSubmit={save} className="sheet mb-3">
        <textarea aria-label="Not" value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="Not yaz" className="block w-full resize-none bg-transparent px-5 py-4 placeholder:text-ink-3 focus:outline-none" />
        {text.trim() && <div className="flex justify-end px-2"><Button type="submit" variant="text" className="font-semibold">Notu kaydet</Button></div>}
      </form>
      <ul className={notes.length ? "sheet" : ""}>
        {notes.map((n) => (
          <li key={n.id} className="ml-5 border-b border-rule pt-3 last:border-0">
            <p className="whitespace-pre-wrap pr-4">{n.text}</p>
            {n.insight && n.insightSource === "ai" && <p className="mt-1 text-[15px] text-ink-2">{n.insight}</p>}
            <div className="flex items-center gap-1 text-[15px] text-ink-3">
              <span className="mr-auto">{format(dateKey(new Date(n.createdAt)), { day: "numeric", month: "long" })}</span>
              <Button variant="text" disabled={asking !== null} onClick={() => ask(n.id, n.text)}>
                {asking === n.id ? "Soruluyor…" : "Fikir al"}
              </Button>
              <IconButton
                label="Notu sil"
                onClick={() => {
                  const index = all.findIndex((x) => x.id === n.id);
                  removeProjectNote(n.id);
                  showUndo("Not silindi", () => restoreProjectNote(n, index));
                }}
              >
                <Trash2 size={18} strokeWidth={1.7} className="text-ink-3" />
              </IconButton>
            </div>
            {answers?.id === n.id && (
              answers.feedback ? (
                <ul className="mb-3 mr-4 flex flex-col gap-3 rounded-control bg-sunk p-4 text-[15px]">
                  {STUDIO_TEAM.map((p) => {
                    const message = answers.feedback!.find((f) => f.personaId === p.id)?.message;
                    return message && <li key={p.id}><b className="font-semibold">{p.role}:</b> {message}</li>;
                  })}
                </ul>
              ) : (
                <p role="alert" className="text-danger">AI şu an yanıt vermedi, biraz sonra tekrar dene.</p>
              )
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Materials({ project }: { project: CollectionFolder }) {
  const materials = useStore((s) => s.materials);
  const toggle = useStore((s) => s.toggleMaterialCollectionLink);
  const linked = materials.filter((m) => m.linkedCollectionIds?.includes(project.id));
  const free = materials.filter((m) => !m.linkedCollectionIds?.includes(project.id));
  if (materials.length === 0) return null;

  return (
    <section>
      <SectionTitle>Malzemeler</SectionTitle>
      <ul className="mb-3 flex flex-wrap gap-2">
        {linked.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => toggle(m.id, project.id)}
              title="Projeden çıkar"
              aria-label={`${m.name}, projeden çıkar`}
              className="flex min-h-11 items-center gap-2 rounded-full bg-sheet py-1 pl-1.5 pr-4"
            >
              <span className="h-8 w-8 overflow-hidden rounded-full" style={{ background: m.colorTag }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {m.imageUrl && <img src={m.imageUrl} alt="" className="h-full w-full object-cover" />}
              </span>
              {m.name}
            </button>
          </li>
        ))}
      </ul>
      {free.length > 0 && (
        <select aria-label="Malzeme bağla" value="" onChange={(e) => toggle(e.target.value, project.id)} className="field !min-h-14 !rounded-card !bg-sheet !px-5">
          <option value="">Malzeme bağla</option>
          {free.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      )}
    </section>
  );
}

function Lessons({ project }: { project: CollectionFolder }) {
  const logs = useStore((s) => s.iterationLogs).filter((l) => l.collectionId === project.id);
  const { addIterationEntry, removeIterationEntry, restoreIterationEntry } = useStore.getState();
  const showUndo = useUndoStore((s) => s.show);
  const [what, setWhat] = useState("");
  const [why, setWhy] = useState("");
  return (
    <section>
      <SectionTitle>İşe yaramayanlar</SectionTitle>
      <ul className={logs.length ? "sheet" : ""}>
        {logs.map((l) => (
          <li key={l.id} className="ml-5 flex items-start gap-2 border-b border-rule last:border-0">
            <p className="min-w-0 flex-1 py-2.5">{l.whatDidntWork}{l.why && <span className="block text-[15px] text-ink-2">{l.why}</span>}</p>
            <IconButton label="Kaydı sil" onClick={() => { removeIterationEntry(l.id); showUndo("Kayıt silindi", () => restoreIterationEntry(l)); }}>
              <Trash2 size={18} strokeWidth={1.7} className="text-ink-3" />
            </IconButton>
          </li>
        ))}
      </ul>
      <form
        className="mt-2 flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!what.trim()) return;
          addIterationEntry({ collectionId: project.id, whatDidntWork: what.trim(), why: why.trim() });
          setWhat("");
          setWhy("");
        }}
      >
        <input aria-label="Ne işe yaramadı?" value={what} onChange={(e) => setWhat(e.target.value)} placeholder="Ne işe yaramadı?" className="field !min-h-14 !rounded-card !bg-sheet !px-5" />
        {what.trim() && (
          <>
            <input aria-label="Neden?" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Neden?" className="field !min-h-14 !rounded-card !bg-sheet !px-5" />
            <Button type="submit" variant="text" className="self-end font-semibold">Kaydet</Button>
          </>
        )}
      </form>
    </section>
  );
}

export function ProjectDetail({ project }: { project: CollectionFolder }) {
  const { openProject, updateCollection, removeCollection, restoreCollection } = useStore.getState();
  const tasks = useStore((s) => s.tasks).filter((t) => t.projectId === project.id);
  const showUndo = useUndoStore((s) => s.show);
  const [poster, setPoster] = useState(false);
  const done = project.status === "Archived";
  const finished = tasks.filter((t) => t.done).length;
  const days = project.deadlineDate ? daysBetween(dateKey(), project.deadlineDate) : null;
  const patch = (p: Partial<CollectionFolder>) => updateCollection(project.id, p);

  return (
    <>
      <div className="flex min-h-[60px] items-center pt-[env(safe-area-inset-top)]">
        <Button onClick={() => openProject(null)} className="!pl-3.5">
          <ChevronLeft size={20} /> Projeler
        </Button>
      </div>

      <header className="glow mb-6 mt-1 p-5 lg:p-7" style={glow(project.accent)}>
        <input
          aria-label="Proje adı"
          defaultValue={project.name}
          onBlur={(e) => {
            const name = e.target.value.trim();
            if (name) patch({ name });
            else e.target.value = project.name;
          }}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="w-full bg-transparent text-[34px] font-semibold leading-[1.15] tracking-[-0.035em] focus:outline-none"
        />
        <input
          aria-label="Açıklama"
          defaultValue={project.sub}
          placeholder="Açıklama ekle"
          onBlur={(e) => patch({ sub: e.target.value.trim() })}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="min-h-9 w-full bg-transparent text-white/85 placeholder:text-white/75 focus:outline-none"
        />
        <div className="mt-6 flex min-h-[72px] items-end justify-between gap-4">
          <div className="pb-1">
            <Dots done={finished} total={tasks.length} />
            <p className="mt-2 text-[15px] text-white/85">{tasks.length ? `${finished}/${tasks.length} görev bitti` : "Görev yok"}</p>
          </div>
          {done ? <p className="text-[17px] font-semibold">Tamamlandı</p> : days !== null && (
            <p className="flex items-baseline gap-2"><span className="dot text-[72px]">{Math.abs(days)}</span><span className="text-[15px] text-white/85">{days < 0 ? "gün geçti" : "gün kaldı"}</span></p>
          )}
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-8">
          <section>
            <SectionTitle>Görevler</SectionTitle>
            <div className="sheet">
              <ul>{[...tasks].sort((a, b) => Number(a.done) - Number(b.done)).map((t) => <TaskRow key={t.id} task={t} showProject={false} />)}</ul>
              <div className={tasks.length ? "border-t border-rule" : ""}><AddTask projectId={project.id} /></div>
            </div>
          </section>
          <Gallery project={project} />
        </div>

        <div className="flex min-w-0 flex-col gap-8">
          <section className="sheet pl-5 *:border-b *:border-rule *:last:border-0">
            <label className="flex min-h-14 items-center justify-between gap-3 pr-3">
              Teslim
              <input type="date" value={project.deadlineDate ?? ""} onChange={(e) => patch({ deadlineDate: e.target.value || undefined })} className="field !min-h-9 !w-auto !py-1" />
            </label>
            <div className="-ml-2 py-1"><AccentPicker value={project.accent} onChange={(accent) => patch({ accent })} /></div>
            <button type="button" className="flex min-h-12 w-full items-center text-left" onClick={() => patch({ status: done ? "In Progress" : "Archived" })}>
              {done ? "Projeyi yeniden aç" : "Projeyi tamamla"}
            </button>
            <button type="button" className="flex min-h-12 w-full items-center text-left" onClick={() => setPoster(true)}>Poster oluştur</button>
              <button
                type="button"
                className="flex min-h-12 w-full items-center text-left text-danger"
                onClick={() => {
                  const index = useStore.getState().collections.findIndex((c) => c.id === project.id);
                  openProject(null);
                  removeCollection(project.id);
                  showUndo("Proje silindi", () => restoreCollection(project, index));
                }}
              >
                Projeyi sil
              </button>
          </section>
          <Notes project={project} />
          <Materials project={project} />
          <Lessons project={project} />
        </div>
      </div>
      {poster && <ProjectPoster project={project} onClose={() => setPoster(false)} />}
    </>
  );
}
