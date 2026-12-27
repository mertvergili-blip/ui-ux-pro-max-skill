"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useStore, type CollectionFolder } from "@/lib/store";
import { daysLeft } from "@/lib/dates";
import { Button, Dialog, PageHeader, SectionTitle, Tabs } from "@/components/ui";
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
            className={`h-8 w-8 rounded-full ${value === a.value ? "outline-2 outline-offset-2 outline-ink" : ""}`}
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
    <Dialog title="Yeni proje" onClose={onClose}>
      <form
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
        <label className="font-medium">
          Ad
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="field mt-1 font-normal" />
        </label>
        <label className="font-medium">
          Açıklama (isteğe bağlı)
          <input value={sub} onChange={(e) => setSub(e.target.value)} className="field mt-1 font-normal" />
        </label>
        <label className="font-medium">
          Teslim tarihi (isteğe bağlı)
          <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="field mt-1 font-normal" />
        </label>
        <AccentPicker value={accent} onChange={setAccent} />
        <Button type="submit" variant="primary" disabled={!name.trim()} className="min-h-12">Projeyi oluştur</Button>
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
      <button type="button" onClick={() => openProject(project.id)} className="group block w-full text-left">
        <span
          className="relative flex aspect-[4/3] items-end overflow-hidden rounded-card p-4"
          style={{ background: project.accent }}
        >
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
          ) : (
            <span aria-hidden className="line-clamp-3 text-[26px] font-semibold leading-[1.1] tracking-[-0.02em] text-white">{project.name}</span>
          )}
        </span>
        <span className="mt-2.5 block text-[17px] font-semibold group-hover:text-chalk">{project.name}</span>
        <span className="block text-[15px] text-ink-2">
          {[
            !done && project.deadlineDate ? daysLeft(project.deadlineDate) : null,
            open ? `${open} açık görev` : null,
            project.sub || null,
          ].filter(Boolean).join(" · ")}
        </span>
      </button>
    </li>
  );
}

function ProjectGrid() {
  const projects = useStore((s) => s.collections);
  const [adding, setAdding] = useState(false);
  const active = projects.filter((p) => p.status !== "Archived");
  const done = projects.filter((p) => p.status === "Archived");
  const grid = "grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 lg:gap-x-6 2xl:grid-cols-4";

  return (
    <>
      <ul className={grid}>
        {active.map((p) => <ProjectCard key={p.id} project={p} />)}
        <li>
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 rounded-card border-2 border-dashed border-rule-strong font-semibold text-ink-2 hover:border-chalk hover:text-chalk"
          >
            <Plus size={24} /> Yeni proje
          </button>
        </li>
      </ul>
      {done.length > 0 && (
        <section className="mt-12">
          <SectionTitle>Tamamlanan</SectionTitle>
          <ul className={grid}>{done.map((p) => <ProjectCard key={p.id} project={p} />)}</ul>
        </section>
      )}
      {adding && <NewProject onClose={() => setAdding(false)} />}
    </>
  );
}

export function ProjectsView() {
  const tab = useStore((s) => s.projectsTab);
  const setTab = useStore((s) => s.setProjectsTab);
  const project = useStore((s) => s.collections.find((c) => c.id === s.openProjectId));
  if (project) return <ProjectDetail key={project.id} project={project} />;

  return (
    <>
      <PageHeader title="Projeler" />
      <Tabs
        label="Projeler bölümü"
        value={tab}
        onChange={setTab}
        options={[
          { value: "projects", label: "Projeler" },
          { value: "materials", label: "Malzemeler" },
          { value: "map", label: "Harita" },
        ]}
      />
      {tab === "projects" && <ProjectGrid />}
      {tab === "materials" && <MaterialsTab />}
      {tab === "map" && <MapTab />}
    </>
  );
}
