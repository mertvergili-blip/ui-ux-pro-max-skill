"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImagePlus } from "lucide-react";
import { useStore, type CollectionFolder } from "@/lib/store";
import { useUndoStore } from "@/lib/undo-toast";
import { imageAsDataUrl, uploadImage } from "@/lib/images";
import { Button, Dialog, IconButton, SectionTitle } from "@/components/ui";

function Lightbox({ project, index, setIndex }: { project: CollectionFolder; index: number; setIndex: (i: number | null) => void }) {
  const { removeProjectImage, restoreProjectImage, setProjectImageInsight } = useStore.getState();
  const showUndo = useUndoStore((s) => s.show);
  const images = project.images ?? [];
  const image = images[index];
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!image) return null;

  const go = (delta: number) => {
    setFailed(false);
    setIndex((index + delta + images.length) % images.length);
  };

  const analyse = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch("/api/image-insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl: await imageAsDataUrl(image.dataUrl), projectName: project.name }),
      });
      const data = await res.json();
      if (data.source !== "gemini") throw new Error();
      setProjectImageInsight(project.id, image.id, data.insight);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  };

  return (
    <Dialog wide title={`${index + 1} / ${images.length}`} onClose={() => setIndex(null)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.dataUrl} alt="" className="mx-auto max-h-[62dvh] rounded-control object-contain" />
      {image.insight && <p className="mt-4 rounded-control bg-paper p-4">{image.insight}</p>}
      {failed && <p role="alert" className="mt-3 text-danger">AI şu an yanıt vermedi, biraz sonra tekrar dene.</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {images.length > 1 && (
          <>
            <IconButton label="Önceki görsel" onClick={() => go(-1)}><ChevronLeft size={22} /></IconButton>
            <IconButton label="Sonraki görsel" onClick={() => go(1)}><ChevronRight size={22} /></IconButton>
          </>
        )}
        {image.insight ? (
          <Button onClick={() => setProjectImageInsight(project.id, image.id, "")}>Yorumu sil</Button>
        ) : (
          <Button onClick={analyse} disabled={busy}>{busy ? "İnceleniyor…" : "AI yorumu al"}</Button>
        )}
        <Button
          variant="danger"
          className="ml-auto"
          onClick={() => {
            setIndex(null);
            removeProjectImage(project.id, image.id);
            showUndo("Görsel silindi", () => restoreProjectImage(project.id, image));
          }}
        >
          Sil
        </Button>
      </div>
    </Dialog>
  );
}

export function Gallery({ project }: { project: CollectionFolder }) {
  const addProjectImage = useStore((s) => s.addProjectImage);
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [failed, setFailed] = useState(0);
  const [index, setIndex] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const images = project.images ?? [];

  const add = async (files: File[]) => {
    const list = files.filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    setFailed(0);
    let errors = 0;
    for (const [i, file] of list.entries()) {
      setProgress({ done: i, total: list.length });
      try {
        addProjectImage(project.id, await uploadImage(file));
      } catch {
        errors++;
      }
    }
    setProgress(null);
    setFailed(errors);
  };

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        void add(Array.from(e.dataTransfer.files));
      }}
      className={over ? "rounded-card outline-2 outline-offset-8 outline-chalk" : ""}
    >
      <SectionTitle
        action={images.length > 0 && (
          <Button variant="text" onClick={() => input.current?.click()} disabled={Boolean(progress)}>
            <ImagePlus size={18} /> {progress ? `${progress.done + 1}/${progress.total} yükleniyor` : "Görsel ekle"}
          </Button>
        )}
      >
        Görseller
      </SectionTitle>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          void add(files);
        }}
      />
      {failed > 0 && <p role="alert" className="mb-3 text-danger">{failed} görsel yüklenemedi, tekrar dene.</p>}
      {images.length > 0 ? (
        <ul className="columns-2 gap-2 sm:columns-3">
          {images.map((img, i) => (
            <li key={img.id} className="mb-2 break-inside-avoid">
              <button type="button" onClick={() => setIndex(i)} aria-label={`Görsel ${i + 1}, büyüt`} className="block w-full overflow-hidden rounded-control bg-sunk">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.dataUrl} alt="" loading="lazy" className="w-full" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={Boolean(progress)}
          className="flex h-40 w-full flex-col items-center justify-center gap-1 rounded-card border-2 border-dashed border-rule-strong font-semibold text-ink-2 hover:border-chalk hover:text-chalk"
        >
          <ImagePlus size={24} />
          {progress ? `${progress.done + 1}/${progress.total} yükleniyor` : "Görsel ekle"}
        </button>
      )}
      {index !== null && <Lightbox project={project} index={index} setIndex={setIndex} />}
    </section>
  );
}
