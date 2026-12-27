"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useStore, type Material } from "@/lib/store";
import { useUndoStore } from "@/lib/undo-toast";
import { dominantColorFromImage } from "@/lib/image-color";
import { imageAsDataUrl, uploadImage } from "@/lib/images";
import { Button, Dialog } from "@/components/ui";

const EMPTY = { name: "", supplier: "", costNote: "", sampleNote: "", colorTag: "#b9831c" };

function MaterialForm({ material, onClose }: { material?: Material; onClose: () => void }) {
  const { addMaterial, updateMaterial, removeMaterial, restoreMaterial } = useStore.getState();
  const projects = useStore((s) => s.collections);
  const showUndo = useUndoStore((s) => s.show);
  const [form, setForm] = useState<Omit<Material, "id" | "createdAt">>(material ?? EMPTY);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const links = form.linkedCollectionIds ?? [];

  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setFailed(false);
    try {
      const imageUrl = await uploadImage(file);
      const colour = await dominantColorFromImage(await imageAsDataUrl(imageUrl));
      set({ imageUrl, ...(colour ? { colorTag: colour } : {}) });
    } catch {
      setFailed(true);
    }
    setBusy(false);
  };

  const text = (key: "name" | "supplier" | "costNote" | "sampleNote", label: string) => (
    <label className="font-medium">
      {label}
      <input value={form[key]} onChange={(e) => set({ [key]: e.target.value })} className="field mt-1 font-normal" />
    </label>
  );

  return (
    <Dialog title={material ? "Malzeme" : "Yeni malzeme"} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.name.trim()) return;
          const next = { ...form, name: form.name.trim() };
          if (material) updateMaterial(material.id, next);
          else addMaterial(next);
          onClose();
        }}
      >
        <div className="flex items-center gap-4">
          <span className="h-24 w-24 shrink-0 overflow-hidden rounded-card" style={{ background: form.colorTag }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {form.imageUrl && <img src={form.imageUrl} alt="" className="h-full w-full object-cover" />}
          </span>
          <div className="flex flex-col gap-2">
            <label className="inline-flex min-h-11 cursor-pointer items-center rounded-control border border-rule-strong px-4 text-[15px] font-semibold focus-within:outline-2 focus-within:outline-chalk hover:border-ink">
              {busy ? "Yükleniyor…" : form.imageUrl ? "Fotoğrafı değiştir" : "Fotoğraf ekle"}
              <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            <label className="flex items-center gap-2 text-[15px]">
              <input type="color" value={form.colorTag.startsWith("#") ? form.colorTag : EMPTY.colorTag} onChange={(e) => set({ colorTag: e.target.value })} className="h-9 w-12" />
              Renk
            </label>
          </div>
        </div>
        {failed && <p role="alert" className="text-danger">Fotoğraf yüklenemedi, tekrar dene.</p>}
        {text("name", "Ad")}
        {text("supplier", "Tedarikçi")}
        {text("costNote", "Fiyat")}
        {text("sampleNote", "Not")}
        {projects.length > 0 && (
          <fieldset>
            <legend className="mb-1 font-medium">Kullanıldığı projeler</legend>
            {projects.map((p) => (
              <label key={p.id} className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={links.includes(p.id)}
                  onChange={(e) => set({ linkedCollectionIds: e.target.checked ? [...links, p.id] : links.filter((id) => id !== p.id) })}
                  className="h-5 w-5 accent-chalk"
                />
                {p.name}
              </label>
            ))}
          </fieldset>
        )}
        <div className="flex gap-2">
          <Button type="submit" variant="primary" disabled={!form.name.trim() || busy} className="min-h-12 flex-1">Kaydet</Button>
          {material && (
            <Button
              variant="danger"
              className="min-h-12"
              onClick={() => {
                onClose();
                removeMaterial(material.id);
                showUndo("Malzeme silindi", () => restoreMaterial(material));
              }}
            >
              Sil
            </Button>
          )}
        </div>
      </form>
    </Dialog>
  );
}

export function MaterialsTab() {
  const materials = useStore((s) => s.materials);
  const [editing, setEditing] = useState<Material | "new" | null>(null);

  return (
    <>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
        <li>
          <button type="button" onClick={() => setEditing("new")} className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-card border-2 border-dashed border-rule-strong font-semibold text-ink-2 hover:border-chalk hover:text-chalk">
            <Plus size={24} /> Malzeme ekle
          </button>
        </li>
        {materials.map((m) => (
          <li key={m.id}>
            <button type="button" onClick={() => setEditing(m)} className="group block w-full text-left">
              <span className="block aspect-square overflow-hidden rounded-card" style={{ background: m.colorTag }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {m.imageUrl && <img src={m.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />}
              </span>
              <span className="mt-2 block font-semibold group-hover:text-chalk">{m.name}</span>
              <span className="block text-[15px] text-ink-2">{[m.supplier, m.costNote].filter(Boolean).join(" · ")}</span>
            </button>
          </li>
        ))}
      </ul>
      {editing && <MaterialForm material={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  );
}
