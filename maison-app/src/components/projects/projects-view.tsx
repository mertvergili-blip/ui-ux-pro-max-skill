"use client";

import { useState } from "react";
import { Folder } from "lucide-react";
import { useStore, type CollectionFolder } from "@/lib/store";
import { daysLeft } from "@/lib/dates";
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

function ProjectCard({ project }: { project: CollectionFolder }) {
  const openProject = useStore((s) => s.openProject);
  const open = useStore((s) => s.tasks.filter((t) => t.projectId === project.id && !t.done).length);
  const cover = project.images?.[0]?.dataUrl;
  const done = project.status === "Archived";

  return (
    <li>
      <button type="button" onClick={() => openProject(project.id)} className="block w-full text-left transition-opacity active:opacity-60">
        <span className="relative flex aspect-square items-center justify-center overflow-hidden rounded-card" style={{ background: project.accent }}>
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <Folder size={52} strokeWidth={1.3} className="text-white/85" />
          )}
        </span>
        <span className="mt-2 block truncate text-[15px] font-medium">{project.name}</span>
        <span className="block truncate text-[15px] text-ink-3">
          {(!done && project.deadlineDate && daysLeft(project.deadlineDate)) || (open ? `${open} görev` : project.sub || "Görev yok")}
        </span>
      </button>
    </li>
  );
}

function ProjectGrid({ onAdd }: { onAdd: () => void }) {
  const projects = useStore((s) => s.collections);
  const active = projects.filter((p) => p.status !== "Archived");
  const done = projects.filter((p) => p.status === "Archived");
  const grid = "grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-5 2xl:grid-cols-5";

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
        leading={tab !== "map" && <Button variant="text" onClick={add}>{tab === "projects" ? "Yeni proje" : "Yeni malzeme"}</Button>}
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
