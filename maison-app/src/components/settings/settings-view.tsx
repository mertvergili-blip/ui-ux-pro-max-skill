"use client";

import { useEffect, useState } from "react";
import { subscribeUser, unsubscribeUser } from "@/app/actions";
import { useStore } from "@/lib/store";
import { compileYearArchive, downloadTextFile } from "@/lib/year-archive";
import { selectCurrentStreak } from "@/lib/streak";
import { dateKey } from "@/lib/dates";
import { Bell, ChevronLeft, FileText, HardDriveDownload, LogOut } from "lucide-react";
import { Button, PageHeader, Segmented } from "@/components/ui";

function Row({ icon, color, title, detail, children }: { icon: React.ReactNode; color: string; title: string; detail?: string; children?: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3.5 pl-4">
      <span aria-hidden className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[7px] text-white" style={{ background: color }}>{icon}</span>
      <div className="flex min-h-[52px] min-w-0 flex-1 items-center gap-3 border-b border-rule py-2 pr-2 in-[li:last-child]:border-0">
        <div className="min-w-0 flex-1">
          <h2>{title}</h2>
          {detail && <p className="text-[13px] text-ink-3">{detail}</p>}
        </div>
        {children}
      </div>
    </li>
  );
}

type Theme = "auto" | "light" | "dark";

function Appearance() {
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme as Theme | undefined) ?? "auto");
  const pick = (next: Theme) => {
    setTheme(next);
    try {
      if (next === "auto") {
        delete document.documentElement.dataset.theme;
        localStorage.removeItem("maison-theme");
      } else {
        document.documentElement.dataset.theme = next;
        localStorage.setItem("maison-theme", next);
      }
    } catch {
      // Private mode: the choice lasts until the tab closes.
    }
  };
  return (
    <section className="mb-7">
      <h2 className="mb-2 px-4 text-[13px] text-ink-3">Görünüm</h2>
      <Segmented
        label="Görünüm"
        value={theme}
        onChange={pick}
        options={[{ value: "auto", label: "Otomatik" }, { value: "light", label: "Açık" }, { value: "dark", label: "Koyu" }]}
      />
    </section>
  );
}

function keyBytes(base64: string) {
  const raw = atob((base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function Notifications() {
  const [state, setState] = useState<"unsupported" | "off" | "on" | "blocked">("unsupported");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    let cancelled = false;
    (async () => {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
      const sub = await reg.pushManager.getSubscription();
      if (!cancelled) setState(sub ? "on" : Notification.permission === "denied" ? "blocked" : "off");
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      if (state === "on") {
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          await unsubscribeUser(sub.endpoint);
          await sub.unsubscribe();
        }
        setState("off");
      } else {
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""),
        });
        await subscribeUser(JSON.parse(JSON.stringify(sub)));
        setState("on");
      }
    } catch {
      setState(Notification.permission === "denied" ? "blocked" : "off");
    }
    setBusy(false);
  };

  const detail = {
    unsupported: "iPhone'da önce Paylaş menüsünden Ana Ekrana Ekle, sonra oradan aç.",
    blocked: "Tarayıcı ayarlarından bu siteye bildirim izni ver.",
    off: "Teslim tarihleri ve akşam günlük hatırlatması.",
    on: "Teslim tarihleri ve akşam günlük hatırlatması açık.",
  }[state];

  return (
    <Row icon={<Bell size={17} />} color="#e0352b" title="Bildirimler" detail={detail}>
      {(state === "on" || state === "off") && (
        <button
          type="button"
          role="switch"
          aria-checked={state === "on"}
          aria-label="Bildirimler"
          onClick={toggle}
          disabled={busy}
          className={`mr-2 flex h-[31px] w-[51px] shrink-0 items-center rounded-full p-[2px] transition-colors ${state === "on" ? "bg-[#34c759]" : "bg-sunk"}`}
        >
          <span className={`h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_6px_rgb(0_0_0/0.2)] transition-transform ${state === "on" ? "translate-x-5" : ""}`} />
        </button>
      )}
    </Row>
  );
}

export function SettingsView() {
  const setView = useStore((s) => s.setView);
  const [leaving, setLeaving] = useState(false);

  const backup = async () => {
    const res = await fetch("/api/state");
    const { data } = await res.json();
    downloadTextFile(`maison-yedek-${dateKey()}.json`, JSON.stringify(data ?? {}, null, 2));
  };

  const year = () => {
    const s = useStore.getState();
    const y = new Date().getFullYear();
    downloadTextFile(
      `maison-${y}-arsiv.txt`,
      compileYearArchive({
        collections: s.collections,
        journalEntries: s.journalEntries.filter((e) => e.date.startsWith(String(y))),
        streak: selectCurrentStreak(s.journalEntries),
        year: y,
      })
    );
  };

  return (
    <div className="mx-auto max-w-[640px]">
      <PageHeader
        title="Ayarlar"
        leading={<Button variant="text" onClick={() => setView("today")} className="lg:hidden"><ChevronLeft size={24} className="-mx-1.5" /> Bugün</Button>}
      />
      <Appearance />
      <ul className="sheet">
        <Notifications />
        <Row icon={<HardDriveDownload size={17} />} color="#0071e3" title="Yedek" detail="Görev, not, günlük ve proje kayıtların. Fotoğraflar dahil değil.">
          <Button variant="text" onClick={backup}>İndir</Button>
        </Row>
        <Row icon={<FileText size={17} />} color="#c4851c" title="Yıl özeti" detail="Projelerin ve günlüğünden kısa bir metin dosyası.">
          <Button variant="text" onClick={year}>İndir</Button>
        </Row>
        <Row icon={<LogOut size={17} />} color="#6c6c70" title="Oturum">
          <Button
            variant="danger"
            disabled={leaving}
            onClick={async () => {
              setLeaving(true);
              await fetch("/api/logout", { method: "POST" }).catch(() => {});
              window.location.href = "/login";
            }}
          >
            Çıkış yap
          </Button>
        </Row>
      </ul>
    </div>
  );
}
