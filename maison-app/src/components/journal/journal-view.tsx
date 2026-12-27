"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useStore, selectEntry, MOOD_COLOR, MOOD_LABEL } from "@/lib/store";
import { localEditorLetter } from "@/lib/journal-letter";
import { computeQuarterlyStats, localQuarterlyReview } from "@/lib/quarterly-review";
import { selectCurrentStreak } from "@/lib/streak";
import { addDays, dateKey, format, relativeDay } from "@/lib/dates";
import { Button, IconButton, PageHeader, SectionTitle, Segmented } from "@/components/ui";
import { Stat } from "@/components/gauge";
import { MoodPicker } from "./mood-picker";
import { NotesTab } from "./notes-tab";

function Summary() {
  const entries = useStore((s) => s.journalEntries);
  const projects = useStore((s) => s.collections.length);
  const review = useStore((s) => s.quarterlyReviewText);
  const setReview = useStore((s) => s.setQuarterlyReview);
  const [busy, setBusy] = useState(false);
  const last7 = useMemo(() => entries.slice(-7), [entries]);
  const key = JSON.stringify(last7);
  const [letter, setLetter] = useState<{ key: string; text: string } | null>(null);

  useEffect(() => {
    if (last7.length < 3) return;
    const timer = setTimeout(async () => {
      const res = await fetch("/api/editor-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries: last7 }),
      }).catch(() => null);
      const data = res?.ok ? await res.json() : null;
      if (data?.letter) setLetter({ key, text: data.letter });
    }, 2500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const generate = async () => {
    setBusy(true);
    const stats = computeQuarterlyStats(entries, selectCurrentStreak(entries), projects);
    const res = await fetch("/api/quarterly-review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(stats),
    }).catch(() => null);
    const data = res?.ok ? await res.json() : null;
    setReview(data?.review ?? localQuarterlyReview(stats));
    setBusy(false);
  };

  if (last7.length < 3) return null;
  return (
    <>
      <section>
        <SectionTitle>Bu hafta</SectionTitle>
        <p className="sheet p-5 leading-relaxed">{letter?.key === key ? letter.text : localEditorLetter(last7)}</p>
      </section>
      <section>
        <SectionTitle action={<Button variant="text" onClick={generate} disabled={busy}>{busy ? "Yazılıyor…" : review ? "Yenile" : "Oluştur"}</Button>}>
          Üç aylık değerlendirme
        </SectionTitle>
        {review && <p className="sheet p-5 leading-relaxed">{review}</p>}
      </section>
    </>
  );
}

function JournalTab() {
  const entries = useStore((s) => s.journalEntries);
  const selected = useStore((s) => s.selectedDate);
  const setSelected = useStore((s) => s.setSelectedDate);
  const setJournalDay = useStore((s) => s.setJournalDay);
  const today = dateKey();
  const date = selected > today ? today : selected;
  const entry = selectEntry(entries, date);
  const streak = selectCurrentStreak(entries);
  const byDate = new Map(entries.map((e) => [e.date, e]));
  const past = [...entries].reverse().filter((e) => e.date !== date);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0">
        <div className="mb-3 flex items-center justify-between">
          <IconButton className="bg-white/10" label="Önceki gün" onClick={() => setSelected(addDays(date, -1))}><ChevronLeft size={22} /></IconButton>
          <h2 className="text-center text-[20px] font-semibold tracking-[-0.02em]">{date === today ? "Bugün" : format(date, { weekday: "long", day: "numeric", month: "long" })}</h2>
          <IconButton className="bg-white/10" label="Sonraki gün" disabled={date === today} onClick={() => setSelected(addDays(date, 1))}><ChevronRight size={22} /></IconButton>
        </div>
        <MoodPicker date={date} />
        <JournalText key={date} initial={entry.reflection} onChange={(reflection) => setJournalDay(date, { reflection })} />

        {past.length > 0 && (
          <section className="mt-8">
            <SectionTitle>Geçmiş</SectionTitle>
            <ul className="sheet">
              {past.map((e) => (
                <li key={e.date} className="ml-5 border-b border-rule last:border-0">
                  <button type="button" onClick={() => { setSelected(e.date); window.scrollTo({ top: 0 }); }} className="flex w-full gap-3 py-3.5 pr-5 text-left">
                    <span className="w-[84px] shrink-0 text-[15px] text-ink-3">{relativeDay(e.date)}</span>
                    <span className="min-w-0 flex-1">
                      {e.mood && (
                        <span className="mr-2 inline-flex items-center gap-1.5 font-semibold">
                          <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: MOOD_COLOR[e.mood] }} />
                          {MOOD_LABEL[e.mood]}
                        </span>
                      )}
                      <span className="line-clamp-2">{e.reflection}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-8">
        <section>
          {streak > 0 && <Stat rim="var(--color-sage)" label="Üst üste yazdığın" value={streak} unit="gün" className="mb-2.5" />}
          <SectionTitle>Son dört hafta</SectionTitle>
          <div className="sheet grid grid-cols-7 gap-2 p-5">
            {Array.from({ length: 28 }, (_, i) => addDays(today, i - 27)).map((d) => {
              const e = byDate.get(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelected(d)}
                  title={format(d, { day: "numeric", month: "long" })}
                  aria-label={`${format(d, { day: "numeric", month: "long" })}${e?.mood ? `, ${MOOD_LABEL[e.mood]}` : e ? ", yazı var" : ", boş"}`}
                  className={`aspect-square rounded-full ${d === date ? "outline-2 outline-offset-1 outline-white" : ""}`}
                  style={{ background: e?.mood ? MOOD_COLOR[e.mood] : e ? "var(--label-3)" : "var(--fill)" }}
                />
              );
            })}
          </div>
        </section>
        <Summary />
      </div>
    </div>
  );
}

function JournalText({ initial, onChange }: { initial: string; onChange: (text: string) => void }) {
  // Local while typing: the store drops empty days, which would otherwise
  // eat a leading newline or space as it is typed.
  const [text, setText] = useState(initial);
  return (
    <textarea
      aria-label="Günlük yazısı"
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        onChange(e.target.value);
      }}
      placeholder="Aklından ne geçiyor?"
      rows={9}
      className="sheet mt-2.5 block w-full resize-none px-5 py-4 leading-relaxed placeholder:text-ink-3 focus:outline-none"
    />
  );
}

export function JournalView() {
  const tab = useStore((s) => s.journalTab);
  const setTab = useStore((s) => s.setJournalTab);
  return (
    <>
      <PageHeader title="Günlük" />
      <Segmented className="mb-5 sm:max-w-[280px]" label="Günlük bölümü" value={tab} onChange={setTab} options={[{ value: "journal", label: "Günlük" }, { value: "notes", label: "Notlar" }]} />
      {tab === "journal" ? <JournalTab /> : <NotesTab />}
    </>
  );
}
