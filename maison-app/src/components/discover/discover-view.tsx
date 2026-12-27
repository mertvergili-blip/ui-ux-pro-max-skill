"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ImagePlus } from "lucide-react";
import { useStore, type RunwayPhoto } from "@/lib/store";
import { getTodayCapsuleChallenge } from "@/lib/capsule-challenges";
import { CURATED_RUNWAY_SHOWS } from "@/lib/runway-looks";
import type { RunwayNewsItem } from "@/lib/runway-news";
import { rankTrendRadar, dnaTasteLabels } from "@/lib/trend-radar";
import { buildDnaGraph } from "@/lib/dna-data";
import { uploadImage } from "@/lib/images";
import { useUndoStore } from "@/lib/undo-toast";
import { glow } from "@/components/gauge";
import { Button, Dialog, PageHeader, SectionTitle } from "@/components/ui";

function Photo({ src, onFail }: { src: string; onFail: () => void }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={onFail} className="absolute inset-0 h-full w-full object-cover " />
  );
}

function News({ item, lead, matches }: { item: RunwayNewsItem; lead: boolean; matches?: string[] }) {
  const [failed, setFailed] = useState(false);
  const image = item.image && !failed;
  return (
    <li className={lead ? "sm:col-span-2 lg:col-span-3" : ""}>
      <a href={item.link} target="_blank" rel="noopener noreferrer" className={`sheet block h-full overflow-hidden ${lead && image ? "lg:grid lg:grid-cols-[3fr_2fr] lg:items-center" : ""}`}>
        {image && (
          <span className="relative block aspect-[3/2] bg-sunk">
            <Photo src={item.image!} onFail={() => setFailed(true)} />
          </span>
        )}
        <span className="block p-5 lg:p-7">
          {item.source && <span className="mb-1 block text-[13px] font-semibold text-ink-3">{item.source}</span>}
          <span className={`block font-semibold leading-[1.18] tracking-[-0.025em] ${lead ? "text-[24px] lg:text-[28px]" : "text-[19px]"}`}>{item.title}</span>
          {item.sub && <span className="mt-1.5 line-clamp-3 text-[15px] text-ink-2">{item.sub}</span>}
          <span className="mt-2.5 block text-[13px] text-ink-3">
            {[item.tag, matches?.length ? `${matches.join(", ")} ile ilgili` : null].filter(Boolean).join(" · ")}
          </span>
        </span>
      </a>
    </li>
  );
}

function Looks() {
  const photos = useStore((s) => s.runwayPhotos);
  const { addRunwayPhoto, removeRunwayPhoto, restoreRunwayPhoto } = useStore.getState();
  const showUndo = useUndoStore((s) => s.show);
  const [images, setImages] = useState<Record<string, string | null>>({});
  const [open, setOpen] = useState<RunwayPhoto | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch("/api/runway-look-images").then((r) => (r.ok ? r.json() : {})).then(setImages).catch(() => {});
  }, []);

  const add = async (files: File[]) => {
    setBusy(true);
    setFailed(false);
    for (const file of files) {
      try {
        addRunwayPhoto({ dataUrl: await uploadImage(file), designer: "", season: "" });
      } catch {
        setFailed(true);
      }
    }
    setBusy(false);
  };

  const shows = CURATED_RUNWAY_SHOWS.filter((s) => images[s.id]);
  const card = "group relative block aspect-[3/4] w-[168px] shrink-0 snap-start overflow-hidden rounded-card bg-sunk sm:w-[210px]";

  return (
    <section className="mt-9">
      <SectionTitle>Görsel arşiv</SectionTitle>
      {failed && <p role="alert" className="mb-3 text-danger">Fotoğraf yüklenemedi, tekrar dene.</p>}
      <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 lg:mx-0 lg:px-0">
        <label className="flex aspect-[3/4] w-[168px] shrink-0 cursor-pointer snap-start flex-col items-center justify-center gap-1 rounded-card bg-sheet focus-within:outline-2 focus-within:outline-tint sm:w-[210px]">
          <ImagePlus size={24} />
          {busy ? "Yükleniyor…" : "Fotoğraf ekle"}
          <input type="file" accept="image/*" multiple disabled={busy} className="sr-only" onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; void add(files); }} />
        </label>
        {photos.map((p) => (
          <button key={p.id} type="button" onClick={() => setOpen(p)} aria-label={p.designer || "Fotoğrafı büyüt"} className={card}>
            <Photo src={p.dataUrl} onFail={() => {}} />
          </button>
        ))}
        {shows.map((s) => (
          <a key={s.id} href={s.reviewUrl} target="_blank" rel="noopener noreferrer" className={card}>
            <Photo src={images[s.id]!} onFail={() => setImages((m) => ({ ...m, [s.id]: null }))} />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pb-2.5 pt-10 text-[15px] font-semibold text-white">{s.designer} {s.season}</span>
          </a>
        ))}
      </div>
      {open && (
        <Dialog wide title="Fotoğraf" onClose={() => setOpen(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={open.dataUrl} alt="" className="mx-auto max-h-[66dvh] rounded-control" />
          <Button variant="danger" className="mt-3" onClick={() => { setOpen(null); removeRunwayPhoto(open.id); showUndo("Fotoğraf silindi", () => restoreRunwayPhoto(open)); }}>Sil</Button>
        </Dialog>
      )}
    </section>
  );
}

function Challenge() {
  const [challenge] = useState(getTodayCapsuleChallenge);
  const done = useStore((s) => Boolean(challenge && s.completedCapsuleIds.includes(challenge.id)));
  const toggle = useStore((s) => s.toggleCapsuleComplete);
  if (!challenge) return null;
  return (
    <section className="glow mb-6 flex items-center gap-4 p-5" style={glow("var(--color-sage)")}>
      <div className="min-w-0 flex-1">
        <h2 className="mb-1 text-[14px] text-white/85">Bugünün egzersizi</h2>
        <p className={`font-semibold ${done ? "text-white/70 line-through" : ""}`}>{challenge.text}</p>
      </div>
      <Button onClick={() => toggle(challenge.id)}>{done ? "Geri al" : "Yaptım"}</Button>
    </section>
  );
}

export function DiscoverView() {
  const [news, setNews] = useState<RunwayNewsItem[] | null | "failed">(null);
  const projects = useStore((s) => s.collections);
  const materials = useStore((s) => s.materials);
  const entries = useStore((s) => s.journalEntries);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/runway-news");
      const data = res.ok ? await res.json() : null;
      setNews(data?.items?.length && data.source !== "local" ? data.items : "failed");
    } catch {
      setNews("failed");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const matches = useMemo(() => {
    const labels = dnaTasteLabels(buildDnaGraph(projects, materials, entries).nodes);
    const items = Array.isArray(news) ? news : [];
    return new Map(rankTrendRadar(items, labels).map((r) => [r.item.title, r.matchedLabels]));
  }, [news, projects, materials, entries]);

  return (
    <>
      <PageHeader title="Keşfet" />
      <Challenge />
      <section>
        <SectionTitle>Moda haberleri</SectionTitle>
        {news === null && <p role="status" className="text-ink-2">Haberler yükleniyor…</p>}
        {news === "failed" && (
          <div className="sheet flex items-center gap-3 pl-4 pr-2">
            <p className="min-w-0 flex-1 py-3 text-ink-2">Haberlere şu an ulaşılamıyor.</p>
            <Button variant="text" onClick={() => { setNews(null); void load(); }}>Tekrar dene</Button>
          </div>
        )}
        {Array.isArray(news) && (
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {news.map((n, i) => <News key={n.link ?? n.title} item={n} lead={i === 0} matches={matches.get(n.title)} />)}
          </ul>
        )}
      </section>
      <Looks />
    </>
  );
}
