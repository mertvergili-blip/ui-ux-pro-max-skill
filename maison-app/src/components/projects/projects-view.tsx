"use client";

import { useState } from "react";
import { Folder } from "lucide-react";
import { useStore, type CollectionFolder } from "@/lib/store";
import { dateKey, daysBetween } from "@/lib/dates";
import { glow } from "@/components/gauge";
import { Button, Dialog, Empty, PageHeader, SectionTitle, Segmented } from "@/components/ui";
import { ProjectDetail } from "./project-detail";
import { MaterialsTab } from "./materials-tab";
import { MapTab } from "./map-tab";

export const ACCENTS = [
  { value: "var(--color-gold)", label: "Hardal" },
  { value: "var(--color-blue)", label: "Mavi" },
  { value: "var(--color-rose)", label: "Gül" },
  { value: "var(--color-sage)", label: "Yeşil" },
  { value: "var(--color-wine)", label: "Bordo" },
];

export function AccentPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div role="group" aria-label="Renk" className="flex gap-1">
      {ACCENTS.map((a) => (
        <button
          key={a.value}
          type="button"
          aria-label={a.label}
          aria-pressed={value === a.value}
          onClick={() => onChange(a.value)}
          className="flex h-11 w-11 items-center justify-center rounded-full"
        >
          <span
            className={`h-8 w-8 rounded-full ${value === a.value ? "outline-2 outline-offset-2 outline-ink-3" : ""}`}
            style={{ background: a.value }}
          />
        </button>
      ))}
    </div>
  );
}

function NewProject({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [sub, setSub] = useState("");
  const [deadline, setDeadline] = useState("");
  const [accent, setAccent] = useState(ACCENTS[0].value);

  return (
    <Dialog
      title="Yeni proje"
      closeLabel="Vazgeç"
      onClose={onClose}
      action={<Button type="submit" form="new-project" variant="text" disabled={!name.trim()} className="font-semibold">Oluştur</Button>}
    >
      <form
        id="new-project"
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          const store = useStore.getState();
          const id = store.addCollection({
            name: name.trim(),
            sub: sub.trim(),
            status: "In Progress",
            accent,
            deadlineDate: deadline || undefined,
          });
          onClose();
          store.openProject(id);
        }}
      >
        <div className="sheet pl-4">
          <input autoFocus aria-label="Ad" placeholder="Ad" value={name} onChange={(e) => setName(e.target.value)} className="min-h-12 w-full bg-transparent pr-4 placeholder:text-ink-3 focus:outline-none" />
          <input aria-label="Açıklama" placeholder="Açıklama" value={sub} onChange={(e) => setSub(e.target.value)} className="min-h-12 w-full border-t border-rule bg-transparent pr-4 placeholder:text-ink-3 focus:outline-none" />
          <label className="flex min-h-12 items-center justify-between gap-3 border-t border-rule pr-2">
            Teslim tarihi
            <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="field !min-h-9 !w-auto !py-1" />
          </label>
        </div>
        <div className="sheet px-2 py-1.5"><AccentPicker value={accent} onChange={setAccent} /></div>
      </form>
    </Dialog>
  );
}

// On a phone the cards overlap like a wallet: each keeps its name and its
// countdown in view, and the last one lies open.
function ProjectCard({ project }: { project: CollectionFolder }) {
  const openProject = useStore((s) => s.openProject);
  const open = useStore((s) => s.tasks.filter((t) => t.projectId === project.id && !t.done).length);
  const covers = project.images?.slice(0, 3) ?? [];
  const done = project.status === "Archived";
  const days = !done && project.deadlineDate ? daysBetween(dateKey(), project.deadlineDate) : null;

  return (
    <li className="not-first:max-sm:-mt-[132px]">
      <button
        type="button"
        onClick={() => openProject(project.id)}
        className="glow flex h-[244px] w-full flex-col p-5 text-left transition-transform active:scale-[0.985] max-sm:[filter:drop-shadow(0_-10px_14px_rgb(0_0_0/0.55))] sm:h-[300px]"
        style={glow(project.accent)}
      >
        <span className="flex h-[72px] shrink-0 items-start justify-between gap-3">
          <span className="min-w-0">
            <span className="-mt-1 line-clamp-2 pt-1 text-[25px] font-medium leading-[1.1] tracking-[-0.04em]">{project.name}</span>
            <span className="mt-0.5 block truncate text-[14px] text-white/85">{open ? `${open} görev` : project.sub || (done ? "Tamamlandı" : "Görev yok")}</span>
          </span>
          {days !== null && (
            <span className="flex shrink-0 flex-col items-end">
              <span className="dot text-[40px]">{Math.abs(days)}</span>
              <span className="mt-1 text-[13px] text-white/85">{days < 0 ? "gün geçti" : "gün kaldı"}</span>
            </span>
          )}
        </span>
        <span className="mt-auto flex h-[112px] gap-2 sm:h-[176px]">
          {covers.length > 0 ? covers.map((c) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={c.id} src={c.dataUrl} alt="" className="h-full min-w-0 flex-1 rounded-[16px] object-cover" />
          )) : <span aria-hidden className="h-full flex-1 rounded-[16px] bg-[radial-gradient(rgb(255_255_255/0.35)_1px,transparent_1.3px)] bg-[length:12px_12px] [mask-image:radial-gradient(closest-side,black,transparent)]" />}
        </span>
      </button>
    </li>
  );
}

function ProjectGrid({ onAdd }: { onAdd: () => void }) {
  const projects = useStore((s) => s.collections);
  const active = projects.filter((p) => p.status !== "Archived");
  const done = projects.filter((p) => p.status === "Archived");
  const grid = "sm:grid sm:grid-cols-2 sm:gap-3 xl:grid-cols-3";

  if (projects.length === 0) {
    return <Empty icon={<Folder size={52} strokeWidth={1.3} />} title="Proje yok" action={<Button variant="text" onClick={onAdd}>Yeni proje</Button>} />;
  }
  return (
    <>
      {active.length > 0 && <ul className={grid}>{active.map((p) => <ProjectCard key={p.id} project={p} />)}</ul>}
      {done.length > 0 && (
        <section className={active.length ? "mt-10" : ""}>
          <SectionTitle>Tamamlanan</SectionTitle>
          <ul className={grid}>{done.map((p) => <ProjectCard key={p.id} project={p} />)}</ul>
        </section>
      )}
    </>
  );
}

export function ProjectsView() {
  const tab = useStore((s) => s.projectsTab);
  const setTab = useStore((s) => s.setProjectsTab);
  const project = useStore((s) => s.collections.find((c) => c.id === s.openProjectId));
  const [adding, setAdding] = useState(false);
  if (project) return <ProjectDetail key={project.id} project={project} />;
  const add = () => setAdding(true);

  return (
    <>
      <PageHeader
        title="Projeler"
        leading={tab !== "map" && <Button onClick={add}>{tab === "projects" ? "Yeni proje" : "Yeni malzeme"}</Button>}
      />
      <Segmented
        label="Projeler bölümü"
        value={tab}
        onChange={(t) => { setAdding(false); setTab(t); }}
        className="mb-5 sm:max-w-[400px]"
        options={[
          { value: "projects", label: "Projeler" },
          { value: "materials", label: "Malzemeler" },
          { value: "map", label: "Harita" },
        ]}
      />
      {tab === "projects" && <ProjectGrid onAdd={add} />}
      {tab === "materials" && <MaterialsTab adding={adding} setAdding={setAdding} />}
      {tab === "map" && <MapTab />}
      {adding && tab === "projects" && <NewProject onClose={() => setAdding(false)} />}
    </>
  );
}
