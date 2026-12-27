"use client";

import { useState } from "react";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useStore, type CollectionFolder } from "@/lib/store";
import { useUndoStore } from "@/lib/undo-toast";
import { STUDIO_TEAM, type PersonaFeedback } from "@/lib/studio-team";
import { dateKey, daysLeft, format } from "@/lib/dates";
import { Button, IconButton, SectionTitle } from "@/components/ui";
import { AddTask, TaskRow } from "@/components/today/task-row";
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
      <form onSubmit={save} className="mb-3">
        <textarea aria-label="Not" value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="Not yaz" className="field resize-y" />
        {text.trim() && <Button type="submit" variant="primary" className="mt-2">Notu kaydet</Button>}
      </form>
      <ul>
        {notes.map((n) => (
          <li key={n.id} className="border-b border-rule py-3 last:border-0">
            <p className="whitespace-pre-wrap">{n.text}</p>
            {n.insight && n.insightSource === "ai" && <p className="mt-1 text-[15px] text-ink-2">{n.insight}</p>}
            <div className="mt-1 flex items-center gap-1 text-[14px] text-ink-3">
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
                <Trash2 size={18} />
              </IconButton>
            </div>
            {answers?.id === n.id && (
              answers.feedback ? (
                <ul className="mt-2 flex flex-col gap-3 rounded-control bg-paper p-4">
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
              className="flex min-h-11 items-center gap-2 rounded-full border border-rule-strong bg-sheet py-1 pl-1.5 pr-4 hover:border-danger hover:text-danger"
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
        <select aria-label="Malzeme bağla" value="" onChange={(e) => toggle(e.target.value, project.id)} className="field">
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
      <ul>
        {logs.map((l) => (
          <li key={l.id} className="flex items-start gap-2 border-b border-rule py-2">
            <p className="min-w-0 flex-1 py-1.5">{l.whatDidntWork}{l.why && <span className="block text-[15px] text-ink-2">{l.why}</span>}</p>
            <IconButton label="Kaydı sil" onClick={() => { removeIterationEntry(l.id); showUndo("Kayıt silindi", () => restoreIterationEntry(l)); }}>
              <Trash2 size={18} />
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
        <input aria-label="Ne işe yaramadı?" value={what} onChange={(e) => setWhat(e.target.value)} placeholder="Ne işe yaramadı?" className="field" />
        {what.trim() && (
          <>
            <input aria-label="Neden?" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Neden? (isteğe bağlı)" className="field" />
            <Button type="submit" variant="primary" className="self-start">Kaydet</Button>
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
  const patch = (p: Partial<CollectionFolder>) => updateCollection(project.id, p);

  return (
    <>
      <Button variant="text" onClick={() => openProject(null)} className="-ml-4 mb-2">
        <ArrowLeft size={18} /> Projeler
      </Button>

      <header className="mb-8 border-l-[6px] pl-4" style={{ borderColor: project.accent }}>
        <input
          aria-label="Proje adı"
          defaultValue={project.name}
          onBlur={(e) => {
            const name = e.target.value.trim();
            if (name) patch({ name });
            else e.target.value = project.name;
          }}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="-ml-2 w-full rounded-control bg-transparent px-2 text-[30px] font-semibold leading-tight tracking-[-0.02em] hover:bg-sunk focus:bg-sheet lg:text-[36px]"
        />
        <input
          aria-label="Açıklama"
          defaultValue={project.sub}
          placeholder="Açıklama ekle"
          onBlur={(e) => patch({ sub: e.target.value.trim() })}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="-ml-2 min-h-9 w-full rounded-control bg-transparent px-2 text-ink-2 placeholder:text-ink-3 hover:bg-sunk focus:bg-sheet"
        />
      </header>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-10">
          <section>
            <SectionTitle>Görevler</SectionTitle>
            <div className="sheet">
              <ul>{[...tasks].sort((a, b) => Number(a.done) - Number(b.done)).map((t) => <TaskRow key={t.id} task={t} showProject={false} />)}</ul>
              <div className={tasks.length ? "border-t border-rule" : ""}><AddTask projectId={project.id} /></div>
            </div>
          </section>
          <Gallery project={project} />
        </div>

        <div className="flex min-w-0 flex-col gap-10">
          <section className="sheet flex flex-col gap-3 p-4">
            <label className="font-medium">
              Teslim tarihi
              {project.deadlineDate && !done && <span className="font-normal text-ink-2"> ({daysLeft(project.deadlineDate)})</span>}
              <input type="date" value={project.deadlineDate ?? ""} onChange={(e) => patch({ deadlineDate: e.target.value || undefined })} className="field mt-1 font-normal" />
            </label>
            <AccentPicker value={project.accent} onChange={(accent) => patch({ accent })} />
            <Button onClick={() => patch({ status: done ? "In Progress" : "Archived" })}>
              {done ? "Projeyi yeniden aç" : "Projeyi tamamla"}
            </Button>
            <div className="flex">
              <Button variant="text" onClick={() => setPoster(true)}>Poster</Button>
              <Button
                variant="danger"
                className="ml-auto"
                onClick={() => {
                  const index = useStore.getState().collections.findIndex((c) => c.id === project.id);
                  openProject(null);
                  removeCollection(project.id);
                  showUndo("Proje silindi", () => restoreCollection(project, index));
                }}
              >
                Projeyi sil
              </Button>
            </div>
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
