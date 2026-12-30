"use client";

import { useState } from "react";
import { Layers } from "lucide-react";
import { useStore, type Material } from "@/lib/store";
import { useUndoStore } from "@/lib/undo-toast";
import { dominantColorFromImage } from "@/lib/image-color";
import { imageAsDataUrl, uploadImage } from "@/lib/images";
import { Button, Dialog, Empty } from "@/components/ui";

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
    <label className="flex min-h-12 items-center border-b border-rule last:border-0">
      <span className="w-[96px] shrink-0">{label}</span>
      <input value={form[key]} onChange={(e) => set({ [key]: e.target.value })} className="min-h-12 min-w-0 flex-1 bg-transparent pr-4 focus:outline-none" />
    </label>
  );

  return (
    <Dialog
      title={material ? "Malzeme" : "Yeni malzeme"}
      closeLabel="Vazgeç"
      onClose={onClose}
      action={<Button type="submit" form="material" variant="text" disabled={!form.name.trim() || busy} className="font-semibold">Kaydet</Button>}
    >
      <form
        id="material"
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
            <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-white/12 px-5 text-[15px] font-semibold focus-within:outline-2 focus-within:outline-tint">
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
        <div className="sheet pl-5">
          {text("name", "Ad")}
          {text("supplier", "Tedarikçi")}
          {text("costNote", "Fiyat")}
          {text("sampleNote", "Not")}
        </div>
        {projects.length > 0 && (
          <fieldset className="sheet px-4 pb-1">
            <legend className="sr-only">Kullanıldığı projeler</legend>
            {projects.map((p) => (
              <label key={p.id} className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={links.includes(p.id)}
                  onChange={(e) => set({ linkedCollectionIds: e.target.checked ? [...links, p.id] : links.filter((id) => id !== p.id) })}
                  className="h-5 w-5 accent-tint"
                />
                {p.name}
              </label>
            ))}
          </fieldset>
        )}
          {material && (
            <Button
              variant="danger"
              className="sheet"
              onClick={() => {
                onClose();
                removeMaterial(material.id);
                showUndo("Malzeme silindi", () => restoreMaterial(material));
              }}
            >
              Malzemeyi sil
            </Button>
          )}
      </form>
    </Dialog>
  );
}

export function MaterialsTab({ adding, setAdding }: { adding: boolean; setAdding: (v: boolean) => void }) {
  const materials = useStore((s) => s.materials);
  const [editing, setEditing] = useState<Material | null>(null);

  if (materials.length === 0 && !adding) {
    return <Empty icon={<Layers size={52} strokeWidth={1.3} />} title="Malzeme yok" action={<Button variant="text" onClick={() => setAdding(true)}>Yeni malzeme</Button>} />;
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
        {materials.map((m) => (
          <li key={m.id}>
            <button type="button" onClick={() => setEditing(m)} className="group block w-full text-left">
              <span className="block aspect-square overflow-hidden rounded-card" style={{ background: m.colorTag }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {m.imageUrl && <img src={m.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />}
              </span>
              <span className="mt-2.5 block truncate px-1 text-[15px] font-medium">{m.name}</span>
              <span className="block truncate px-1 text-[15px] text-ink-3">{[m.supplier, m.costNote].filter(Boolean).join(" · ")}</span>
            </button>
          </li>
        ))}
      </ul>
      {(editing || adding) && <MaterialForm material={editing ?? undefined} onClose={() => { setEditing(null); setAdding(false); }} />}
    </>
  );
}
